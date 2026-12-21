// src/utils/quizDraft.js
// "Continue your quiz": where an unfinished multiple-choice or mixed quiz (TestMode in pages/Study.jsx) had got to, kept at
// users/{uid}/quizDrafts/{setId} by "Save progress". Pure: no Firebase import, so tests/utils.test.js can import it.
//
// A draft stores what the student SAW and did, question by question: the question's text (a card is found again by it, so a
// set that was edited since still works), the options in the order they were shown (the AI-written ones when those were on
// screen), what was picked or typed, and how it turned out. A question whose marking never finished ('pending', 'unmarked') is
// stored as unanswered, so it reopens as it was before the answer was sent. Nothing stored is ever undefined (Firestore
// refuses that), and nothing stored is more than a few kilobytes of the student's own text.
import { pickLocalDistractors, buildOptions } from './distractors'

// An answered question. 'idk' (the written "I don't know") is answered: it counts as missed and is not asked again.
export const DRAFT_DONE = ['correct', 'wrong', 'timeout', 'idk']
const ANSWER_MAX = 2000

const doneOrNull = (checked) => (DRAFT_DONE.includes(checked) ? checked : null)

// Hands out the cards of a set by question text, one at a time, so two cards with the same question stay two cards (in the
// set's order) instead of both becoming the first one.
function claimer(cards) {
  const byQuestion = new Map()
  for (const card of cards || []) {
    if (!card || typeof card.q !== 'string') continue
    const list = byQuestion.get(card.q)
    if (list) list.push(card); else byQuestion.set(card.q, [card])
  }
  const used = new Map()
  return (question) => {
    const list = byQuestion.get(question)
    if (!list) return null
    const n = used.get(question) || 0
    used.set(question, n + 1)
    return list[Math.min(n, list.length - 1)]
  }
}

// TestMode's `qs` (and the AI-written options on screen, { [position]: options }) -> a small plain object Firestore can store.
export function snapshotQuiz(qs, aiOptions = {}) {
  const deck = (qs || []).map((q, i) => {
    const checked = doneOrNull(q.checked)
    const question = String((q.card && q.card.q) || '')
    if (q.type === 'write') return { q: question, type: 'write', answer: String(q.answer || '').slice(0, ANSWER_MAX), checked }
    const shown = (aiOptions && aiOptions[i]) || q.opts || []
    return { q: question, type: 'mc', opts: shown.map(o => o.a), selected: q.selected ? q.selected.a : null, checked }
  })
  const first = deck.findIndex(d => d.checked === null)
  return { deck, idx: first === -1 ? Math.max(0, deck.length - 1) : first }
}

export function answeredInDraft(draft) {
  return (draft && Array.isArray(draft.deck) ? draft.deck : []).filter(d => d && d.checked).length
}

// A draft counts only if it has something answered and something left, and its cards are still in the set. Cards that were
// removed, and entries that are not usable (no text, fewer than two options), are dropped; the position is worked out again from
// what is left, so an edited set can never send the student to the wrong question. null when there is nothing to continue.
export function usableDraft(draft, setCards) {
  if (!draft || !Array.isArray(draft.deck)) return null
  const inSet = new Set((setCards || []).filter(c => c && typeof c.q === 'string').map(c => c.q))
  const deck = []
  for (const d of draft.deck) {
    if (!d || typeof d.q !== 'string' || !inSet.has(d.q)) continue
    const checked = doneOrNull(d.checked)
    if (d.type === 'write') {
      deck.push({ q: d.q, type: 'write', answer: typeof d.answer === 'string' ? d.answer.slice(0, ANSWER_MAX) : '', checked })
    } else if (d.type === 'mc' && Array.isArray(d.opts) && d.opts.length >= 2 && d.opts.every(o => typeof o === 'string')) {
      deck.push({ q: d.q, type: 'mc', opts: d.opts, selected: typeof d.selected === 'string' ? d.selected : null, checked })
    }
  }
  const answered = deck.filter(d => d.checked).length
  if (!answered || answered >= deck.length) return null
  return { ...draft, deck, questionCount: deck.length, idx: deck.findIndex(d => !d.checked) }
}

// The cards of the draft, in the draft's order, taken from the set as it is now.
export function draftCards(draft, setCards) {
  const take = claimer(setCards)
  return (draft && Array.isArray(draft.deck) ? draft.deck : []).map(d => take(d.q)).filter(Boolean)
}

// A resumed deck in the same shape TestMode's buildDeck() makes. `cards` are the draft's cards (draftCards); `pool` is the whole set,
// used only to give a question that is not yet answered fresh options if its answer was edited after the draft was saved (the saved
// options would no longer contain the right one). Answered questions are never changed.
export function deckFromDraft(draft, cards, pool) {
  const take = claimer(cards)
  const out = []
  for (const d of draft && Array.isArray(draft.deck) ? draft.deck : []) {
    const card = take(d.q)
    if (!card) continue
    const checked = doneOrNull(d.checked)
    if (d.type === 'write') { out.push({ type: 'write', card, answer: d.answer || '', checked, opts: [] }); continue }
    let opts = (d.opts || []).map(a => ({ ...card, a }))
    if (checked === null && !opts.some(o => o.a === card.a)) {
      const wrongs = pickLocalDistractors(pool || cards, card, 3)
      if (!wrongs.length) { out.push({ type: 'write', card, answer: '', checked: null, opts: [] }); continue }
      opts = buildOptions(card, wrongs)
    }
    out.push({ type: 'mc', card, opts, selected: d.selected == null ? null : (opts.find(o => o.a === d.selected) || null), checked })
  }
  return out
}

// ── The list at the top of the Quiz tab ────────────────────────────────────────────────────────────────────────────────

// Saved quizzes, newest first. savedAt is a Firestore Timestamp (null for a write the server has not confirmed yet): those sort last.
export function newestFirst(drafts) {
  const when = (d) => (d && d.savedAt && typeof d.savedAt.toMillis === 'function' ? d.savedAt.toMillis() : 0)
  return [...(Array.isArray(drafts) ? drafts : [])].sort((a, b) => when(b) - when(a))
}

// The saved quizzes that can be listed by title: their set is in My Sets and still has something left to answer. `drafts` is already
// in the order to show (newestFirst); at most `limit` are returned. A saved quiz on a set that is not in My Sets (a public set) has
// no title to list, and one whose set was deleted is ignored. -> [{ set, draft }] with `draft` as usableDraft returns it.
export function unfinishedQuizzes(drafts, mySets, limit = 5) {
  const out = []
  for (const d of Array.isArray(drafts) ? drafts : []) {
    const set = (mySets || []).find(s => s && d && s.id === d.id)
    const draft = set ? usableDraft(d, set.cards) : null
    if (draft) out.push({ set, draft })
    if (out.length >= limit) break
  }
  return out
}

// ── Finishing a quiz early ─────────────────────────────────────────────────────────────────────────────────────────────

// The result of a multiple-choice or mixed quiz (TestMode's `qs`) finished early: only questions with a final result count
// ('correct', 'wrong', 'timeout', "I don't know"); a written answer still being marked, or whose marking could not run, does not,
// and neither does a question not yet reached. -> { got, total, missed } for onDone(got, total, missed): total is the number answered.
export function earlyQuizResult(qs) {
  const answered = (qs || []).filter(q => q && DRAFT_DONE.includes(q.checked))
  return {
    got: answered.filter(q => q.checked === 'correct').length,
    total: answered.length,
    missed: answered.filter(q => q.checked !== 'correct').map(q => q.card),
  }
}

// The same for the written-only quiz (WriteMode): scores[i] is 1 (right), 0 (wrong, or "I don't know") or undefined (not answered).
export function earlyWriteResult(deck, scores) {
  const answered = (deck || []).map((card, i) => i).filter(i => scores && scores[i] !== undefined)
  return {
    got: answered.filter(i => scores[i]).length,
    total: answered.length,
    missed: answered.filter(i => !scores[i]).map(i => deck[i]),
  }
}
