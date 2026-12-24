// src/utils/weaknessReport.js
// Where marks go on past papers, worked out from the question-by-question scores the student entered. Pure and
// deterministic: no AI, and nothing is judged from too few questions.
import { filterTopicsByOptions } from './courseOptionsCore'

export const MIN_TOPIC_QUESTIONS = 2 // one question is not a pattern
export const MIN_SIZE_QUESTIONS = 3
export const SHOWN_TOPICS = 8
export const SIZE_BANDS = [
  { id: 'short', label: '1–2 marks', short: '1–2 mark', min: 1, max: 2 },
  { id: 'medium', label: '3–5 marks', short: '3–5 mark', min: 3, max: 5 },
  { id: 'long', label: '6–9 marks', short: '6–9 mark', min: 6, max: 9 },
  { id: 'extended', label: '10 marks or more', short: '10+ mark', min: 10, max: Infinity },
]

const tally = () => ({ questions: 0, marks: 0, scored: 0 })
const count = (t, q) => { t.questions += 1; t.marks += q.marks; t.scored += q.scored }
const totals = (t) => ({ questions: t.questions, marks: t.marks, scored: t.scored, lost: t.marks - t.scored, percent: t.marks ? Math.round((t.scored / t.marks) * 100) : null })

// Only a question with a sensible size and a score that was really entered.
function readQuestion(raw) {
  const marks = Number(raw?.marks)
  const scored = raw?.scored === '' || raw?.scored == null ? NaN : Number(raw.scored)
  if (!(marks >= 1) || !(scored >= 0) || scored > marks) return null
  return { marks, scored, topic: String(raw.topic || '').trim() }
}

function headlines(topics, sizes) {
  const lines = []
  if (topics.length) lines.push(`Most marks lost on ${topics.slice(0, 3).map((t) => `${t.name} (${t.lost} of ${t.marks})`).join(', ')}.`)
  const judged = sizes.filter((b) => b.enough)
  if (judged.length > 1) {
    const worst = judged.reduce((a, b) => (b.percent < a.percent ? b : a))
    const best = judged.reduce((a, b) => (b.percent > a.percent ? b : a))
    if (best.percent - worst.percent >= 15) lines.push(`You score ${worst.percent}% on ${worst.short} questions and ${best.percent}% on ${best.short} questions.`)
  }
  return lines
}

// attempts: the student's past papers for their current courses. One group per subject and qualification.
export function buildWeaknessReport(attempts, profile) {
  const groups = new Map()
  const tagged = []
  for (const a of attempts || []) {
    if (!a?.subject) continue
    const key = `${a.subject}|${a.qualification || ''}`
    let g = groups.get(key)
    if (!g) groups.set(key, g = { key, subject: a.subject, qualification: a.qualification || '', attempts: 0, withBreakdown: 0, all: tally(), untagged: tally(), topics: new Map(), sizes: SIZE_BANDS.map(tally) })
    g.attempts += 1
    const questions = (Array.isArray(a.questionMarks) ? a.questionMarks : []).map(readQuestion).filter(Boolean)
    if (!questions.length) continue
    g.withBreakdown += 1
    for (const q of questions) {
      count(g.all, q)
      count(g.sizes[SIZE_BANDS.findIndex((b) => q.marks <= b.max)], q)
      if (!q.topic) count(g.untagged, q)
      else tagged.push({ name: q.topic, subjectId: a.subject, board: a.board, qualification: a.qualification, q, group: g })
    }
  }

  // Topics from course options the student does not take are never named as weaknesses.
  for (const { name, q, group } of filterTopicsByOptions(tagged, profile)) {
    const key = name.toLowerCase()
    if (!group.topics.has(key)) group.topics.set(key, { name, ...tally() })
    count(group.topics.get(key), q)
  }

  const subjects = [...groups.values()].map((g) => g.subject)
  return [...groups.values()].map((g) => {
    const named = [...g.topics.values()].map((t) => ({ name: t.name, ...totals(t) })).filter((t) => t.lost > 0)
    const topics = named.filter((t) => t.questions >= MIN_TOPIC_QUESTIONS)
      .sort((a, b) => b.lost - a.lost || a.percent - b.percent || a.name.localeCompare(b.name))
    const sizes = SIZE_BANDS.map((band, i) => ({ id: band.id, label: band.label, short: band.short, ...totals(g.sizes[i]), enough: g.sizes[i].questions >= MIN_SIZE_QUESTIONS }))
      .filter((b) => b.questions > 0)
    return {
      key: g.key,
      subject: g.subject,
      label: g.qualification && subjects.filter((s) => s === g.subject).length > 1 ? `${g.subject} (${g.qualification})` : g.subject,
      attempts: g.attempts,
      withBreakdown: g.withBreakdown,
      ...totals(g.all),
      topics,
      thin: named.filter((t) => t.questions < MIN_TOPIC_QUESTIONS).map((t) => t.name).sort((a, b) => a.localeCompare(b)),
      sizes,
      untagged: totals(g.untagged),
      headlines: headlines(topics, sizes),
    }
  }).sort((a, b) => b.lost - a.lost || a.label.localeCompare(b.label))
}
