// src/pages/Study.jsx
import ProvenanceBadge, { AiContentNotice } from '../components/ProvenanceBadge'
import { getPastPaperSourceUrl } from '../data/paperDatabase'
import { useShortcuts } from '../hooks/useShortcuts'
import { flashcardSetSource, isOfficialSet, isCommunitySet } from '../utils/provenance'
import { setBoardLevel } from '../utils/flashcardMeta'
import { persistSetOutcomes, loadSetProgress } from '../utils/studyProgress'
import { outcomeFromMarkerText } from '../utils/progressMerge'
import { setSoundsEnabled, unlockSounds, playCorrect, playIncorrect } from '../utils/studySounds'
import { SaveProgressButton, ExitPrompt, useUnloadWarning } from '../components/SessionExit'
import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useIsPro, ProBadge } from '../components/ProGate'
import { useAuth } from '../context/AuthContext'
import {
  checkAndAwardBadge, autoCompleteQuest, getTopicsWithConfidence,
  saveFlashcardSet, getFlashcardSets, deleteFlashcardSet,
  getPublicFlashcardSets, updateFlashcardSetVisibility, updateFlashcardSet, updateUserProfile,
  getCachedDistractors, saveCachedDistractors,
} from '../utils/firestore'
import { generateFlashcards, generateFlashcardsChunked, generatePredictedQuestions, markAnswer, parseFlashcards, getFlashcardSetFromCache, saveFlashcardSetToCache, generateDistractorBatch } from '../utils/ai'
import { shuffled, pickLocalDistractors, buildOptions, cleanProposed, cardKey, createDistractorTopUp } from '../utils/distractors'
import { snapshotQuiz, deckFromDraft, usableDraft, draftCards, answeredInDraft, newestFirst, unfinishedQuizzes, earlyQuizResult, earlyWriteResult } from '../utils/quizDraft'
import { flashcardKeyAction } from '../utils/flashcardKeys'
import { quizKeyAction } from '../utils/quizKeys'
import { getSubjectQualification, subjectColour, getSubjectList } from '../data/subjects'
import { canonicalBoard, boardLabel } from '../data/boards'
import BoardOptions from '../components/BoardOptions'
import { subjectIdentityForName } from '../utils/subjectKey'
import { detectCommandWord } from '../utils/commandWords'
import { buildDueQueue, nextSchedule, daysOverdue, subjectsNotPracticedThisWeek } from '../utils/spacedRepetition'
import { generateFlashcardsPDF } from '../utils/pdfFlashcards'
import ExportButton from '../components/ExportButton'
import AIOutput from '../components/AIOutput'
import CommandWordHint from '../components/CommandWordHint'
import SkillFlashcardSuggestion from '../components/SkillFlashcardSuggestion'
import MemoryAidButton from '../components/MemoryAidButton'
import PhotoCapture from '../components/PhotoCapture'
import MathSymbolToolbar from '../components/MathSymbolToolbar'
import RichText from '../components/RichText'
import AutoFormatTextarea from '../components/AutoFormatTextarea'
import UpgradeNotice from '../components/UpgradeNotice'
import { useFreeUses } from '../hooks/useFreeUses'
import { consumeFeatureUse, isUpgradeCode, entitlementMessage } from '../utils/entitlementsClient'
import { formatMathSymbols, stripMarkers } from '../utils/richText'
import { componentForSubject } from '../components/illustrations/SubjectIllustration'
import toast from 'react-hot-toast'
import {
  Zap, BookOpen, Brain, ChevronLeft, ChevronRight,
  RotateCcw, Copy, Check, Download, Shuffle, X, Plus,
  ClipboardList, Globe, Lock, Trash2, Edit3, Save,
  Users, ChevronDown, Repeat, BarChart2,
  Layers, PenLine, SpellCheck, Grid3x3, ListChecks,
  Trophy, PartyPopper, Sprout, FileText, Timer, CheckCircle2,
  Maximize2, Minimize2, Volume2, VolumeX,
} from 'lucide-react'
import SubjectTile from '../components/illustrations/SubjectTile'
import EmptyState from '../components/illustrations/EmptyState'
import './Study.css'

// Subject-aware hero illustration — delegates to the shared resolver in
// components/illustrations/SubjectIllustration.jsx, also used by Dashboard.jsx, Topics.jsx and TopicDetail.jsx, so the
// same subject renders the same illustration everywhere rather than just biology-or-generic.
function SubjectIllustration({ subject, size = 64 }) {
  const Illustration = componentForSubject(subject)
  return <Illustration size={size} />
}

// ── Question sounds ─────────────────────────────────────────────────────────────────────────────────
// A short tone when a question is answered, played by utils/studySounds.js (Web Audio, no files). 3 = got it, 1 = missed;
// 2 (partly) stays silent. The setting is profile.studySounds (on unless it is false); Settings has the same switch.
function playOutcome(outcome) {
  try {
    if (outcome === 3) playCorrect()
    else if (outcome === 1) playIncorrect()
  } catch { /* a sound is never worth failing an answer for */ }
}

// Save progress failed: say why (the Firestore error code when there is one) instead of a bare "could not".
function reportProgressSaveFailure(e) {
  console.error('[study] save progress failed', e?.code, e?.message)
  toast.error('Could not save your progress' + (e?.code ? ' (' + e.code + ')' : '') + '. Try again.')
}

// A speaker button to mute or unmute the question sounds in one tap. The choice is stored on the profile.
function SoundToggle() {
  const { user, profile } = useAuth()
  const on = profile?.studySounds !== false
  async function toggle() {
    const next = !on
    setSoundsEnabled(next)                      // takes effect at once; the profile follows
    try {
      await updateUserProfile(user.uid, { studySounds: next })
    } catch (e) {
      console.error('[study] could not save the sound setting', e?.code, e?.message)
      setSoundsEnabled(on)
      toast.error('Could not save that setting. Try again.')
    }
  }
  return (
    <button type="button" className="btn btn-ghost btn-icon" onClick={toggle} style={{ minWidth: 44, minHeight: 44 }}
      aria-label={on ? 'Mute question sounds' : 'Turn question sounds on'} title={on ? 'Question sounds on' : 'Question sounds off'}>
      {on ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
    </button>
  )
}

// Flashcard sets only carry board+level when they're official/admin-generated
// (saveOfficialFlashcardSet stamps both) — a regular user's own saveFlashcardSet call
// never captures them (see firestore.js), so for "my sets" the only honest source is the
// board/qualification already on that subject's entry in the student's own profile. This
// mirrors how the board and level are resolved per subject elsewhere on this page.
function deriveSetBoardLevel(set, profile) {
  // 1. The set's own stamped board / level (canonical spelling), or - for an official set that predates
  //    those fields - the board and level written in its generated title (utils/flashcardMeta.js).
  const meta = setBoardLevel(set)
  if (meta.board && meta.level) return { board: meta.board, level: meta.level }
  // 2. Without a profile (someone else's public set) there is no honest source to guess from, so the
  //    unknown parts stay null. The viewer's profile is NEVER used for sets that are not theirs: doing
  //    so made every unstamped set look like it belonged to the viewer's own boards, so a student
  //    could only ever find AQA or CCEA sets if those were the boards on their own subjects.
  if (!profile) return { board: meta.board || null, level: meta.level || null }
  // 3. The viewer's OWN sets: fall back to the board and qualification on that subject in their profile.
  const subjMeta = profile?.subjects?.find(s => s.name === set.subject)
  return {
    board: meta.board || (subjMeta?.board ? canonicalBoard(subjMeta.board) : null),
    level: meta.level || (subjMeta ? getSubjectQualification(subjMeta, profile) : null),
  }
}

// Used at SAVE time (not view time) to stamp a new set with the saving user's own board/level for
// that subject, so it has real data instead of needing to be derived/guessed later.
function myQualificationFor(subject, profile) {
  const subjMeta = profile?.subjects?.find(s => s.name === subject)
  if (!subjMeta) return {}
  return { board: subjMeta.board || undefined, level: getSubjectQualification(subjMeta, profile) || undefined }
}

/* ── Helpers ───────────────────────────────────────────────────────────────── */

/* ── Flip card ─────────────────────────────────────────────────────────────── */
function FlipCard({ card, index, total, onRate, showRate, uid, subject, struggling, onPrev, onNext }) {
  // Flip state belongs to ONE card: it is stored as "the index that is flipped", so moving to a
  // different card is unflipped in the very same render. (The old effect reset it a render later,
  // which showed the next or previous card's answer for a moment.) The inner element is also keyed
  // by card, so it mounts unflipped instead of animating back from 180 degrees - that rotation
  // would otherwise expose the new card's answer side halfway through.
  const [flippedIndex, setFlippedIndex] = useState(null)
  const flipped = flippedIndex === index
  const accent = subjectColour(subject)
  const flip = () => setFlippedIndex(f => (f === index ? null : index))
  // Keyboard: Space or Enter flips, Left and Right move between cards, 1 / 2 / 3 rate once the card is flipped (utils/flashcardKeys.js
  // decides what a key means). The handler reads the latest props through a ref, so it is attached once rather than on every render,
  // and it stands down while any dialog is open.
  // listed in the shortcut list; the keys themselves are handled below (utils/flashcardKeys.js)
  useShortcuts([{ keys: 'Space', label: 'Flip the card', group: 'Flashcards', info: true }, { keys: 'ArrowLeft', label: 'Previous card', group: 'Flashcards', info: true }, { keys: 'ArrowRight', label: 'Next card', group: 'Flashcards', info: true }, { keys: '1', label: 'Rate the card (1, 2 or 3), once flipped', group: 'Flashcards', info: true }])
  const keysRef = useRef(null)
  keysRef.current = { flipped, canRate: !!(showRate && onRate), hasPrev: !!onPrev, hasNext: !!onNext, flip, onPrev, onNext, onRate }
  useEffect(() => {
    const onKey = (e) => {
      const k = keysRef.current
      const act = flashcardKeyAction(e, k)
      if (!act || document.querySelector('.modal-overlay, [role="dialog"], [aria-modal="true"]')) return
      e.preventDefault()
      if (act === 'flip') k.flip()
      else if (act === 'prev') k.onPrev()
      else if (act === 'next') k.onNext()
      else k.onRate(Number(act.slice(4)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // The card is a button for a keyboard or screen reader. Its label carries the face on show, because a button's own contents are not read out.
  const cardLabel = `Card ${index + 1} of ${total}. ${flipped ? 'Answer' : 'Question'}: ${stripMarkers(flipped ? card.a : card.q)}. Press Space to ${flipped ? 'show the question' : 'show the answer'}.`
  return (
    <div className="rf-flip-wrap">
      <div className="rf-flip-card" role="button" tabIndex={0} aria-label={cardLabel}
        onClick={flip}
        onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) flip() } }}>
        <div key={index} className={`rf-flip-inner${flipped ? ' is-flipped' : ''}`}>
          <div className="rf-flip-face" style={{ borderColor: accent + '4d' }}>
            <div className="rf-flip-eyebrow" style={{ color: accent }}>Card {index+1} of {total}</div>
            <div className="rf-flip-q"><RichText text={card.q} /></div>
            <div className="rf-flip-hint">Tap to flip</div>
          </div>
          <div className="rf-flip-face is-back">
            <div className="rf-flip-eyebrow">Answer</div>
            <div className="rf-flip-a"><RichText text={card.a} /></div>
          </div>
        </div>
      </div>
      {flipped && uid && (
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <MemoryAidButton key={card.q} front={card.q} back={card.a} subject={subject} uid={uid} struggling={struggling} />
        </div>
      )}
      {showRate && flipped && onRate && (
        <div className="rf-rate-row">
          <button className="rf-rate-btn is-bad" onClick={() => onRate(1)}>Didn't know</button>
          <button className="rf-rate-btn is-mid" onClick={() => onRate(2)}>Partially</button>
          <button className="rf-rate-btn is-good" onClick={() => onRate(3)}>Got it!</button>
        </div>
      )}
    </div>
  )
}

function LearnMode({ cards, onDone, onAttempt }) {
  const [queue,setQueue]     = useState(() => cards.map((c,i) => ({...c,_i:i,attempts:0})))
  const [idx,setIdx]         = useState(0)
  const [shown,setShown]     = useState(false)
  const [done,setDone]       = useState([])
  const [mastered,setMastered]= useState(new Set())
  function rate(val) {
    const card = queue[idx]
    onAttempt?.(card, val)
    const correct = val === 3
    if (correct) {
      const nm = new Set(mastered); nm.add(card._i); setMastered(nm)
      setDone(d => [...d, {...card,correct:true}])
      const rest = queue.filter((_,i)=>i!==idx)
      if (!rest.length) { onDone(done.length+1, cards.length); return }
      setQueue(rest); setIdx(i=>Math.min(i,rest.length-1))
    } else {
      const updated = queue.filter((_,i)=>i!==idx)
      updated.splice(Math.min(idx+3,updated.length),0,{...card,attempts:card.attempts+1})
      setQueue(updated); setDone(d=>[...d,{...card,correct:false}]); setIdx(i=>Math.min(i,updated.length-1))
    }
    setShown(false)
  }
  if (!queue.length) return null
  const card = queue[idx]
  return (
    <div>
      <div style={{ marginBottom:14 }}>
        <div className="rf-progress-row">
          <span>{mastered.size}/{cards.length} mastered</span><span>{queue.length} remaining</span>
        </div>
        <div className="rf-progress-track">
          <div className="rf-progress-fill" style={{ width:Math.round(mastered.size/cards.length*100)+'%' }} />
        </div>
      </div>
      <div className="rf-q-card" style={{ minHeight:160 }}>
        <div className="rf-q-eyebrow-row">
          <span className="rf-q-eyebrow">{card.attempts>0?`Revisiting (seen ${card.attempts}x)`:'Term'}</span>
        </div>
        <div className="rf-q-text" style={{ marginBottom:shown?16:0 }}><RichText text={card.q} /></div>
        {shown && <div style={{ borderTop:'1px solid var(--border)', paddingTop:14, marginTop:4 }}>
          <div className="rf-q-eyebrow" style={{ color:'var(--success)', marginBottom:8 }}>Definition</div>
          <div style={{ fontSize:'0.95rem', lineHeight:1.6 }}><RichText text={card.a} /></div>
        </div>}
      </div>
      {!shown ? (
        <button className="btn btn-primary" style={{ width:'100%' }} onClick={()=>setShown(true)}>Show answer</button>
      ) : (
        <div className="rf-rate-row">
          <button className="rf-rate-btn is-bad" onClick={()=>rate(1)}>Didn't know</button>
          <button className="rf-rate-btn is-mid" onClick={()=>rate(2)}>Almost</button>
          <button className="rf-rate-btn is-good" onClick={()=>rate(3)}>Got it!</button>
        </div>
      )}
    </div>
  )
}

function AIWriteMarker({ question, correctAnswer, studentAnswer, uid, onResult, autoMark = false }) {
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState(null)
  const [disputed,setDisputed]= useState(false)
  const [disputeNote,setDisputeNote]= useState('')
  const [disputeResult,setDisputeResult]= useState(null)
  const [disputeLoading,setDisputeLoading]= useState(false)

  // Auto-trigger marking when mounted with autoMark prop
  useEffect(() => {
    if (autoMark && !result && !loading) mark()
  }, [autoMark])

  async function mark() {
    setLoading(true)
    try {
      const { callAI } = await import('../utils/ai')
      const prompt = `You are marking a student's written answer for a flashcard exercise. Be lenient — accept synonyms, paraphrases, and partial answers where the key concept is clearly demonstrated.

Question: ${question}
Correct answer: ${correctAnswer}
Student's answer: ${studentAnswer}

Respond in this exact format:
VERDICT: CORRECT or INCORRECT
SCORE: 1 or 0
FEEDBACK: One sentence explaining your verdict.`
      const res = await callAI(prompt, null, 300, uid)
      if (res.error) { onResult(null, 'AI error'); return }      // null: no verdict because the marker could not run (false means marked wrong)
      const text = res.text || ''
      const correct = /VERDICT:\s*CORRECT/i.test(text)
      const feedback = (text.match(/FEEDBACK:\s*(.+)/i) || [])[1] || (correct ? 'Good answer!' : 'Not quite right.')
      setResult({ correct, feedback })
      onResult(correct, feedback)
    } catch(e) { onResult(null, 'Could not mark') }
    finally { setLoading(false) }
  }

  async function dispute() {
    if (!disputeNote.trim()) return
    setDisputeLoading(true)
    try {
      const { callAI } = await import('../utils/ai')
      const prompt = `A student is disputing their flashcard answer marking. Reconsider carefully.

Question: ${question}
Correct answer: ${correctAnswer}
Student's answer: ${studentAnswer}
Student's dispute: ${disputeNote}

Be open-minded. If the student makes a valid point, change the verdict.
Respond in this exact format:
VERDICT: CORRECT or INCORRECT
FEEDBACK: One sentence.`
      const res = await callAI(prompt, null, 200, uid)
      const text = res.text || ''
      const correct = /VERDICT:\s*CORRECT/i.test(text)
      const feedback = (text.match(/FEEDBACK:\s*(.+)/i) || [])[1] || 'Decision stands.'
      setDisputeResult({ correct, feedback })
      onResult(correct, feedback)
    } catch(e) {}
    finally { setDisputeLoading(false) }
  }

  if (!result && !loading) return (
    <button className="btn btn-secondary btn-sm" onClick={mark} style={{ display:'flex', alignItems:'center', gap:6 }}>
      <Edit3 size={13} /> Mark answer
    </button>
  )
  if (loading) return <span style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>Marking…</span>

  const final = disputeResult || result
  return (
    <div style={{ marginTop:10 }}>
      <div style={{ padding:'10px 14px', borderRadius:10,
        background: final.correct?'var(--success-pale)':'var(--danger-pale)',
        border:`1px solid ${final.correct?'var(--success-border)':'var(--danger-border)'}`,
        marginBottom:8 }}>
        <div style={{ fontWeight:700, color:final.correct?'var(--success)':'var(--danger)', fontSize:'0.85rem', marginBottom:4, display:'flex', alignItems:'center', gap:5 }}>
          {final.correct ? <CheckCircle2 size={14}/> : <X size={14}/>} {final.correct ? 'Correct' : 'Incorrect'}
        </div>
        <div style={{ fontSize:'0.82rem', color:'var(--text-secondary)' }}><RichText text={final.feedback} /></div>
      </div>
      {!disputeResult && !final.correct && !disputed && (
        <button className="btn btn-ghost btn-sm" onClick={() => setDisputed(true)} style={{ fontSize:'0.78rem' }}>
          Dispute this mark
        </button>
      )}
      {disputed && !disputeResult && (
        <div style={{ display:'flex', gap:6, alignItems:'flex-start' }}>
          <input className="input" style={{ fontSize:'0.82rem', padding:'6px 10px' }}
            value={disputeNote} onChange={e=>setDisputeNote(e.target.value)}
            placeholder="Why do you think your answer is correct?" />
          <button className="btn btn-secondary btn-sm" onClick={dispute} disabled={disputeLoading || !disputeNote.trim()}>
            {disputeLoading ? '…' : 'Submit'}
          </button>
        </div>
      )}
    </div>
  )
}

function WriteMode({ cards, onDone, uid, onAttempt }) {
  const [deck]              = useState(() => [...cards].sort(()=>Math.random()-.5))
  const [idx,setIdx]        = useState(0)
  const [input,setInput]    = useState('')
  const [checked,setChecked]= useState(null) // null | 'pending' | 'correct' | 'wrong'
  const [scores,setScores]  = useState([])
  const inputRef = useRef(null)
  const [confirmEnd, setConfirmEnd] = useState(false)   // "Finish the quiz now?" is open

  useEffect(()=>{ setInput(''); setChecked(null); setConfirmEnd(false); inputRef.current?.focus() },[idx])

  // Finish now: only questions with a final result count (a written answer still being marked does not, nor do unseen ones).
  function finishEarly() {
    const r = earlyWriteResult(deck, scores)
    if (!r.total) return
    onDone(r.got, r.total, r.missed)
  }

  function handleAIResult(correct) {
    if (checked === 'idk') return      // "I don't know" is already marked wrong, and its revealed answer has to stay on screen
    if (correct === null) { setChecked('unmarked'); return }      // the marker could not run: nothing is recorded or scored
    // Called by AIWriteMarker with the AI verdict — sets final state and records score
    onAttempt?.(deck[idx], correct ? 3 : 1)
    setScores(s => {
      const ns = [...s]
      ns[idx] = correct ? 1 : 0
      return ns
    })
    setChecked(correct ? 'correct' : 'wrong')
  }

  // Ctrl+Enter and the Submit button share one path (check() was never defined here, so the
  // shortcut threw a ReferenceError).
  function submitAnswer() { if (input.trim()) setChecked('pending') }

  function next() {
    if (idx >= deck.length-1) {
      const missed = deck.filter((c, i) => !scores[i])
      onDone(scores.filter(Boolean).length, deck.length, missed)
      return
    }
    setIdx(i=>i+1)
  }

  const card = deck[idx]

  return (
    <div>
      <div style={{ marginBottom:14 }}>
        <div className="rf-progress-row">
          <span>{idx+1}/{deck.length}</span><span style={{color:'var(--success)'}}>{scores.filter(Boolean).length} correct</span>
        </div>
        <div className="rf-progress-track">
          <div className="rf-progress-fill" style={{ width:Math.round(idx/deck.length*100)+'%' }} />
        </div>
      </div>
      <div className="rf-q-card">
        <div className="rf-q-eyebrow-row"><span className="rf-q-eyebrow">Write the definition</span></div>
        <div className="rf-q-text" style={{ marginBottom:16 }}><RichText text={card.q} /></div>
        <AutoFormatTextarea ref={inputRef} className="textarea"
          style={{ minHeight:80, fontSize:'0.9rem', borderColor:checked==='correct'?'var(--success)':checked==='wrong'?'var(--danger)':undefined }}
          value={input} onValueChange={setInput}
          onKeyDown={e=>{if((e.ctrlKey&&e.key==='Enter')&&!checked)submitAnswer()}}
          placeholder="Type your answer… (Ctrl+Enter to check)" disabled={!!checked} />
        {!checked && <MathSymbolToolbar fieldRef={inputRef} value={input} onChange={setInput} />}
        {/* AI marking shown once an answer is submitted. Not after "I don't know": nothing was written, and the marker would
            mark the empty box and overwrite the revealed answer with a verdict. */}
        {checked && checked !== 'idk' && (
          <div style={{ marginTop:10 }}>
            <AIWriteMarker question={card.q} correctAnswer={card.a} studentAnswer={input} uid={uid}
              onResult={(correct) => handleAIResult(correct)} autoMark />
          </div>
        )}
      </div>
      {!checked && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitAnswer} disabled={!input.trim()}>
            Submit answer
          </button>
          <button className="btn btn-secondary" onClick={() => {
            onAttempt?.(deck[idx], 1)
            setChecked('idk')
            setScores(s => { const ns=[...s]; ns[idx]=0; return ns })
          }}>
            I don't know
          </button>
        </div>
      )}
      {checked === 'idk' && (
        <div style={{ marginTop: 10, padding: '12px 16px', borderRadius: 'var(--radius-lg)',
          background: 'var(--warning-pale)', border: '1px solid var(--warning-border)', marginBottom: 10 }}>
          <div style={{ fontWeight: 700, color: 'var(--warning)', marginBottom: 6, fontSize: '0.85rem' }}>
            Answer revealed
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.6 }}><RichText text={card.a} /></div>
        </div>
      )}
      {checked === 'unmarked' && (
        <div style={{ marginBottom: 10, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          This answer could not be marked just now. Press Mark answer to try again, or carry on: it will not count as correct.
        </div>
      )}
      {checked && checked !== 'pending' && (
        <button className="btn btn-primary" style={{width:'100%'}} onClick={next}>{idx>=deck.length-1?'See results':'Next'}</button>
      )}
      {idx < deck.length - 1 && checked !== 'pending' && earlyWriteResult(deck, scores).total > 0 && (
        confirmEnd ? (
          <div className="card" style={{ padding: 14, marginTop: 12 }}>
            <div style={{ fontWeight: 700 }}>Finish the quiz now?</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '2px 0 10px' }}>
              You have answered {earlyWriteResult(deck, scores).total} of {deck.length}. Your score and progress count those only; the rest will not be marked wrong.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={finishEarly}>Finish now</button>
              <button className="btn btn-secondary" onClick={() => setConfirmEnd(false)}>Keep going</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => setConfirmEnd(true)}>Finish quiz now</button>
        )
      )}
    </div>
  )
}

function MatchMode({ cards, onDone, onAttempt }) {
  const n = Math.min(6, cards.length)
  function makeBoard() {
    const picked = [...cards].sort(()=>Math.random()-.5).slice(0,n)
    const terms = picked.map((c,i)=>({id:'t'+i,text:c.q,pairId:i,type:'term'}))
    const defs  = picked.map((c,i)=>({id:'d'+i,text:c.a,pairId:i,type:'def'}))
    return [...terms,...defs].sort(()=>Math.random()-.5)
  }
  const [tiles,setTiles]       = useState(makeBoard)
  const [selected,setSelected] = useState(null)
  const [matched,setMatched]   = useState(new Set())
  const [wrong,setWrong]       = useState(new Set())
  const [moves,setMoves]       = useState(0)
  const [start]                = useState(Date.now())
  const [elapsed,setElapsed]   = useState(0)
  const [done,setDone]         = useState(false)
  function pad2(n){return String(n).padStart(2,'0')}
  useEffect(()=>{ if(done)return; const t=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),500); return()=>clearInterval(t) },[done])
  function select(tile) {
    if(matched.has(tile.id)||wrong.has(tile.id))return
    if(!selected){setSelected(tile);return}
    if(selected.id===tile.id){setSelected(null);return}
    setMoves(m=>m+1)
    if(selected.pairId===tile.pairId&&selected.type!==tile.type){
      const nm=new Set(matched);nm.add(selected.id);nm.add(tile.id);setMatched(nm);setSelected(null)
      { const term = selected.type==='term' ? selected : tile; const matchedCard = cards.find(c=>c.q===term.text); if (matchedCard) onAttempt?.(matchedCard, 3) }
      if(nm.size===tiles.length){setDone(true);onDone(n,n)}
    } else {
      setWrong(new Set([selected.id,tile.id]))
      setTimeout(()=>{setWrong(new Set());setSelected(null)},800)
    }
  }
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:14, fontSize:'0.85rem', color:'var(--text-muted)' }}>
        <span>Time: {Math.floor(elapsed/60)}:{pad2(elapsed%60)}</span>
        <span>{matched.size/2}/{n} matched</span>
        <span>{moves} moves</span>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
        {tiles.map(tile=>{
          const isM=matched.has(tile.id),isW=wrong.has(tile.id),isS=selected?.id===tile.id
          return <button key={tile.id} onClick={()=>!isM&&select(tile)}
            style={{ padding:'14px 12px', borderRadius:'var(--radius-lg)', cursor:isM?'default':'pointer',
              fontWeight:600, fontSize:'0.82rem', lineHeight:1.4, textAlign:'center', transition:'all 0.2s',
              background:isM?'var(--success-pale)':isW?'var(--danger-pale)':isS?'var(--accent-pale)':'var(--bg-surface)',
              border:`2px solid ${isM?'var(--success-border)':isW?'var(--danger-border)':isS?'var(--accent)':'var(--border)'}`,
              color:isM?'var(--success)':isW?'var(--danger)':isS?'var(--accent-light)':'var(--text-primary)',
              transform:isS?'scale(1.03)':'scale(1)', opacity:isM?.6:1 }}>
            {tile.text}
          </button>
        })}
      </div>
      {done&&<div style={{ marginTop:16, padding:'14px 18px', borderRadius:'var(--radius-lg)', background:'var(--success-pale)', border:'1px solid var(--success-border)', textAlign:'center' }}>
        <span style={{ fontWeight:700, color:'var(--success)' }}>All matched in {Math.floor(elapsed/60)}:{pad2(elapsed%60)} with {moves} moves!</span>
      </div>}
    </div>
  )
}

function SpellMode({ cards, onDone, onAttempt }) {
  const [deck]              = useState(()=>[...cards].sort(()=>Math.random()-.5))
  const [idx,setIdx]        = useState(0)
  const [input,setInput]    = useState('')
  const [checked,setChecked]= useState(null)
  const [scores,setScores]  = useState([])
  const inputRef = useRef(null)
  useEffect(()=>{setInput('');setChecked(null);inputRef.current?.focus()},[idx])
  const card=deck[idx]
  const hint=card.a[0]+'_'.repeat(Math.max(0,card.a.length-1))
  function check(){const ok=input.toLowerCase().trim()===card.a.toLowerCase().trim();onAttempt?.(card,ok?3:1);setChecked(ok?'correct':'wrong');setScores(s=>[...s,ok?1:0])}
  function next(){if(idx>=deck.length-1){onDone(scores.filter(Boolean).length,deck.length);return}setIdx(i=>i+1)}
  return (
    <div>
      <div style={{ marginBottom:14 }}>
        <div className="rf-progress-row">
          <span>{idx+1}/{deck.length}</span><span style={{color:'var(--success)'}}>{scores.filter(Boolean).length} correct</span>
        </div>
        <div className="rf-progress-track">
          <div className="rf-progress-fill" style={{ width:Math.round(idx/deck.length*100)+'%' }} />
        </div>
      </div>
      <div className="rf-q-card">
        <div className="rf-q-eyebrow-row"><span className="rf-q-eyebrow">Spell the definition</span></div>
        <div className="rf-q-text" style={{ marginBottom:12 }}><RichText text={card.q} /></div>
        <div style={{ fontFamily:'monospace', fontSize:'1rem', color:'var(--text-muted)', letterSpacing:'0.15em', marginBottom:14, padding:'8px 12px', background:'var(--bg-hover)', borderRadius:8 }}>{hint}</div>
        <input ref={inputRef} className="input"
          style={{ borderColor:checked==='correct'?'var(--success)':checked==='wrong'?'var(--danger)':undefined }}
          value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{if((e.key==='Enter'||e.ctrlKey&&e.key==='Enter')&&!checked)check()}}
          placeholder="Spell out the full definition… (Enter to check)" disabled={!!checked} />
        {!checked && <MathSymbolToolbar fieldRef={inputRef} value={input} onChange={setInput} />}
        {checked==='wrong'&&<div style={{ marginTop:10, fontSize:'0.85rem', color:'var(--danger)', padding:'8px 12px', background:'var(--danger-pale)', borderRadius:8, border:'1px solid var(--danger-border)' }}>
          Correct spelling: <strong>{card.a}</strong>
        </div>}
        {checked==='correct'&&<div style={{ marginTop:10, fontSize:'0.85rem', color:'var(--success)' }}>Correct!</div>}
      </div>
      {!checked?<button className="btn btn-primary" style={{width:'100%'}} onClick={check} disabled={!input.trim()}>Check spelling</button>
        :<button className="btn btn-primary" style={{width:'100%'}} onClick={next}>{idx>=deck.length-1?'See results':'Next'}</button>}
    </div>
  )
}

// A new quiz waits at most this long for its first AI-written options before it starts without them (the top-up carries on in the background).
const FIRST_BATCH_WAIT_MS = 4000
function TestMode({ cards, pool, onDone, uid, timePerQuestion, setId, onAttempt, resume, snapshotRef }) {
  const [qs, setQs]         = useState([])
  const [idx, setIdx]       = useState(resume ? resume.idx : 0)
  const [finished, setFin]  = useState(false)
  const [building, setBuilding] = useState(true)
  const [timeLeft, setTimeLeft] = useState(timePerQuestion || null)
  // AI-written options for questions the student has not reached yet, { [position in the quiz]: options }. They sit beside
  // `qs` rather than in it, so the background top-up below can never overwrite an answer that is being given.
  const [aiOptions, setAiOptions] = useState({})
  const qsRef  = useRef([])
  const idxRef = useRef(resume ? resume.idx : 0)
  const topUp  = useRef(null)
  const answerRef = useRef(null)                       // the written answer on screen (one question is shown at a time)
  const [confirmEnd, setConfirmEnd] = useState(false)  // "Finish the quiz now?" is open
  useEffect(() => { qsRef.current = qs }, [qs])
  useEffect(() => { idxRef.current = idx }, [idx])
  // "Continue your quiz": the parent (QuizTab) asks for the quiz as it stands when the student presses Save progress. What the student
  // SAW is what is kept, so the AI-written options on screen are included, not only the ones the deck started with.
  useEffect(() => {
    if (!snapshotRef) return undefined
    const read = () => (finished || !qs.length ? null : snapshotQuiz(qs, aiOptions))
    snapshotRef.current = read
    return () => { if (snapshotRef.current === read) snapshotRef.current = null }
  }, [qs, aiOptions, finished, snapshotRef])

  // Every question starts on real answers taken from the same set. Nothing has to be fetched for that, so the quiz begins
  // at once and cannot fail; better, AI-written options are swapped in as they arrive (see utils/distractors.js).
  // Every third question is a written answer instead. `pool` is the whole set when the quiz uses only part of it.
  function buildDeck() {
    return shuffled(cards).map((card, i) => {
      const written = { type: 'write', card, answer: '', checked: null, opts: [] }
      if (i % 3 === 2) return written
      const wrongs = pickLocalDistractors(pool || cards, card, 3)
      return wrongs.length ? { type: 'mc', card, opts: buildOptions(card, wrongs), selected: null, checked: null } : written
    })
  }

  useEffect(() => {
    let cancelled = false
    async function init() {
      const deck = resume ? deckFromDraft(resume, cards, pool) : buildDeck()      // a continued quiz starts from the saved one
      const status = {}
      const ai = {}
      let hadCache = false
      // A saved set's AI options may already be stored from an earlier quiz on it (for official and community sets, from
      // anyone's): used at once. The wait is short, and a slow or failed read just starts the quiz without them.
      if (setId) {
        const cached = await Promise.race([getCachedDistractors(setId), new Promise(resolve => setTimeout(() => resolve(null), 1500))]).catch(() => null)
        if (cached) {
          hadCache = true
          deck.forEach((q, i) => {
            if (q.type !== 'mc') return
            const wrongs = cleanProposed(q.card.a, cached[cardKey(q.card)])
            if (wrongs.length >= 3) { ai[i] = buildOptions(q.card, wrongs); status[i] = 'done' }
          })
        }
      }
      if (cancelled) return
      qsRef.current = deck
      // A new quiz waits (briefly) for its first AI options, so question 1 starts with them. Nothing to wait for when the quiz is a
      // continued one, or when the set's options were already cached for every multiple-choice question.
      let releaseFirst = () => {}
      const firstBatch = new Promise(resolve => { releaseFirst = resolve })
      let loadingPhase = !resume && deck.some((q, i) => q.type === 'mc' && status[i] !== 'done')
      topUp.current = createDistractorTopUp({
        getQuestions: () => qsRef.current,
        getCurrent: () => (loadingPhase ? -1 : idxRef.current),      // while loading no question counts as reached, so question 1 is upgraded too
        fetchBatch: (items) => generateDistractorBatch(items, uid),
        onUpgrade: (fresh) => { if (!cancelled) setAiOptions(prev => ({ ...prev, ...fresh })); releaseFirst() },
        onComplete: (found) => { if (setId) saveCachedDistractors(setId, found) },
        status, hadCache,
      })
      if (loadingPhase) {
        topUp.current.kick().then(releaseFirst, releaseFirst)        // the loop ended (all done, failed, or today's allowance is used): stop waiting
        let timer
        await Promise.race([firstBatch, new Promise(resolve => { timer = setTimeout(resolve, FIRST_BATCH_WAIT_MS) })])
        clearTimeout(timer)
        loadingPhase = false
        if (cancelled) return
      }
      setAiOptions(prev => ({ ...ai, ...prev })); setQs(deck); setBuilding(false)
      topUp.current.kick()
    }
    init()
    return () => { cancelled = true; if (topUp.current) topUp.current.stop() }
  }, [])
  // Each new question is a chance to top up the ones ahead.
  useEffect(() => { if (topUp.current) topUp.current.kick() }, [idx])
  // The "Finish the quiz now?" box belongs to one question: moving on closes it.
  useEffect(() => { setConfirmEnd(false) }, [idx])
  // Keyboard: 1-4 or A-D choose an option, Enter or the right arrow go to the next question (utils/quizKeys.js). Typing in a box, an open
  // dialog, or the "Finish the quiz now?" box never triggers it.
  // listed in the shortcut list; handled below (utils/quizKeys.js)
  useShortcuts([{ keys: '1', label: 'Choose an answer (1 to 4, or A to D)', group: 'Quiz', info: true }, { keys: 'ArrowRight', label: 'Next question', group: 'Quiz', info: true }])
  useEffect(() => {
    const onKey = (e) => {
      const cur = qs[idx]
      if (!cur || finished || confirmEnd || document.querySelector('.modal-overlay, [role="dialog"], [aria-modal="true"]')) return
      const opts = aiOptions[idx] || cur.opts
      const act = quizKeyAction(e, { isMc: cur.type === 'mc', answered: cur.checked !== null, optionCount: opts.length, canAdvance: cur.checked !== null && cur.checked !== 'pending' })
      if (!act) return
      e.preventDefault()
      if (act.type === 'option') selectMC(opts[act.index])
      else next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Timed Challenge mode only — resets the clock every time the question changes.
  useEffect(() => {
    if (!timePerQuestion) return
    setTimeLeft(timePerQuestion)
  }, [idx, timePerQuestion])

  useEffect(() => {
    if (!timePerQuestion || finished || !qs.length) return
    if (qs[idx]?.checked !== null) return // already answered — no need to keep ticking
    if (timeLeft <= 0) {
      const u = [...qs]
      u[idx] = { ...u[idx], checked: 'timeout' }
      onAttempt?.(u[idx].card, 1)
      setQs(u)
      return
    }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [timeLeft, timePerQuestion, finished, qs, idx])

  function selectMC(opt) {
    if (qs[idx].checked !== null) return
    const u = [...qs]
    const isRight = opt.a === u[idx].card.a
    u[idx] = { ...u[idx], selected: opt, checked: isRight ? 'correct' : 'wrong' }
    onAttempt?.(u[idx].card, isRight ? 3 : 1)
    setQs(u)
  }

  function submitWrite() {
    // Set to 'pending' so the AI marker shows — it will call handleWriteAI with the real verdict
    const u = [...qs]; u[idx] = { ...u[idx], checked: 'pending' }; setQs(u)
  }

  function handleWriteAI(correct) {
    const u = [...qs]
    if (correct === null) { u[idx] = { ...u[idx], checked: 'unmarked' }; setQs(u); return }      // the marker could not run: nothing is recorded
    u[idx] = { ...u[idx], checked: correct ? 'correct' : 'wrong' }; setQs(u)
    onAttempt?.(u[idx].card, correct ? 3 : 1)
  }

  // Finish now: only questions with a final result count (a written answer still being marked does not, nor do unseen ones).
  function finishEarly() {
    const r = earlyQuizResult(qs)
    if (!r.total) return
    if (topUp.current) topUp.current.stop()
    setFin(true); onDone(r.got, r.total, r.missed)
  }

  function next() {
    if (idx >= qs.length - 1) {
      const sc = qs.filter(q => q.checked === 'correct').length
      const missed = qs.filter(q => q.checked !== 'correct').map(q => q.card)
      if (topUp.current) topUp.current.stop()
      setFin(true); onDone(sc, qs.length, missed); return
    }
    idxRef.current += 1               // at once, so a reply that lands right now cannot change the question about to be shown
    setIdx(i => i + 1)
  }

  if (building || !qs.length) return (
    <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
      <div style={{ fontSize: '0.9rem' }}>Getting your quiz ready…</div>
    </div>
  )
  if (finished) return null

  const q = qs[idx]
  const answeredCount = qs.filter(x => x.checked !== null).length
  const correctCount  = qs.filter(x => x.checked === 'correct').length
  const accuracyPct   = answeredCount ? Math.round(correctCount / answeredCount * 100) : 0
  const RING_R = 80, RING_CIRC = 2 * Math.PI * RING_R
  const ringPct = timePerQuestion ? Math.max(0, timeLeft / timePerQuestion) : (qs.length ? idx / qs.length : 0)
  const ringUrgent = timePerQuestion && q.checked === null && timeLeft <= 5

  return (
    <div>
      {/* Hero ring — counts down per-question when Timed Challenge is on, otherwise shows question progress */}
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div className="rf-hero-timer">
          <svg viewBox="0 0 168 168">
            <circle className="rf-hero-timer-bg" cx="84" cy="84" r={RING_R} />
            <circle className={`rf-hero-timer-fg${ringUrgent ? ' is-urgent' : ''}`} cx="84" cy="84" r={RING_R}
              strokeDasharray={RING_CIRC} strokeDashoffset={RING_CIRC * (1 - ringPct)} />
          </svg>
          <div className="rf-hero-timer-mid">
            <div className="rf-hero-timer-num">{timePerQuestion ? Math.max(0, timeLeft) : idx + 1}</div>
            <div className="rf-hero-timer-sub">{timePerQuestion ? 'seconds left' : `of ${qs.length}`}</div>
          </div>
        </div>
      </div>

      <div className="rf-results-stats">
        <div className="rf-results-stat">
          <div className="rf-results-stat-num">{answeredCount}/{qs.length}</div>
          <div className="rf-results-stat-label">Answered</div>
        </div>
        <div className="rf-results-stat">
          <div className="rf-results-stat-num" style={{ color: 'var(--accent)' }}>{accuracyPct}%</div>
          <div className="rf-results-stat-label">Accuracy</div>
        </div>
      </div>

      <div className="rf-q-card">
        <div className="rf-q-eyebrow-row">
          <span className="rf-q-eyebrow">{q.type === 'mc' ? 'Multiple choice' : 'Written answer'}</span>
          {q.type === 'mc' && aiOptions[idx] && <span className="badge badge-grey" style={{ fontSize: '0.64rem' }}>AI-generated options</span>}
          {q.checked === 'timeout' && <span className="badge badge-red" style={{ fontSize: '0.64rem' }}>Time's up</span>}
        </div>
        <div className="rf-q-text" style={{ marginBottom: 16 }}><RichText text={q.card.q} /></div>
        {q.type === 'mc' && (
          <div className="rf-mc-list">
            {(aiOptions[idx] || q.opts).map((opt, i) => {
              const isC = opt.a === q.card.a, isSel = q.selected?.a === opt.a, ch = q.checked !== null
              return (
                <button key={i} onClick={() => selectMC(opt)} disabled={ch} aria-keyshortcuts={String(i + 1)}
                  className={`rf-mc-opt${ch ? ' is-checked' : ''}${ch && isC ? ' is-correct' : ''}${ch && isSel && !isC ? ' is-wrong' : ''}${!ch && isSel ? ' is-selected' : ''}`}>
                  <span className="rf-mc-opt-letter">{['A','B','C','D'][i]}</span>
                  <span style={{ flex: 1 }}>{formatMathSymbols(opt.a)}</span>
                  {ch && isC && <CheckCircle2 size={16} style={{ flexShrink: 0 }} />}
                  {ch && isSel && !isC && <X size={16} style={{ flexShrink: 0 }} />}
                </button>
              )
            })}
          </div>
        )}
        {q.type === 'write' && (
          <div>
            <AutoFormatTextarea className="textarea"
              style={{ minHeight: 70, fontSize: '0.9rem', borderColor: q.checked === 'correct' ? 'var(--success)' : q.checked === 'wrong' ? 'var(--danger)' : undefined }}
              value={q.answer}
              onValueChange={v => { const u = [...qs]; u[idx] = { ...u[idx], answer: v }; setQs(u) }}
              ref={answerRef}
              onKeyDown={e => { if (e.ctrlKey && e.key === 'Enter' && q.answer.trim()) submitWrite() }}
              placeholder="Type your answer… (Ctrl+Enter to check)" disabled={q.checked !== null} />
            {q.checked === null && (
              <MathSymbolToolbar fieldRef={answerRef} value={q.answer}
                onChange={v => { const u = [...qs]; u[idx] = { ...u[idx], answer: v }; setQs(u) }} />
            )}
            {q.checked && q.checked !== 'idk' && q.checked !== 'timeout' && (
              <div style={{ marginTop: 8 }}>
                <AIWriteMarker question={q.card.q} correctAnswer={q.card.a} studentAnswer={q.answer} uid={uid}
                  onResult={(correct) => handleWriteAI(correct)} autoMark />
              </div>
            )}
            {q.checked === 'idk' && (
              <div style={{ marginTop: 8, padding: '10px 14px', borderRadius: 'var(--radius-lg)',
                background: 'var(--warning-pale)', border: '1px solid var(--warning-border)' }}>
                <div style={{ fontWeight: 700, color: 'var(--warning)', marginBottom: 4, fontSize: '0.82rem' }}>Answer</div>
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}><RichText text={q.card.a} /></div>
              </div>
            )}
            {q.checked === 'timeout' && (
              <div style={{ marginTop: 8, padding: '10px 14px', borderRadius: 'var(--radius-lg)',
                background: 'var(--danger-pale)', border: '1px solid var(--danger-border)' }}>
                <div style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: 4, fontSize: '0.82rem' }}>Time's up — the answer was:</div>
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}><RichText text={q.card.a} /></div>
              </div>
            )}
            {q.checked === 'unmarked' && (
              <div style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                This answer could not be marked just now. Press Mark answer to try again, or carry on: it will not count as correct.
              </div>
            )}
          </div>
        )}
      </div>
      {q.checked === null && q.type === 'write' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitWrite} disabled={!q.answer.trim()}>
            Submit answer
          </button>
          <button className="btn btn-secondary" onClick={() => {
            const u = [...qs]
            u[idx] = { ...u[idx], checked: 'idk', answer: u[idx].answer || '(skipped)' }; onAttempt?.(u[idx].card, 1)
            setQs(u)
          }}>
            I don't know
          </button>
        </div>
      )}
      {q.checked !== null && q.checked !== 'pending' && (
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={next}>
          {idx >= qs.length - 1 ? 'Finish test' : 'Next'}
        </button>
      )}
      {idx < qs.length - 1 && q.checked !== 'pending' && earlyQuizResult(qs).total > 0 && (
        confirmEnd ? (
          <div className="card" style={{ padding: 14, marginTop: 12 }}>
            <div style={{ fontWeight: 700 }}>Finish the quiz now?</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '2px 0 10px' }}>
              You have answered {earlyQuizResult(qs).total} of {qs.length}. Your score and progress count those only; the rest will not be marked wrong.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={finishEarly}>Finish now</button>
              <button className="btn btn-secondary" onClick={() => setConfirmEnd(false)}>Keep going</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => setConfirmEnd(true)}>Finish quiz now</button>
        )
      )}
    </div>
  )
}

function StudySession({ cards: initCards, title, subject, onClose, onSave, uid, setId }) {
  const [cards,setCards]       = useState(()=>[...initCards])
  const [mode,setMode]         = useState('select')
  const [results,setResults]   = useState(null)
  const [idx,setIdx]           = useState(0)
  const [scores,setScores]     = useState([])
  const [copied,setCopied]     = useState(false)
  const [masteryFilter,setMasteryFilter] = useState('all')  // 'all' | 'unmastered' | 'mastered'
  // cardMastery: { [cardQ]: 1|2|3 } — persisted to Firestore via set metadata
  const [cardMastery,setCardMastery] = useState({})
  // cardSchedule: { [cardQ]: { box: 1-5, dueDate: 'YYYY-MM-DD' } } — Leitner spaced-repetition data, same document
  const [cardSchedule,setCardSchedule] = useState({})

  // Load the saved mastery and schedule for this set: from the student's own set document or, for an official, premade
  // or community set that is not theirs, from their stored progress on it.
  useEffect(() => {
    if (!uid || !setId) return undefined
    let live = true
    loadSetProgress(uid, setId).then(p => {
      if (!live) return
      if (Object.keys(p.cardMastery).length) setCardMastery(p.cardMastery)
      if (Object.keys(p.cardSchedule).length) setCardSchedule(p.cardSchedule)
    }).catch(() => {})
    return () => { live = false }
  }, [uid, setId])

  // Save mastery + schedule after flash mode completes. Merges into the existing maps
  // (rather than rebuilding from scratch) and iterates filteredCards (what was actually
  // shown/scored) rather than the full cards array, so studying a filtered subset no
  // longer wipes out saved progress on the cards that weren't in that subset.
  // ── Save progress ─────────────────────────────────────────────────────────────────────────────
  // Every mode reports each answer through recordAttempt (1 = missed, 2 = partly, 3 = got it). Those
  // results are the student's progress: "Save progress" writes them into the set's mastery and
  // spaced-repetition schedule. A set that is not saved yet is saved first (Save set), and its progress
  // is stored the moment it has an id. Leaving with anything unsaved asks first.
  const outcomesRef = useRef({})
  const [dirty, setDirty] = useState(false)
  const [savingProgress, setSavingProgress] = useState(false)
  const [exitPrompt, setExitPrompt] = useState(false)
  const unsavedSet = !setId && !!onSave
  useUnloadWarning(dirty || unsavedSet)

  function recordAttempt(card, outcome) {
    if (!card?.q) return
    outcomesRef.current[card.q] = outcome
    setDirty(true)
    playOutcome(outcome)
  }

  async function saveProgressNow() {
    if (!uid) return false
    if (!setId) { onSave?.(); return false }       // the save-set dialog opens; progress is stored right after it saves
    const pending = { ...outcomesRef.current }
    if (!Object.keys(pending).length) { setDirty(false); return true }
    setSavingProgress(true)
    try {
      const merged = await persistSetOutcomes(uid, setId, pending)
      for (const q of Object.keys(pending)) if (outcomesRef.current[q] === pending[q]) delete outcomesRef.current[q]
      setCardMastery(merged.mastery)
      setCardSchedule(merged.schedule)
      setDirty(Object.keys(outcomesRef.current).length > 0)
      toast.success('Progress saved')
      return true
    } catch (e) {
      reportProgressSaveFailure(e)
      return false
    } finally {
      setSavingProgress(false)
    }
  }

  // A set that has just been saved: store the progress made before it had an id.
  useEffect(() => { if (setId && Object.keys(outcomesRef.current).length) saveProgressNow() }, [setId])

  function requestExit() {
    if (dirty || unsavedSet) setExitPrompt(true)
    else onClose()
  }
  async function saveAndExit() {
    if (unsavedSet) { setExitPrompt(false); onSave?.(); return }   // save the set first; leaving is then up to the student
    if (await saveProgressNow()) { setExitPrompt(false); onClose() }
  }
  const exitPromptEl = (
    <ExitPrompt open={exitPrompt} kind={unsavedSet ? 'set' : 'progress'} saving={savingProgress}
      onSave={saveAndExit} onLeave={() => { setExitPrompt(false); onClose() }} onStay={() => setExitPrompt(false)} />
  )

  // Derive filtered cards based on mastery filter
  const filteredCards = masteryFilter === 'all' ? cards
    : masteryFilter === 'unmastered' ? cards.filter(c => (cardMastery[c.q] || 0) < 3)
    : cards.filter(c => (cardMastery[c.q] || 0) >= 3)

  // Persist progress to localStorage (keyed by setId or title)
  const progressKey = setId ? 'rf_progress_' + setId : null

  function saveProgress(m, i, s) {
    if (!progressKey) return
    try { localStorage.setItem(progressKey, JSON.stringify({ mode: m, idx: i, scores: s, ts: Date.now() })) }
    catch(e) {}
  }

  function clearProgress() {
    if (progressKey) try { localStorage.removeItem(progressKey) } catch(e) {}
  }

  // Load saved progress on mount
  useEffect(() => {
    if (!progressKey) return
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || 'null')
      if (!saved) return
      // Only restore if less than 24 hours old
      if (Date.now() - saved.ts > 86400000) { clearProgress(); return }
      if (saved.mode && saved.mode !== 'select' && saved.mode !== 'results') {
        setMode(saved.mode)
        setIdx(saved.idx || 0)
        setScores(saved.scores || [])
        toast.success('Progress restored — continuing where you left off')
      }
    } catch(e) {}
  }, [])

  function handleFlashRate(val) {
    recordAttempt(filteredCards[idx], val)
    const s=[...scores]; s[idx]=val; setScores(s)
    if(idx<filteredCards.length-1) {
      setIdx(i=>i+1)
      saveProgress('flash', idx+1, s)
    } else {
      const newResults = {got:s.filter(v=>v===3).length,total:filteredCards.length,mode:'flash',scores:s}
      setResults(newResults)
      setMode('results')
      if (setId) saveProgressNow()
      clearProgress()
    }
  }
  function handleSubDone(correct,total,missed) { setResults({got:correct,total,mode,missed:missed||[]}); setMode('results') }
  function restart(m) { setIdx(0); setScores([]); setResults(null); setMode(m||'select'); clearProgress() }
  function shuffle() { setCards(c=>[...c].sort(()=>Math.random()-.5)); setIdx(0); setScores([]) }
  function quizletCopy() { navigator.clipboard.writeText(cards.map(c=>c.q+'\t'+c.a).join('\n')); setCopied(true); toast.success('Copied!'); setTimeout(()=>setCopied(false),3000) }
  function downloadCSV() {
    const csv='Question,Answer\n'+cards.map(c=>'"'+c.q.replace(/"/g,'""')+'","'+c.a.replace(/"/g,'""')+'"').join('\n')
    const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob([csv],{type:'text/csv'})),download:(subject||'flashcards')+'.csv'}); a.click()
  }

  const MODES=[
    {id:'flash', label:'Flash',  Icon:Layers,     desc:'Flip cards, rate yourself'},
    {id:'learn', label:'Learn',  Icon:Brain,      desc:'Active recall until mastered'},
    {id:'write', label:'Write',  Icon:PenLine,    desc:'Type the definition'},
    {id:'spell', label:'Spell',  Icon:SpellCheck, desc:'Spell out the answer'},
    {id:'match', label:'Match',  Icon:Grid3x3,    desc:'Match terms to definitions'},
    {id:'test',  label:'Test',   Icon:ListChecks, desc:'Mixed quiz with score'},
  ]

  const TopBar = () => (
    <div className="rf-session-topbar">
      <button className="btn btn-ghost btn-sm" onClick={mode==='select'?requestExit:()=>setMode('select')}>
        <ChevronLeft size={15}/> {mode==='select'?'Back':'Modes'}
      </button>
      <span className="rf-session-title">{title}</span>
      <div className="rf-session-topbar-actions">
        <SoundToggle />
        <SaveProgressButton saved={!!setId && !dirty} saving={savingProgress} onClick={saveProgressNow} />
        {mode==='flash'&&<button className="btn btn-ghost btn-sm" onClick={shuffle}><Shuffle size={14}/></button>}
        <button className="btn btn-ghost btn-sm" onClick={quizletCopy}>{copied?<Check size={14}/>:<Copy size={14}/>}</button>
        <button className="btn btn-ghost btn-sm" onClick={downloadCSV}><Download size={14}/></button>
      </div>
    </div>
  )

  if (mode==='select') return (
    <div className="rf-session-shell">
      <TopBar />{exitPromptEl}
      <div className="rf-mode-hero">
        <div className="rf-illustration-mount"><SubjectIllustration subject={subject} size={58} /></div>
        <div className="rf-mode-hero-text">
          <h3 style={{ overflowWrap: 'anywhere' }}>{title}</h3>
          <div className="rf-mode-hero-meta">
            <span className="badge badge-accent">{filteredCards.length}{masteryFilter!=='all'?' / '+cards.length:''} cards</span>
            {subject&&<span className="badge badge-grey">{subject}</span>}
          </div>
        </div>
        {setId && (
          <select className="select" style={{ width:'auto', fontSize:'0.8rem', flexShrink:0 }} value={masteryFilter} onChange={e=>{ setMasteryFilter(e.target.value); setIdx(0); setScores([]) }}>
            <option value="all">All cards ({cards.length})</option>
            <option value="unmastered">Unmastered ({cards.filter(c=>(cardMastery[c.q]||0)<3).length})</option>
            <option value="mastered">Mastered ({cards.filter(c=>(cardMastery[c.q]||0)>=3).length})</option>
          </select>
        )}
      </div>
      <div className="rf-mode-grid">
        {MODES.map(m=>(
          <button key={m.id} className="rf-mode-card" onClick={()=>setMode(m.id)}>
            <div className="rf-mode-icon"><m.Icon size={19}/></div>
            <div>
              <div className="rf-mode-card-label">{m.label}</div>
              <div className="rf-mode-card-desc">{m.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )

  if (mode==='results'&&results) {
    const pct=Math.round(results.got/results.total*100)
    const tier = pct>=90?{Icon:Trophy,bg:'var(--success-pale)',c:'var(--success)'}
      : pct>=70?{Icon:PartyPopper,bg:'var(--success-pale)',c:'var(--success)'}
      : pct>=50?{Icon:Sprout,bg:'var(--warning-pale)',c:'var(--warning)'}
      : {Icon:BookOpen,bg:'var(--accent-pale)',c:'var(--accent)'}
    return (
      <div style={{ maxWidth:520, margin:'0 auto' }}>
        <TopBar />{exitPromptEl}
        <div className="card" style={{ textAlign:'center', padding:'28px 24px' }}>
          <div className="rf-results-badge" style={{ background:tier.bg, color:tier.c }}><tier.Icon size={30}/></div>
          <h3 style={{ marginBottom:4 }}>Session complete!</h3>
          <div className="rf-results-score">
            {results.got}/{results.total} <span style={{ fontSize:'1rem', fontWeight:600, color:'var(--text-muted)' }}>{pct}%</span>
          </div>
          {results.scores&&(
            <div className="rf-results-stats">
              {[{label:'Got it',count:results.scores.filter(v=>v===3).length,c:'var(--success)'},
                {label:'Partial',count:results.scores.filter(v=>v===2).length,c:'var(--warning)'},
                {label:'Missed',count:results.scores.filter(v=>v===1).length,c:'var(--danger)'}].map(s=>(
                <div key={s.label} className="rf-results-stat">
                  <div className="rf-results-stat-num" style={{ color:s.c }}>{s.count}</div>
                  <div className="rf-results-stat-label">{s.label}</div>
                </div>
              ))}
            </div>
          )}
          <div style={{ display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap' }}>
            <button className="btn btn-primary" onClick={()=>restart(results.mode)}><RotateCcw size={14}/> Try again</button>
            <button className="btn btn-secondary" onClick={()=>restart('select')}>Change mode</button>
            {onSave&&<button className="btn btn-secondary" onClick={onSave}><Save size={14}/> Save set</button>}
            <button className="btn btn-ghost" onClick={requestExit}><X size={14}/> Exit</button>
          </div>
        </div>
        {results.missed && results.missed.length > 0 && (
          <div style={{ marginTop:14 }}>
            <h4 style={{ marginBottom:10, fontSize:'0.9rem' }}>Cards to reinforce ({results.missed.length})</h4>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {results.missed.map((c,i)=>(
                <div key={i} className="rf-reinforce-card">
                  <div style={{ fontWeight:600, fontSize:'0.84rem', marginBottom:3 }}><RichText text={c.q} /></div>
                  <div style={{ fontSize:'0.78rem', color:'var(--text-secondary)' }}><RichText text={c.a} /></div>
                  <MemoryAidButton front={c.q} back={c.a} subject={subject} uid={uid} compact />
                </div>
              ))}
            </div>
          </div>
        )}
        {results.mode==='flash'&&results.scores&&(
          <div style={{ marginTop:14 }}>
            <h4 style={{ marginBottom:10, fontSize:'0.9rem' }}>All cards</h4>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {cards.map((c,i)=>(
                <div key={i} style={{ padding:'10px 14px', borderRadius:10, background:'var(--bg-card)',
                  border:`1px solid ${results.scores[i]===3?'var(--success-border)':results.scores[i]===1?'var(--danger-border)':'var(--border)'}` }}>
                  <div style={{ fontWeight:600, fontSize:'0.84rem', marginBottom:3 }}><RichText text={c.q} /></div>
                  <div style={{ fontSize:'0.78rem', color:'var(--text-secondary)' }}><RichText text={c.a} /></div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Previous and Next, shared by the buttons and the arrow keys. Next on the last card is Finish.
  const goPrev = () => setIdx(i => Math.max(0, i - 1))
  const goNext = () => {
    if (idx < filteredCards.length - 1) setIdx(i => i + 1)
    else { const s = scores; setResults({ got: s.filter(v => v === 3).length, total: filteredCards.length, mode: 'flash', scores: s }); setMode('results'); if (setId) saveProgressNow() }
  }

  if (mode==='flash') return (
    <div className="rf-session-shell">
      <TopBar />{exitPromptEl}
      <div style={{ marginBottom:12 }}>
        <div className="rf-progress-row">
          <span>{idx+1}/{filteredCards.length}</span><span>{Math.round(idx/filteredCards.length*100)}%</span>
        </div>
        <div className="rf-progress-track">
          <div className="rf-progress-fill" style={{ width:((idx+1)/filteredCards.length*100)+'%' }} />
        </div>
      </div>
      <FlipCard card={filteredCards[idx]} index={idx} total={filteredCards.length} showRate onRate={handleFlashRate}
        uid={uid} subject={subject} struggling={(cardMastery[filteredCards[idx]?.q] || 0) === 1}
        onPrev={idx > 0 ? goPrev : undefined} onNext={idx < filteredCards.length - 1 ? goNext : undefined} />
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:10 }}>
        <button className="btn btn-ghost btn-sm" onClick={goPrev} disabled={idx===0}><ChevronLeft size={15}/> Prev</button>
        <button className="btn btn-ghost btn-sm" onClick={goNext}>
          {idx<filteredCards.length-1?<>Next <ChevronRight size={15}/></>:'Finish'}
        </button>
      </div>
    </div>
  )

  if (mode==='learn') return <div className="rf-session-shell"><TopBar />{exitPromptEl}<LearnMode cards={cards} onDone={handleSubDone} onAttempt={recordAttempt} /></div>
  if (mode==='write') return <div className="rf-session-shell"><TopBar />{exitPromptEl}<WriteMode cards={cards} onDone={handleSubDone} uid={uid} onAttempt={recordAttempt} /></div>
  if (mode==='spell') return <div className="rf-session-shell"><TopBar />{exitPromptEl}<SpellMode cards={cards} onDone={handleSubDone} onAttempt={recordAttempt} /></div>
  if (mode==='match') return <div className="rf-session-shell"><TopBar />{exitPromptEl}<MatchMode cards={cards} onDone={handleSubDone} onAttempt={recordAttempt} /></div>
  if (mode==='test')  return <div className="rf-session-shell"><TopBar />{exitPromptEl}<TestMode  cards={cards} onDone={handleSubDone} uid={uid} setId={setId} onAttempt={recordAttempt} /></div>
  return null
}

/* ── Save set modal ────────────────────────────────────────────────────────── */
function SaveSetModal({ cards, subject, topic, onSave, onClose, aiGenerated }) {
  const [title, setTitle] = useState((subject || '') + (topic ? ' — ' + topic : '') + ' Flashcards')
  const [isPublic, setIsPublic] = useState(false)
  const [saving, setSaving] = useState(false)
  async function handleSave() {
    if (!title.trim()) return
    setSaving(true)
    await onSave({ title, isPublic })
    setSaving(false)
  }
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title"><Save size={16} /> Save flashcard set</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="label">Set title</label><input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Biology — Cell Biology" /></div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{cards.length} cards · {subject}</div>
          {aiGenerated ? (
            <div style={{ padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              <strong style={{ color: 'var(--text-primary)' }}>AI-generated draft.</strong> This set is saved to your own sets only and cannot be shared. Check it against your notes before you rely on it.
            </div>
          ) : (
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 'var(--r-lg)', border: '2px solid var(--border)' }}>
              <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} style={{ width: 16, height: 16, accentColor: 'var(--accent)' }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>Make public</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Other RevisionFlow students can discover and use your set</div>
              </div>
            </label>
          )}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving || !title.trim()}>{saving ? 'Saving…' : 'Save set'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Custom set editor ─────────────────────────────────────────────────────── */
function CustomSetEditor({ subjects, onSave, onClose }) {
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState(subjects[0] || '')
  const [topic, setTopic] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [cards, setCards] = useState([{ q: '', a: '' }])
  const [saving, setSaving] = useState(false)
  const fieldRefs = useRef({})

  function addCard() { setCards(cs => [...cs, { q: '', a: '' }]) }
  function removeCard(i) { setCards(cs => cs.filter((_, j) => j !== i)) }
  function updateCard(i, field, val) { setCards(cs => cs.map((c, j) => j === i ? { ...c, [field]: val } : c)) }

  async function handleSave() {
    const valid = cards.filter(c => c.q.trim() && c.a.trim())
    if (!title || valid.length === 0) { toast.error('Add a title and at least one card'); return }
    setSaving(true)
    await onSave({ title, subject, topic, cards: valid, isPublic })
    setSaving(false)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title"><Edit3 size={16} /> Create flashcard set</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div><label className="label">Set title</label><input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Organic Chemistry Key Terms" /></div>
            <div><label className="label">Subject</label>
              <select className="select" value={subject} onChange={e => setSubject(e.target.value)}>
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                <option value="Other">Other</option>
              </select>
            </div>
            <div><label className="label">Topic <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(optional)</span></label><input className="input" value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Alkanes" /></div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} style={{ width: 15, height: 15, accentColor: 'var(--accent)' }} />
            <span style={{ fontSize: '0.83rem' }}>Make public — other students can use this set</span>
          </label>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{cards.length} card{cards.length !== 1 ? 's' : ''}</span>
              <button className="btn btn-secondary btn-sm" onClick={addCard}><Plus size={13} /> Add card</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
              {cards.map((card, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'start', padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 'var(--r-lg)', border: '2px solid var(--border)' }}>
                  <div>
                    <label className="label" style={{ fontSize: '0.68rem' }}>Term / Question</label>
                    <AutoFormatTextarea ref={el => { fieldRefs.current[i + '-q'] = el }} className="textarea" style={{ minHeight: 60, fontSize: '0.82rem' }} value={card.q} onValueChange={v => updateCard(i, 'q', v)} placeholder="Question…" />
                    <MathSymbolToolbar fieldRef={{ current: fieldRefs.current[i + '-q'] }} value={card.q} onChange={val => updateCard(i, 'q', val)} />
                  </div>
                  <div>
                    <label className="label" style={{ fontSize: '0.68rem' }}>Definition / Answer</label>
                    <AutoFormatTextarea ref={el => { fieldRefs.current[i + '-a'] = el }} className="textarea" style={{ minHeight: 60, fontSize: '0.82rem' }} value={card.a} onValueChange={v => updateCard(i, 'a', v)} placeholder="Answer…" />
                    <MathSymbolToolbar fieldRef={{ current: fieldRefs.current[i + '-a'] }} value={card.a} onChange={val => updateCard(i, 'a', val)} />
                  </div>
                  <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)', marginTop: 20 }} onClick={() => removeCard(i)} disabled={cards.length === 1}><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save ' + cards.filter(c => c.q && c.a).length + ' cards'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Edit existing set modal ───────────────────────────────────────────────── */
function EditSetModal({ set, subjects, onSave, onClose }) {
  const [title,    setTitle]    = useState(set.title || '')
  const [subject,  setSubject]  = useState(set.subject || subjects[0] || '')
  const [topic,    setTopic]    = useState(set.topic || '')
  const [isPublic, setIsPublic] = useState(set.isPublic || false)
  const [cards,    setCards]    = useState(set.cards?.length ? set.cards.map(c => ({ q: c.q || '', a: c.a || '' })) : [{ q: '', a: '' }])
  const [saving,   setSaving]   = useState(false)
  const fieldRefs = useRef({})

  function addCard() { setCards(cs => [...cs, { q: '', a: '' }]) }
  function removeCard(i) { setCards(cs => cs.filter((_, j) => j !== i)) }
  function updateCard(i, field, val) { setCards(cs => cs.map((c, j) => j === i ? { ...c, [field]: val } : c)) }

  async function handleSave() {
    const valid = cards.filter(c => c.q.trim() && c.a.trim())
    if (!title || valid.length === 0) { toast.error('Add a title and at least one card'); return }
    setSaving(true)
    await onSave({ title, subject, topic, cards: valid, isPublic })
    setSaving(false)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title"><Edit3 size={16} /> Edit set</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div><label className="label">Set title</label><input className="input" value={title} onChange={e => setTitle(e.target.value)} /></div>
            <div><label className="label">Subject</label>
              <select className="select" value={subject} onChange={e => setSubject(e.target.value)}>
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                <option value="Other">Other</option>
              </select>
            </div>
            <div><label className="label">Topic <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(optional)</span></label><input className="input" value={topic} onChange={e => setTopic(e.target.value)} /></div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={isPublic} disabled={!!set.aiGenerated && !set.isPublic} onChange={e => setIsPublic(e.target.checked)} style={{ width: 15, height: 15, accentColor: 'var(--accent)' }} />
            <span style={{ fontSize: '0.83rem' }}>{set.aiGenerated && !set.isPublic ? 'AI-generated sets stay private' : 'Make public — other students can use this set'}</span>
          </label>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{cards.length} card{cards.length !== 1 ? 's' : ''}</span>
              <button className="btn btn-secondary btn-sm" onClick={addCard}><Plus size={13} /> Add card</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
              {cards.map((card, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'start', padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 'var(--r-lg)', border: '2px solid var(--border)' }}>
                  <div>
                    <label className="label" style={{ fontSize: '0.68rem' }}>Term / Question</label>
                    <AutoFormatTextarea ref={el => { fieldRefs.current[i + '-q'] = el }} className="textarea" style={{ minHeight: 60, fontSize: '0.82rem' }} value={card.q} onValueChange={v => updateCard(i, 'q', v)} />
                    <MathSymbolToolbar fieldRef={{ current: fieldRefs.current[i + '-q'] }} value={card.q} onChange={val => updateCard(i, 'q', val)} />
                  </div>
                  <div>
                    <label className="label" style={{ fontSize: '0.68rem' }}>Definition / Answer</label>
                    <AutoFormatTextarea ref={el => { fieldRefs.current[i + '-a'] = el }} className="textarea" style={{ minHeight: 60, fontSize: '0.82rem' }} value={card.a} onValueChange={v => updateCard(i, 'a', v)} />
                    <MathSymbolToolbar fieldRef={{ current: fieldRefs.current[i + '-a'] }} value={card.a} onChange={val => updateCard(i, 'a', val)} />
                  </div>
                  <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)', marginTop: 20 }} onClick={() => removeCard(i)} disabled={cards.length === 1}><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Paste import modal (Quizlet-style) ─────────────────────────────────────── */
function PasteImportModal({ subjects, onImport, onClose }) {
  const [mode,       setMode]       = useState('paste')   // 'paste' | 'ai'
  const [pasteText,  setPasteText]  = useState('')
  const [aiNotes,    setAiNotes]    = useState('')
  const [separator,  setSeparator]  = useState('tab')     // 'tab' | 'dash' | 'colon'
  const [preview,    setPreview]    = useState([])
  const [title,      setTitle]      = useState('')
  const [subject,    setSubject]    = useState(subjects[0] || '')
  const [aiLoading,  setAiLoading]  = useState(false)

  const SEP = { tab: '	', dash: ' - ', colon: ': ' }

  function parsePaste(text, sep) {
    return text.split(/\r?\n/)
      .map(line => {
        const idx = sep === '	' ? line.indexOf('	') : line.indexOf(sep)
        if (idx === -1) return null
        return { q: line.slice(0, idx).trim(), a: line.slice(idx + sep.length).trim() }
      })
      .filter(c => c && c.q && c.a)
  }

  function handlePasteChange(text) {
    setPasteText(text)
    setPreview(parsePaste(text, SEP[separator]))
  }

  function handleSepChange(sep) {
    setSeparator(sep)
    setPreview(parsePaste(pasteText, SEP[sep]))
  }

  async function handleAIConvert() {
    if (!aiNotes.trim()) return
    setAiLoading(true)
    try {
      const { callAI } = await import('../utils/ai')
      const prompt = 'Convert these notes into flashcard pairs. Return ONLY in this exact format, one card per line:\nQ: [question]\nA: [answer]\n\nNotes:\n' + aiNotes.slice(0, 8000)
      const res = await callAI(prompt, null, 4096, null)
      if (res.error) { toast.error(res.error); return }
      // Parse Q:/A: format
      const parsed = []
      let current = null
      for (const line of (res.text || '').split('\n')) {
        const q = line.match(/^Q:\s*(.+)/)
        const a = line.match(/^A:\s*(.+)/)
        if (q) { if (current?.q && current?.a) parsed.push(current); current = { q: q[1].trim(), a: '' } }
        else if (a && current) current.a = a[1].trim()
      }
      if (current?.q && current?.a) parsed.push(current)
      setPreview(parsed)
      if (!parsed.length) toast.error('Could not extract cards — try the paste tab with structured text')
    } catch (e) { toast.error('Failed: ' + e.message) }
    finally { setAiLoading(false) }
  }

  function handleImport() {
    if (!preview.length) { toast.error('No cards to import'); return }
    if (!title.trim()) { toast.error('Add a set title'); return }
    onImport({ title, subject, cards: preview })
    toast.success(preview.length + ' cards imported!')
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680, maxHeight: '92vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title"><ClipboardList size={17} style={{ verticalAlign: -3, marginRight: 6 }}/>Import flashcards</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button className={'btn btn-sm ' + (mode === 'paste' ? 'btn-primary' : 'btn-secondary')} onClick={() => setMode('paste')}><ClipboardList size={13}/> Paste text</button>
          <button className={'btn btn-sm ' + (mode === 'ai' ? 'btn-primary' : 'btn-secondary')} onClick={() => setMode('ai')}><Zap size={13}/> From notes</button>
        </div>

        {mode === 'paste' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Term/definition separator</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {[['tab','Tab (Quizlet default)'],['dash',' - (dash)'],['colon',': (colon)']].map(([v,l]) => (
                  <button key={v} className={'btn btn-sm ' + (separator === v ? 'btn-primary' : 'btn-secondary')} onClick={() => handleSepChange(v)}>{l}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Paste your terms and definitions</label>
              <textarea className="textarea" style={{ minHeight: 160, fontFamily: 'monospace', fontSize: '0.82rem' }}
                placeholder={"photosynthesis\tthe process by which plants convert light into energy\nmitosis\tcell division producing two identical daughter cells"}
                value={pasteText} onChange={e => handlePasteChange(e.target.value)} />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Copy directly from Quizlet (Ctrl+A, Ctrl+C on a set) or paste tab-separated text. One card per line.
              </div>
            </div>
          </div>
        )}

        {mode === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Paste your notes</label>
              <textarea className="textarea" style={{ minHeight: 180, fontSize: '0.82rem' }}
                placeholder="Paste your revision notes, textbook content, or any text and AI will extract key terms and definitions…"
                value={aiNotes} onChange={e => setAiNotes(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={handleAIConvert} disabled={aiLoading || !aiNotes.trim()}>
              {aiLoading ? 'Converting…' : <><Zap size={14}/> Convert to flashcards</>}
            </button>
          </div>
        )}

        {preview.length > 0 && (
          <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ fontWeight: 600, marginBottom: 8, fontSize: '0.9rem' }}>{preview.length} cards detected</div>
            <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
              {preview.slice(0, 10).map((c, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '7px 10px', background: 'var(--bg-card)', borderRadius: 'var(--r-md)', border: '2px solid var(--border)', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{formatMathSymbols(c.q)}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{formatMathSymbols(c.a)}</span>
                </div>
              ))}
              {preview.length > 10 && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>+{preview.length - 10} more cards</div>}
            </div>
            <div className="grid-2" style={{ gap: 10, marginBottom: 12 }}>
              <div><label className="label">Set title</label><input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Biology Key Terms" /></div>
              <div><label className="label">Subject</label>
                <select className="select" value={subject} onChange={e => setSubject(e.target.value)}>
                  {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={!title.trim()}>Import {preview.length} cards</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Quiz tab ───────────────────────────────────────────────────────────────── */
function QuizTab({ mySets, uid, profile, onSetsChanged }) {
  const { isPro, isBeta } = useIsPro()
  const [selectedSet, setSelectedSet] = useState(null)
  const [quizMode,    setQuizMode]    = useState('mc')    // 'mc' | 'write' | 'mixed'
  const [questionCount, setQCount]    = useState(10)
  const [started,     setStarted]     = useState(false)
  const [draft, setDraft] = useState(null)          // the unfinished quiz saved for the selected set, if any (utils/quizDraft.js)
  const [resuming, setResuming] = useState(null)    // the saved quiz being continued right now
  const [practise, setPractise] = useState(null)    // the missed cards being practised right now (a second round), or null
  const [savedDrafts, setSavedDrafts] = useState([])  // every saved unfinished quiz, newest first (getQuizDrafts)
  const snapshotRef = useRef(null)                  // TestMode puts a function here that reads the quiz as it stands
  const [results,     setResults]     = useState(null)
  const [timedChallenge, setTimedChallenge] = useState(false)
  const [timePerQ,    setTimePerQ]    = useState(20)
  // Pro and beta have the timed challenge. A free account has 3 in all, counted when a quiz is started with the clock on.
  const isFree = !(isPro || isBeta)
  const timedUses = useFreeUses('timedChallenge', { enabled: isFree })
  const [timedPermit, setTimedPermit]   = useState(false)    // this quiz's clock has been counted (free accounts)
  const [timedRefusal, setTimedRefusal] = useState('')
  const [starting, setStarting]         = useState(false)
  const timedAvailable = isFree && timedUses.known && !timedUses.exhausted

  async function startQuiz() {
    if (starting) return
    setTimedRefusal(''); setTimedPermit(false); setResuming(null); setPractise(null)
    if (isFree && timedChallenge && quizMode !== 'write') {
      setStarting(true)
      try {
        const res = await consumeFeatureUse('timedChallenge')
        if (!res.ok) {
          if (isUpgradeCode(res.code)) { setTimedChallenge(false); setTimedRefusal(res.message) }
          else toast.error(res.message || 'Could not check your plan just now. Please try again.')
          return                                           // not started: a check that failed never hands the clock out
        }
        timedUses.update(res)
        setTimedPermit(true)
      } finally { setStarting(false) }
    }
    setStarted(true)
  }

  const [setSource,   setSetSource]   = useState('mine')  // 'mine' | 'public'
  const [publicSets,  setPublicSets]  = useState([])
  const [publicLoading, setPublicLoading] = useState(false)
  const [publicSubject, setPublicSubject] = useState('')
  const [publicBoard,   setPublicBoard]   = useState('')
  const [publicLevel,   setPublicLevel]   = useState('')
  const [publicSource,  setPublicSource]  = useState('all')   // all | official | community
  const [publicLimit,   setPublicLimit]   = useState(30)

  // "My sets" filters — subject/board/level, same pattern as Topic Notes' selector
  const [mySubjectFilter, setMySubjectFilter] = useState('')
  const [myBoardFilter,   setMyBoardFilter]   = useState('')
  const [myLevelFilter,   setMyLevelFilter]   = useState('')

  const [showHistory, setShowHistory] = useState(false)
  const [history,     setHistory]     = useState(null) // null = not loaded yet

  const subjects = profile?.subjects?.map(s => s.name) || []

  const filteredMine = mySets.filter(set => {
    if (mySubjectFilter && set.subject !== mySubjectFilter) return false
    const { board, level } = deriveSetBoardLevel(set, profile)
    if (myBoardFilter && canonicalBoard(board) !== canonicalBoard(myBoardFilter)) return false
    if (myLevelFilter && level !== myLevelFilter) return false
    return true
  })
  // Subject is already filtered server-side (getPublicFlashcardSets query below) — board/level
  // filtered client-side here rather than adding where() clauses, to avoid needing a new
  // Firestore composite index for this collection.
  //
  // deriveSetBoardLevel(set, null) — NOT the viewer's own profile. Passing profile here was the
  // bug: for any legacy set with no stamped board/level, it fell back to whatever qualification
  // THE VIEWER happened to have for that subject, so every set always "matched" the viewer's own
  // level and nothing else — an AS-Level Maths student could never see A-Level or GCSE Maths sets
  // because deriving always handed back "AS-Level" regardless of the set's real origin. With no
  // profile to derive from, an unstamped set's level comes back null and is treated as "any
  // level" below rather than being mislabeled.
  const filteredPublic = publicSets.filter(set => {
    const { board, level } = deriveSetBoardLevel(set, null)
    if (publicBoard && canonicalBoard(board || '') !== canonicalBoard(publicBoard)) return false
    if (publicLevel && level !== publicLevel) return false
    // Official = reviewed by an admin. Community = another student's set. Older "official" sets
    // that were never reviewed are neither, so they only show under All (labelled Unverified).
    const src = flashcardSetSource(set, uid)
    if (publicSource === 'official' && src !== 'official') return false
    if (publicSource === 'community' && src !== 'community' && src !== 'student') return false
    return true
  })

  useEffect(() => {
    if (setSource !== 'public') return
    setPublicLoading(true)
    import('../utils/firestore').then(({ getPublicFlashcardSets }) => {
      getPublicFlashcardSets(publicSubject || null, publicLimit, { board: canonicalBoard(publicBoard || ''), level: publicLevel, source: publicSource })
        .then(setPublicSets)
        .catch(() => toast.error('Could not load public sets. Try again.'))
        .finally(() => setPublicLoading(false))
    })
  }, [setSource, publicSubject, publicLimit, publicBoard, publicLevel, publicSource])

  function openHistory() {
    setShowHistory(true)
    if (history !== null || !uid) return
    import('../utils/firestore').then(({ getQuizResults }) => {
      getQuizResults(uid).then(results => {
        const sorted = [...results].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        setHistory(sorted)
      }).catch(() => setHistory([]))
    })
  }

  // Persists the result (subject + percentage) before showing the results screen, so the
  // dashboard's predicted-grade widget has real quiz history to blend from. Best-effort —
  // a failed save shouldn't block the student from seeing their score.
  // ── Save progress (same idea as StudySession) ───────────────────────────────────────────────────
  // Every answer is reported through recordAttempt (1 missed, 2 partly, 3 got it) and "Save progress"
  // writes those results into the set's mastery and schedule. A public set is not the student's to write
  // to, so progress on one is saved to a single private copy in My Sets. Leaving with anything unsaved asks first.
  const outcomesRef = useRef({})
  const copyIdRef = useRef(null)
  const leaveRef = useRef(null)
  const [dirty, setDirty] = useState(false)
  const [savingProgress, setSavingProgress] = useState(false)
  const [exitPrompt, setExitPrompt] = useState(false)
  const isMine = !!selectedSet && mySets.some(s => s.id === selectedSet.id)

  // "Continue your quiz": look for an unfinished quiz whenever a set is chosen (nothing is read until then).
  useEffect(() => {
    setDraft(null)
    if (!uid || !selectedSet?.id) return undefined
    let cancelled = false
    import('../utils/firestore').then(({ getQuizDraft }) => getQuizDraft(uid, selectedSet.id))
      .then(d => { if (!cancelled) setDraft(usableDraft(d, selectedSet.cards)) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [uid, selectedSet?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Every unfinished quiz, read whenever the setup screen is showing (on opening the tab, and again after Save progress, finishing or Back).
  useEffect(() => {
    if (!uid || started) return undefined
    let cancelled = false
    import('../utils/firestore').then(({ getQuizDrafts }) => getQuizDrafts(uid))
      .then(list => { if (!cancelled) setSavedDrafts(newestFirst(list)) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [uid, started])
  // "Start new": forget the saved quiz for this set.
  function discardDraft() {
    setDraft(null)
    if (uid && selectedSet) import('../utils/firestore').then(({ deleteQuizDraft }) => deleteQuizDraft(uid, selectedSet.id)).catch(() => {})
  }
  // Continue a saved quiz straight from the list, without choosing the set first (same effect as the per-set Continue button).
  function continueSaved(set, d) {
    setSelectedSet(set)
    setQuizMode(d.quizMode === 'mixed' ? 'mixed' : 'mc')
    setQCount(d.deck.length)
    setPractise(null)
    setResuming(d)
    setStarted(true)
  }
  // "Start new" on a list entry: forget that saved quiz.
  function discardSaved(setId) {
    setSavedDrafts(list => list.filter(x => x.id !== setId))
    if (selectedSet?.id === setId) setDraft(null)
    if (uid) import('../utils/firestore').then(({ deleteQuizDraft }) => deleteQuizDraft(uid, setId)).catch(() => {})
  }
  useUnloadWarning(started && dirty)

  function recordAttempt(card, outcome) {
    if (!card?.q) return
    outcomesRef.current[card.q] = outcome
    setDirty(true)
    playOutcome(outcome)
  }

  async function saveQuizProgress({ silent = false } = {}) {
    if (!uid || !selectedSet) return false
    const pending = { ...outcomesRef.current }
    if (!Object.keys(pending).length) { setDirty(false); return true }
    setSavingProgress(true)
    try {
      let targetId = selectedSet.id
      if (!isMine) {
        if (!copyIdRef.current) {
          const { saveFlashcardSet } = await import('../utils/firestore')
          const meta = deriveSetBoardLevel(selectedSet, null)
          copyIdRef.current = await saveFlashcardSet(uid, {
            title: selectedSet.title + ' (copy)', subject: selectedSet.subject, topic: selectedSet.topic || '',
            cards: selectedSet.cards || [], isPublic: false,
            ...(meta.board && meta.level ? { board: meta.board, level: meta.level } : {}),
          })
          onSetsChanged?.()
        }
        targetId = copyIdRef.current
      }
      await persistSetOutcomes(uid, targetId, pending)
      for (const q of Object.keys(pending)) if (outcomesRef.current[q] === pending[q]) delete outcomesRef.current[q]
      setDirty(Object.keys(outcomesRef.current).length > 0)
      // "Continue your quiz": keep where a multiple-choice or mixed quiz has got to, beside the progress just saved. This comes AFTER the
      // saved answers are cleared from the pending list on purpose: a failure here must never make a retry apply them a second time (each
      // application moves a card's review schedule on). The progress is saved either way.
      const snap = (quizMode === 'write' || practise) ? null : snapshotRef.current?.()      // a practise round is never kept as a saved quiz
      if (snap && snap.deck.some(d => d.checked)) {
        try {
          const toSave = { quizMode, questionCount: snap.deck.length, ...snap }
          const { saveQuizDraft } = await import('../utils/firestore')
          await saveQuizDraft(uid, selectedSet.id, toSave)
          setDraft(usableDraft(toSave, selectedSet.cards))        // so Back and Continue work without choosing the set again
        } catch (e) {
          if (!silent) toast.error('Your progress is saved, but this quiz could not be kept to continue later.')
        }
      }
      if (!silent) toast.success(isMine ? 'Progress saved' : 'Progress saved to a copy in My Sets')
      return true
    } catch (e) {
      reportProgressSaveFailure(e)
      return false
    } finally {
      setSavingProgress(false)
    }
  }

  // next = what to do once it is fine to leave (go back, change set, try again)
  function leaveWith(next) {
    if (dirty) { leaveRef.current = next; setExitPrompt(true) } else next()
  }
  async function exitSave() {
    if (await saveQuizProgress()) { setExitPrompt(false); const n = leaveRef.current; leaveRef.current = null; n?.() }
  }
  function exitLeave() {
    setExitPrompt(false); outcomesRef.current = {}; setDirty(false)
    const n = leaveRef.current; leaveRef.current = null; n?.()
  }
  const quizExitPromptEl = (
    <ExitPrompt open={exitPrompt} kind="progress" saving={savingProgress}
      onSave={exitSave} onLeave={exitLeave} onStay={() => setExitPrompt(false)} />
  )

  async function handleQuizDone(got, total, missed) {
    setResults({ got, total, missed: missed || [] })
    // A finished quiz leaves no saved quiz behind. This comes first, so the progress save just below can never keep it as a draft.
    snapshotRef.current = null
    setDraft(null); setResuming(null)
    if (uid && selectedSet) import('../utils/firestore').then(({ deleteQuizDraft }) => deleteQuizDraft(uid, selectedSet.id)).catch(() => {})
    if (isMine && Object.keys(outcomesRef.current).length) saveQuizProgress({ silent: true })
    if (uid && selectedSet && total > 0 && !practise) {      // a practise round is not a quiz on the set: history keeps meaning real ones
      try {
        const { saveQuizResult } = await import('../utils/firestore')
        // Qualification is derived the same way PastPapers.jsx derives it for attempts — from
        // the subject's current entry in profile.subjects, not the flashcard set itself (sets
        // don't carry a qualification field). This is what lets future qualification switches
        // (see Settings.jsx) tell current-level quiz history apart from superseded history.
        // Full identity from the student's own current profile.subjects entry — qualification
        // alone (as before) isn't enough to build a reliable subjectKey, since board wasn't
        // captured at all; subjMeta is looked up again here only for backward-compat display
        // fields already in use elsewhere (getSubjectQualification), identity covers the rest.
        const subjMeta = profile?.subjects?.find(s => s.name === selectedSet.subject)
        const identity = subjectIdentityForName(selectedSet.subject, profile)
        await saveQuizResult(uid, {
          subject: selectedSet.subject,
          setId: selectedSet.id,
          setTitle: selectedSet.title,
          score: got,
          total,
          percentage: Math.round((got / total) * 100),
          qualification: getSubjectQualification(subjMeta, profile),
          ...(identity || {}),
        })
      } catch (e) {}
    }
  }

  if (results) return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <div className="card" style={{ textAlign: 'center', padding: '28px 24px' }}>
        {(() => {
          const pct = Math.round(results.got / results.total * 100)
          const tier = pct>=90?{Icon:Trophy,bg:'var(--success-pale)',c:'var(--success)'}
            : pct>=70?{Icon:PartyPopper,bg:'var(--success-pale)',c:'var(--success)'}
            : pct>=50?{Icon:Sprout,bg:'var(--warning-pale)',c:'var(--warning)'}
            : {Icon:BookOpen,bg:'var(--accent-pale)',c:'var(--accent)'}
          return (
            <>
              <div className="rf-results-badge" style={{ background:tier.bg, color:tier.c }}><tier.Icon size={30}/></div>
              <h3 style={{ marginBottom: 4 }}>Quiz complete!</h3>
              <div className="rf-results-score">
                {results.got}/{results.total}
                <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)', marginLeft: 8 }}>{pct}%</span>
              </div>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: '0.875rem' }}>
                from <strong>{selectedSet?.title}</strong>
              </p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                {dirty && !isMine && <SaveProgressButton saved={false} saving={savingProgress} onClick={() => saveQuizProgress()} />}
                {results.missed && results.missed.length > 0 && (
                  <button className="btn btn-primary" onClick={() => leaveWith(() => { setPractise(results.missed); setResuming(null); setResults(null) })}>
                    Practise the {results.missed.length} I missed
                  </button>
                )}
                <button className={'btn ' + (results.missed && results.missed.length > 0 ? 'btn-secondary' : 'btn-primary')} onClick={() => leaveWith(() => { setPractise(null); setResults(null); setStarted(false) })}>
                  <RotateCcw size={14} /> Try again
                </button>
                <button className="btn btn-secondary" onClick={() => leaveWith(() => { setPractise(null); setResults(null); setStarted(false); setSelectedSet(null) })}>
                  Change set
                </button>
              </div>
            </>
          )
        })()}
      </div>
      {quizExitPromptEl}
      {results.missed && results.missed.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <h4 style={{ marginBottom: 10, fontSize: '0.9rem' }}>Cards to reinforce ({results.missed.length})</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {results.missed.map((c, i) => (
              <div key={i} className="rf-reinforce-card">
                <div style={{ fontWeight: 600, fontSize: '0.84rem', marginBottom: 3 }}><RichText text={c.q} /></div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><RichText text={c.a} /></div>
                <MemoryAidButton front={c.q} back={c.a} subject={selectedSet?.subject} uid={uid} compact />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  if (started && selectedSet) {
    const quizCards = resuming ? draftCards(resuming, selectedSet.cards) : practise ? practise : [...selectedSet.cards].sort(() => Math.random() - 0.5).slice(0, questionCount)
    return (
      <div className="rf-session-shell">
        <div className="rf-session-topbar">
          <button className="btn btn-ghost btn-sm" onClick={() => leaveWith(() => setStarted(false))}>
            <ChevronLeft size={15} /> Back
          </button>
          <span className="rf-session-title">{selectedSet.title}</span>
          <span className="badge badge-accent">{quizCards.length} questions</span>
          <SaveProgressButton saved={!dirty} saving={savingProgress} onClick={() => saveQuizProgress()} />
        </div>
        {quizExitPromptEl}
        {(quizMode === 'mc' || quizMode === 'mixed') && (
          <TestMode cards={quizCards} pool={selectedSet.cards} uid={uid} timePerQuestion={(!resuming && !practise && timedChallenge && (isPro || isBeta || timedPermit)) ? timePerQ : undefined}
            setId={selectedSet?.id} onDone={handleQuizDone} onAttempt={recordAttempt} resume={resuming} snapshotRef={snapshotRef} />
        )}
        {quizMode === 'write' && (
          <WriteMode cards={quizCards} uid={uid}
            onDone={handleQuizDone} onAttempt={recordAttempt} />
        )}
      </div>
    )
  }

  // The saved quizzes that can be listed: their set is in My Sets and still has something left to answer (the newest five). A saved quiz
  // on a public set is not in My Sets, so it has no title here: choosing that set shows its own Continue card instead.
  const unfinished = unfinishedQuizzes(savedDrafts, mySets)

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 6 }}>Quiz</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Test yourself on a flashcard set — yours or a public one.
        </p>
      </div>

      {unfinished.length > 0 && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Continue your quiz</div>
          {unfinished.map(({ set, draft: d }) => (
            <div key={set.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', padding: '8px 0' }}>
              <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{set.title}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{answeredInDraft(d)} of {d.deck.length} questions answered</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => continueSaved(set, d)}>Continue</button>
                <button className="btn btn-secondary" onClick={() => discardSaved(set.id)}>Start new</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedSet && draft && !unfinished.some(u => u.set.id === selectedSet.id) && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontWeight: 700 }}>Continue your quiz</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '2px 0 12px' }}>
            {answeredInDraft(draft)} of {draft.deck.length} questions answered on this set.
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => { setQuizMode(draft.quizMode === 'mixed' ? 'mixed' : 'mc'); setQCount(draft.deck.length); setPractise(null); setResuming(draft); setStarted(true) }}>Continue</button>
            <button className="btn btn-secondary" onClick={discardDraft}>Start new</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button className="btn btn-ghost btn-sm" onClick={openHistory}>
          <BarChart2 size={14} /> Past scores
        </button>
      </div>

      {showHistory && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ fontSize: '0.95rem' }}>Your quiz history</h4>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowHistory(false)}><X size={13} /></button>
          </div>
          {history === null ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Loading…</p>
          ) : history.length === 0 ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No quizzes taken yet — your scores will show up here.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
              {history.slice(0, 20).map((h, i) => (
                <div key={h.id || i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 10, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.setTitle || h.subject}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{h.subject}</div>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--accent)', flexShrink: 0, marginLeft: 10 }}>
                    {h.score}/{h.total} <span style={{ fontWeight: 500, fontSize: '0.72rem', color: 'var(--text-muted)' }}>({h.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Set picker */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h4 style={{ marginBottom: 14, fontSize: '0.95rem' }}>1. Choose a set</h4>

        <div className="tabs" style={{ marginBottom: 14, padding: 3 }}>
          <button className={'tab' + (setSource === 'mine' ? ' active' : '')} onClick={() => { setSetSource('mine'); setSelectedSet(null) }}>My Sets</button>
          <button className={'tab' + (setSource === 'public' ? ' active' : '')} onClick={() => { setSetSource('public'); setSelectedSet(null) }}>
            <Users size={14} /> Public Sets
          </button>
        </div>

        {setSource === 'public' && (
          <div className="rf-config-grid" style={{ marginBottom: 12 }}>
            <select className="select" value={publicSubject} onChange={e => { setPublicSubject(e.target.value); setPublicLimit(30) }}>
              <option value="">All subjects</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              <optgroup label="Other subjects">
                {[...new Set(['GCSE', 'AS-Level', 'A-Level'].flatMap(l => getSubjectList(l)))]
                  .filter(n => !subjects.includes(n)).sort().map(n => <option key={n} value={n}>{n}</option>)}
              </optgroup>
            </select>
            <select className="select" value={publicSource} onChange={e => setPublicSource(e.target.value)}>
              <option value="all">Official and community</option>
              <option value="official">Official only (reviewed)</option>
              <option value="community">Community only</option>
            </select>
            <select className="select" value={canonicalBoard(publicBoard)} onChange={e => setPublicBoard(e.target.value)}>
              <option value="">All boards</option>
              <BoardOptions current={publicBoard} />
            </select>
            <select className="select" value={publicLevel} onChange={e => setPublicLevel(e.target.value)}>
              <option value="">All levels</option>
              {['GCSE','AS-Level','A-Level'].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        )}

        {setSource === 'mine' && mySets.length > 0 && (
          <div className="rf-config-grid" style={{ marginBottom: 12 }}>
            <select className="select" value={mySubjectFilter} onChange={e => setMySubjectFilter(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select" value={canonicalBoard(myBoardFilter)} onChange={e => setMyBoardFilter(e.target.value)}>
              <option value="">All boards</option>
              <BoardOptions current={myBoardFilter} />
            </select>
            <select className="select" value={myLevelFilter} onChange={e => setMyLevelFilter(e.target.value)}>
              <option value="">All levels</option>
              {['GCSE','AS-Level','A-Level'].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        )}

        {setSource === 'mine' ? (
          mySets.length === 0 ? (
            <EmptyState art="emptyFlashcards" size="sm" as="p" title="No saved sets yet" body="Generate or create flashcards first." />
          ) : filteredMine.length === 0 ? (
            <div className="empty-state" style={{ padding: '16px 0' }}>
              <p>No sets match those filters</p>
              <button className="btn btn-secondary btn-sm" onClick={() => { setMySubjectFilter(''); setMyBoardFilter(''); setMyLevelFilter('') }}>Clear filters</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredMine.map(set => (
                <button key={set.id} onClick={() => setSelectedSet(set)}
                  className={`rf-set-row${selectedSet?.id === set.id ? ' is-selected' : ''}`}>
                  <div className="rf-set-row-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <SubjectTile subject={set.subject} size={32} />
                      <div style={{ minWidth: 0 }}>
                        <div className="rf-set-row-title">{set.title}</div>
                        <div className="rf-set-row-meta">
                          {set.subject}{deriveSetBoardLevel(set, null).board ? ` · ${boardLabel(deriveSetBoardLevel(set, null).board)}` : ''} · {set.cards?.length || 0} cards
                        </div>
                      </div>
                    </div>
                    {selectedSet?.id === set.id && <CheckCircle2 size={17} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                  </div>
                </button>
              ))}
            </div>
          )
        ) : (
          publicLoading ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Loading public sets…</p>
          ) : publicSets.length === 0 ? (
            <EmptyState art="emptyFlashcards" size="sm" as="p" title="No public sets for this subject yet" />
          ) : filteredPublic.length === 0 ? (
            <div className="empty-state" style={{ padding: '16px 0' }}>
              <p>No sets match those filters</p>
              <button className="btn btn-secondary btn-sm" onClick={() => { setPublicBoard(''); setPublicLevel(''); setPublicSource('all') }}>Clear filters</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredPublic.map(set => (
                <button key={set.id} onClick={() => setSelectedSet(set)}
                  className={`rf-set-row${selectedSet?.id === set.id ? ' is-selected' : ''}`}>
                  <div className="rf-set-row-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <SubjectTile subject={set.subject} size={32} />
                      <div style={{ minWidth: 0 }}>
                        <div className="rf-set-row-title">{set.title}<ProvenanceBadge source={flashcardSetSource(set, uid)} /></div>
                        <div className="rf-set-row-meta">
                          {set.subject}{deriveSetBoardLevel(set, profile).board ? ` · ${boardLabel(deriveSetBoardLevel(set, profile).board)}` : ''} · {set.cards?.length || 0} cards {set.topic ? `· ${set.topic}` : ''}
                        </div>
                      </div>
                    </div>
                    {selectedSet?.id === set.id && <CheckCircle2 size={17} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                  </div>
                </button>
              ))}
              {publicSets.length >= publicLimit && publicLimit < 150 && (
                <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'center' }} disabled={publicLoading}
                  onClick={() => setPublicLimit(l => Math.min(150, l + 30))}>
                  {publicLoading ? 'Loading...' : 'Load more sets'}
                </button>
              )}
            </div>
          )
        )}
      </div>

      {/* Quiz options */}
      {selectedSet && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h4 style={{ marginBottom: 14, fontSize: '0.95rem' }}>2. Quiz settings</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="label">Question format</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { id: 'mc',    label: 'Multiple choice', desc: 'Pick the right answer' },
                  { id: 'write', label: 'Written',         desc: 'Type your answer (AI marked)' },
                  { id: 'mixed', label: 'Mixed',           desc: 'Both formats' },
                ].map(m => (
                  <button key={m.id} onClick={() => setQuizMode(m.id)}
                    className={`rf-option-card${quizMode === m.id ? ' is-active' : ''}`}>
                    <div className="rf-option-card-label">{m.label}</div>
                    <div className="rf-option-card-desc">{m.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Number of questions</label>
              <div className="rf-pill-row">
                {[5, 10, 15, 20, selectedSet.cards?.length].filter((n, i, a) => n && a.indexOf(n) === i && n <= (selectedSet.cards?.length || 0)).map(n => (
                  <button key={n} onClick={() => setQCount(n)} className={`rf-pill-btn${questionCount === n ? ' is-active' : ''}`}>
                    {n === selectedSet.cards?.length ? `All (${n})` : n}
                  </button>
                ))}
              </div>
            </div>
            {quizMode !== 'write' && (
              <div>
                {(isPro || isBeta || timedAvailable) ? (
                  <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={timedChallenge} onChange={e => setTimedChallenge(e.target.checked)} />
                    <Timer size={14} style={{ color: 'var(--accent)' }} /> Timed challenge — answer before the clock runs out
                  </label>
                ) : (
                  <Link to="/pro" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <Lock size={13} />
                    <Timer size={14} /> Timed challenge <ProBadge />
                  </Link>
                )}
                {timedAvailable && timedUses.label && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>{timedUses.label}</div>}
                {timedRefusal && <div style={{ marginTop: 8 }}><UpgradeNotice compact message={timedRefusal} /></div>}
                {timedChallenge && (isPro || isBeta || timedAvailable) && (
                  <div className="rf-pill-row" style={{ marginTop: 8 }}>
                    {[10, 15, 20, 30].map(s => (
                      <button key={s} onClick={() => setTimePerQ(s)} className={`rf-pill-btn${timePerQ === s ? ' is-active' : ''}`}>
                        {s}s
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Start button */}
      {selectedSet && (
        <button className="btn btn-primary" style={{ width: '100%', padding: '12px' }}
          onClick={startQuiz} disabled={starting}>
          Start quiz — {Math.min(questionCount, selectedSet.cards?.length || 0)} questions
        </button>
      )}
    </div>
  )
}

/* ── Practice — cross-set spaced repetition queue ──────────────────────────── */
// Reuses FlipCard for the actual review (same flip + rate interaction as Flash mode).
// What's new here is card *selection*: due cards are pulled from every saved set,
// ranked by buildDueQueue (lowest box / most overdue first), and each rating updates
// that specific card's cardMastery + cardSchedule on its own set — same Firestore shape
// StudySession already reads and writes, so nothing else in the app needs to change to
// pick this data up (the mastery filter dropdown, the "struggling" memory-aid nudge).
function PracticeTab({ mySets, uid }) {
  const [batchSize, setBatchSize] = useState(25)
  const [queue, setQueue] = useState(() => buildDueQueue(mySets).slice(0,25))
  const [idx, setIdx] = useState(0)
  const [started, setStarted] = useState(false)
  const [finished, setFinished] = useState(false)
  const [sessionResults, setSessionResults] = useState([])
  const unsyncedSets = useRef(new Set())          // sets whose latest answers could not be written yet
  const [unsynced, setUnsynced] = useState(false)
  const [savingProgress, setSavingProgress] = useState(false)
  const [exitPrompt, setExitPrompt] = useState(false)
  useUnloadWarning(started && unsynced)
  const progressRef = useRef({})

  useEffect(() => {
    setQueue(buildDueQueue(mySets).slice(0,batchSize))
    setIdx(0); setStarted(false); setFinished(false); setSessionResults([])
    progressRef.current = {}
  }, [mySets, batchSize])

  function getProgress(setId) {
    if (!progressRef.current[setId]) {
      const set = mySets.find(s => s.id === setId)
      progressRef.current[setId] = { mastery: { ...(set?.cardMastery || {}) }, schedule: { ...(set?.cardSchedule || {}) } }
    }
    return progressRef.current[setId]
  }

  async function handleRate(rating) {
    const item = queue[idx]
    if (!item) return
    playOutcome(rating)
    const prog = getProgress(item.setId)
    const newSchedule = nextSchedule(prog.schedule[item.card.q], rating)
    prog.mastery[item.card.q] = rating
    prog.schedule[item.card.q] = newSchedule

    setSessionResults(r => [...r, { setId: item.setId, setTitle: item.setTitle, subject: item.subject, card: item.card, rating }])

    // Each answer is written straight away. If a write fails (offline, signed out) it used to be swallowed
    // silently; now the set is remembered as unsaved, the student is told once, and Save progress retries.
    try {
      if (uid) {
        await writePracticeSet(item.setId)
        unsyncedSets.current.delete(item.setId)
        setUnsynced(unsyncedSets.current.size > 0)
      }
    } catch {
      if (!unsyncedSets.current.size) toast.error('Could not save that answer. Press Save progress to try again.')
      unsyncedSets.current.add(item.setId)
      setUnsynced(true)
    }

    if (idx < queue.length - 1) setIdx(i => i + 1)
    else { setFinished(true); if (unsyncedSets.current.size) savePracticeProgress({ silent: true }) }
  }

  // Writes one set's full mastery and schedule (what handleRate keeps up to date in progressRef).
  async function writePracticeSet(setId) {
    const prog = getProgress(setId)
    const { updateDoc, doc, serverTimestamp } = await import('firebase/firestore')
    const { db } = await import('../firebase')
    await updateDoc(doc(db, 'users', uid, 'flashcardSets', setId), { cardMastery: prog.mastery, cardSchedule: prog.schedule, lastStudiedAt: serverTimestamp() })
  }

  async function savePracticeProgress({ silent = false } = {}) {
    if (!uid) return false
    setSavingProgress(true)
    try {
      for (const id of [...unsyncedSets.current]) { await writePracticeSet(id); unsyncedSets.current.delete(id) }
      setUnsynced(false)
      if (!silent) toast.success('Progress saved')
      return true
    } catch {
      toast.error('Could not save your progress. Check your connection and try again.')
      return false
    } finally {
      setSavingProgress(false)
    }
  }

  function requestBack() { if (unsynced) setExitPrompt(true); else setStarted(false) }
  async function exitSave() { if (await savePracticeProgress()) { setExitPrompt(false); setStarted(false) } }
  function exitLeave() { setExitPrompt(false); setStarted(false) }

  function restart() {
    setQueue(buildDueQueue(mySets).slice(0,batchSize)); setIdx(0); setStarted(false); setFinished(false); setSessionResults([])
  }

  if (!mySets || !mySets.length) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <Repeat size={28} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
        <p style={{ fontWeight: 600, marginBottom: 4 }}>No flashcard sets yet</p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Generate or save a set from the Flashcards tab, and practice will pick up cards that need review.</p>
      </div>
    )
  }

  if (finished) {
    const gotIt = sessionResults.filter(r => r.rating === 3).length
    const partial = sessionResults.filter(r => r.rating === 2).length
    const missed = sessionResults.filter(r => r.rating === 1).length
    return (
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: '28px 24px' }}>
          <div className="rf-results-badge" style={{ background: missed===0?'var(--success-pale)':'var(--warning-pale)', color: missed===0?'var(--success)':'var(--warning)' }}>
            {missed === 0 ? <Trophy size={30}/> : <Sprout size={30}/>}
          </div>
          <h3 style={{ marginBottom: 4 }}>Practice complete!</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16, fontSize: '0.85rem' }}>{sessionResults.length} cards reviewed</p>
          <div className="rf-results-stats">
            {[{label:'Got it',count:gotIt,c:'var(--success)'},{label:'Partial',count:partial,c:'var(--warning)'},{label:'Missed',count:missed,c:'var(--danger)'}].map(s=>(
              <div key={s.label} className="rf-results-stat">
                <div className="rf-results-stat-num" style={{ color: s.c }}>{s.count}</div>
                <div className="rf-results-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            Cards you got right are spaced further out — the ones you missed will come straight back tomorrow.
          </p>
          <button className="btn btn-primary" onClick={restart}><RotateCcw size={14} /> Check for more</button>
        </div>
        {missed > 0 && (
          <div style={{ marginTop: 14 }}>
            <h4 style={{ marginBottom: 10, fontSize: '0.9rem' }}>Cards to reinforce ({missed})</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sessionResults.filter(r => r.rating === 1).map((r, i) => (
                <div key={i} className="rf-reinforce-card">
                  <div style={{ fontWeight: 600, fontSize: '0.84rem', marginBottom: 3 }}><RichText text={r.card.q} /></div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><RichText text={r.card.a} /></div>
                  <MemoryAidButton front={r.card.q} back={r.card.a} subject={r.subject} uid={uid} compact />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (started) {
    const item = queue[idx]
    const struggling = (getProgress(item.setId).mastery[item.card.q] || 0) === 1
    return (
      <div className="rf-session-shell">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <button className="btn btn-ghost btn-sm" onClick={requestBack}><ChevronLeft size={15} /> Back</button>
          <span className="badge badge-grey" style={{ fontSize: '0.72rem', minWidth: 0, overflowWrap: 'anywhere' }}>{item.setTitle}</span>
          <SaveProgressButton saved={!unsynced} saving={savingProgress} onClick={() => savePracticeProgress()} />
        </div>
        <ExitPrompt open={exitPrompt} kind="progress" saving={savingProgress}
          onSave={exitSave} onLeave={exitLeave} onStay={() => setExitPrompt(false)} />
        <div style={{ marginBottom: 12 }}>
          <div className="rf-progress-row">
            <span>{idx + 1}/{queue.length}</span><span>{Math.round(idx / queue.length * 100)}%</span>
          </div>
          <div className="rf-progress-track">
            <div className="rf-progress-fill" style={{ width: (idx / queue.length * 100) + '%' }} />
          </div>
        </div>
        <FlipCard card={item.card} index={idx} total={queue.length} showRate onRate={handleRate}
          uid={uid} subject={item.subject} struggling={struggling} />
      </div>
    )
  }

  // ── Summary / start screen ──
  const fullDueCount = buildDueQueue(mySets).length
  const subjectCounts = {}
  queue.forEach(q => { const s = q.subject || 'Other'; subjectCounts[s] = (subjectCounts[s] || 0) + 1 })
  const overdueCount = queue.filter(q => daysOverdue(q.schedule) > 0).length

  return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <div className="card" style={{ textAlign: 'center', padding: '28px 24px' }}>
        {queue.length === 0 ? (
          <>
            <div className="rf-hero-icon" style={{ background: 'var(--success-pale)', color: 'var(--success)' }}><CheckCircle2 size={26}/></div>
            <h3 style={{ marginBottom: 6 }}>All caught up!</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Nothing is due for review right now. Cards come back here once their spacing interval is up.</p>
          </>
        ) : (
          <>
            <Repeat size={26} style={{ color: 'var(--accent-light)', marginBottom: 10 }} />
            <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--accent)', marginBottom: 4 }}>{Math.min(fullDueCount,batchSize)}</div>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>cards in this practice batch</p>
            {fullDueCount > batchSize && <p style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginBottom:10 }}>{fullDueCount} due overall · the rest can wait for another session</p>}
            <div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,marginBottom:12}}>
              <span style={{fontSize:'0.75rem',color:'var(--text-muted)'}}>Batch size</span>
              {[10,20,25,30].map(n => <button key={n} className={'btn btn-sm '+(batchSize===n?'btn-primary':'btn-secondary')} onClick={()=>setBatchSize(n)}>{n}</button>)}
            </div>
            {overdueCount > 0 && <p style={{ fontSize: '0.78rem', color: 'var(--warning)', marginBottom: 14 }}>{overdueCount} overdue — these get priority</p>}
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 18 }}>
              {Object.entries(subjectCounts).map(([s, n]) => (
                <span key={s} className="badge badge-grey" style={{ fontSize: '0.72rem' }}>{s} ({n})</span>
              ))}
            </div>
            <button className="btn btn-primary" style={{ width: '100%', padding: 12 }} onClick={() => setStarted(true)}>
              Start practice
            </button>
          </>
        )}
      </div>
      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 12, textAlign: 'center', lineHeight: 1.6 }}>
        Cards you rate "Got it!" get spaced further apart. Cards you miss come back tomorrow — so the ones you keep getting wrong show up here far more often than the ones you know well.
      </p>
    </div>
  )
}

/* ── Mark scheme reveal (controlled state, no <details>) ────────── */
function MarkSchemeReveal({ text }) {
  const [shown, setShown] = useState(false)
  return (
    <div style={{ marginTop: 12 }}>
      <button
        onClick={() => setShown(s => !s)}
        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px',
          background: 'var(--success-pale)', borderRadius: 7,
          border: '1px solid var(--success-border)', cursor: 'pointer',
          fontSize: '0.8rem', fontWeight: 700, color: 'var(--success)', width: '100%' }}>
        <ChevronRight size={14} style={{ transition: 'transform 0.2s', transform: shown ? 'rotate(90deg)' : 'rotate(0deg)' }} />
        {shown ? 'Hide mark scheme' : 'Reveal mark scheme'}
      </button>
      {shown && (
        <div style={{ marginTop: 8, padding: '10px 14px', background: 'var(--success-pale)',
          borderRadius: 'var(--radius-lg)', border: '1px solid var(--success-border)' }}>
          <AIOutput text={text} label="Mark scheme" compact />
        </div>
      )}
    </div>
  )
}

function ExamMarkScheme({ text }) {
  const [revealed, setRevealed] = React.useState(false)
  const clean = text.replace(/^MARK SCHEME:\s*/i, '').trim()
  return (
    <div style={{ marginTop: 10 }}>
      {!revealed ? (
        <button
          className="btn btn-secondary btn-sm"
          style={{ width: '100%', padding: '10px', fontSize: '0.85rem', letterSpacing: '0.01em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          onClick={() => setRevealed(true)}>
          <Lock size={13} /> Show marking points
        </button>
      ) : (
        <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-xl)',
          background: 'var(--success-pale)', border: '1px solid var(--success-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--success)',
              letterSpacing: '0.08em', textTransform: 'uppercase' }}>Marking points</div>
            <button onClick={() => setRevealed(false)} style={{ background: 'none', border: 'none',
              color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Hide</button>
          </div>
          <AIOutput text={clean} compact />
        </div>
      )}
    </div>
  )
}

// ── AnswerMarkerTab — full revamp ──────────────────────────────────────────────
function AnswerMarkerTab({ subjects, profile, uid }) {
  const [mkSubject, setMkSubject] = React.useState('')
  const [mkBoard,   setMkBoard]   = React.useState('AQA')
  const [mkLevel,   setMkLevel]   = React.useState('GCSE')
  const [mkQ,       setMkQ]       = React.useState('')
  const mkQRef = useRef(null)
  const [mkMarks,   setMkMarks]   = React.useState('6')
  const [mkAnswer,  setMkAnswer]  = React.useState('')
  const [mkScheme,  setMkScheme]  = React.useState('')
  const [mkTopic,   setMkTopic]   = React.useState('')
  const mkAnswerRef = useRef(null)
  const [mkResult,  setMkResult]  = React.useState(null)
  const [mkLoading, setMkLoading] = React.useState(false)
  const [mkHistory, setMkHistory] = React.useState([])
  const [histIdx,   setHistIdx]   = React.useState(null)
  // Scanning a HANDWRITTEN answer is one of a free account's 3 photo-scan markings (the question scan and typed answers are not
  // counted). Pro and beta see no counter.
  const { isPro, isBeta } = useIsPro()
  const scanUses = useFreeUses('photoMarking', { enabled: !(isPro || isBeta) })
  const [scanRefusal, setScanRefusal] = React.useState('')     // the server said the free scans are used up
  const [scanNote, setScanNote]       = React.useState('')     // a plain message, such as the daily limit
  const scanLocked = !!scanRefusal || scanUses.exhausted

  // Auto-fill board/level from the first subject's own settings
  React.useEffect(() => {
    if (subjects.length && !mkSubject) {
      setMkSubject(subjects[0])
      const s = profile?.subjects?.[0]
      if (s?.board) setMkBoard(s.board)
      setMkLevel(getSubjectQualification(s, profile))
    }
  }, [subjects.length])

  useShortcuts([{ keys: 'Mod+Enter', label: 'Mark my answer', group: 'Answer Marker', whileTyping: true, run: () => (mkLoading || !canMark ? false : handleMark()) }])

  async function handleMark() {
    // The mark scheme is optional: without one the result is a labelled estimate (see markAnswer in utils/ai.js).
    if (!mkSubject || !mkQ.trim() || !mkAnswer.trim() || !mkMarks) {
      toast.error('Fill in the question, your answer and the marks before marking')
      return
    }
    setMkLoading(true)
    setMkResult(null)
    try {
      const { markAnswer } = await import('../utils/ai')
      const res = await markAnswer({
        question: mkQ, studentAnswer: mkAnswer, markScheme: mkScheme.trim(), marksAvailable: parseInt(mkMarks),
        board: mkBoard, qualification: mkLevel, subject: mkSubject, topic: mkTopic.trim() || null,
      }, uid)
      if (res.error) { toast.error(res.error); setMkLoading(false); return }
      const parsed = { ...parseMarkerResult(res.text || ''), schemeSupplied: res.schemeSupplied !== false }
      setMkResult(parsed)
      setMkHistory(h => [{ subject: mkSubject, board: mkBoard, level: mkLevel,
        question: mkQ.slice(0, 60) + (mkQ.length > 60 ? '...' : ''),
        commandWord: detectCommandWord(mkQ)?.word || null,
        marks: mkMarks, result: parsed, raw: res.text,
        time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      }, ...h].slice(0, 8))
    } catch(e) { toast.error('Marking failed: ' + e.message) }
    setMkLoading(false)
  }

  function parseMarkerResult(text) {
    // Extract structured fields from the AI response
    const getField = (label) => {
      const re = new RegExp(label + '[:\\s]+([^\\n]+(?:\\n(?![A-Z][A-Z ])[^\\n]+)*)', 'i')
      const m  = text.match(re)
      return m ? m[1].trim() : null
    }
    const getSection = (label, nextLabel) => {
      const re = new RegExp(label + '[:\\s]*\\n([\\s\\S]*?)(?=\\n' + (nextLabel || '[A-Z]{2,}') + '|$)', 'i')
      const m  = text.match(re)
      return m ? m[1].trim() : null
    }
    const awardedLine = text.match(/AWARDED MARKS[:\s]+(\d+)\s*\/\s*(\d+)/i)
    const awarded = awardedLine ? parseInt(awardedLine[1]) : null
    const outOf   = awardedLine ? parseInt(awardedLine[2]) : parseInt(mkMarks)
    const pct     = awarded != null && outOf ? Math.round(awarded / outOf * 100) : null
    return {
      awarded,
      outOf,
      pct,
      level:      getField('LEVEL'),
      credited:   getSection('CREDITED POINTS', 'POINTS NOT CREDITED'),
      notCredited:getSection('POINTS NOT CREDITED', 'ANNOTATION'),
      annotation: getSection('ANNOTATION', '(AO BREAKDOWN|MARK BREAKDOWN|GRADE BOUNDARY)'),
      aoBreakdown:getSection('(AO BREAKDOWN|MARK BREAKDOWN)', 'GRADE BOUNDARY'),
      gradeBoundary:getSection('GRADE BOUNDARY CONTEXT', 'TO REACH'),
      improvements:getSection('TO REACH THE NEXT', '(FEEDBACK NOTE|EXAMINER NOTE)'),
      examinerNote:getField('(?:FEEDBACK NOTE|EXAMINER NOTE)'),   // older results used the label EXAMINER NOTE
      raw: text,
    }
  }

  const canMark = mkSubject && mkQ.trim().length > 5 && mkAnswer.trim().length > 5 && mkMarks

  // ── Result display
  function ResultCard({ r }) {
    if (!r) return null
    const tier   = r.pct >= 70 ? 'success' : r.pct >= 50 ? 'warning' : 'danger'
    const colour = `var(--${tier})`
    const pale   = `var(--${tier}-pale)`
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Score hero */}
        <div style={{ padding: '20px 24px', borderRadius: 14,
          background: 'var(--bg-card)', border: '2px solid var(--border)', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', fontWeight: 800, color: colour, lineHeight: 1 }}>
            {r.awarded != null ? r.awarded : '?'}<span style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-muted)' }}>/{r.outOf}</span>
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: colour, marginTop: 4 }}>
            {r.pct != null ? r.pct + '%' : ''}{r.level ? ' · ' + r.level : ''}
          </div>
          <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '3px 12px', borderRadius: 999, background: pale,
            fontSize: '0.8rem', fontWeight: 700, color: colour }}>
            {r.schemeSupplied === false ? 'Estimate, no mark scheme supplied' : 'AI marking estimate'}
          </div>
          <div style={{ marginTop: 10, fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {r.schemeSupplied === false
              ? 'No mark scheme was supplied, so this is a guide based on the question and what is typically expected, not the official mark scheme. Add the mark scheme for a more reliable estimate.'
              : 'AI marking estimate, not official marking. Check it against your own mark scheme.'}
          </div>
        </div>

        {/* Credited points */}
        {r.credited && (
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-xl)',
            background: 'var(--success-pale)', border: '1px solid var(--success-border)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--success)',
              letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
              Credited points
            </div>
            <AIOutput text={r.credited} compact />
          </div>
        )}

        {/* Points not credited */}
        {r.notCredited && (
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-xl)',
            background: 'var(--danger-pale)', border: '1px solid var(--danger-border)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--danger)',
              letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
              Not credited
            </div>
            <AIOutput text={r.notCredited} compact />
          </div>
        )}

        {/* Annotation */}
        {r.annotation && (
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-xl)',
            background: 'var(--bg-card)', border: '2px solid var(--border)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-light)',
              letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
              Notes on your answer
            </div>
            <AIOutput text={r.annotation} compact />
          </div>
        )}

        {/* AO breakdown */}
        {r.aoBreakdown && (
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-xl)',
            background: 'var(--bg-card)', border: '2px solid var(--border)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)',
              letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
              Mark breakdown
            </div>
            <AIOutput text={r.aoBreakdown} compact />
          </div>
        )}

        {/* How to improve */}
        {r.improvements && (
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-xl)',
            background: 'var(--accent-bg)', border: '1px solid var(--accent-pale)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-light)',
              letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
              To reach the next mark band
            </div>
            <AIOutput text={r.improvements} compact />
          </div>
        )}

        {/* Feedback note */}
        {r.examinerNote && (
          <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-lg)',
            background: 'var(--warning-pale)', border: '1px solid var(--warning-border)',
            fontSize: '0.84rem', fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            <span style={{ fontWeight: 700, fontStyle: 'normal', color: 'var(--warning)' }}>Feedback: </span>
            {r.examinerNote}
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.2fr)', gap: 20, alignItems: 'start' }}
        className="marker-grid">
        {/* Left: input form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <h4 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Brain size={18} color="var(--accent-light)" /> Mark my answer
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Paste the question and your answer. Add the mark scheme if you have it; without one you still get an estimate, clearly labelled as a guide. It is never official marking.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label className="label">Subject</label>
                  <select className="select" value={mkSubject}
                    onChange={e => {
                      setMkSubject(e.target.value)
                      const s = profile?.subjects?.find(x => x.name === e.target.value)
                      if (s?.board) setMkBoard(s.board)
                      setMkLevel(getSubjectQualification(s, profile))
                    }}>
                    <option value="">Select…</option>
                    {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Exam board</label>
                  <select className="select" value={canonicalBoard(mkBoard)} onChange={e => setMkBoard(e.target.value)}>
                    <BoardOptions current={mkBoard} />
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label className="label">Level</label>
                  <select className="select" value={mkLevel} onChange={e => setMkLevel(e.target.value)}>
                    <option value="GCSE">GCSE</option>
                    <option value="A-Level">A-Level</option>
                    <option value="AS-Level">AS-Level</option>
                  </select>
                </div>
                <div>
                  <label className="label">Marks available</label>
                  <select className="select" value={mkMarks} onChange={e => setMkMarks(e.target.value)}>
                    {[1,2,3,4,5,6,8,9,10,12,15,20].map(m => <option key={m} value={m}>{m} marks</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">The question</label>
                <AutoFormatTextarea ref={mkQRef} className="textarea" rows={3} placeholder="Paste or type the exam question here..."
                  value={mkQ} onValueChange={setMkQ} />
                <MathSymbolToolbar fieldRef={mkQRef} value={mkQ} onChange={setMkQ} />
                <div style={{ marginTop:8 }}>
                  <PhotoCapture uid={uid} kind="question" onExtracted={setMkQ} label="or scan the question" />
                </div>
                <CommandWordHint questionText={mkQ} />
              </div>
              <div>
                <label className="label">Mark scheme (optional)</label>
                <textarea className="textarea" rows={4} placeholder="Paste the mark scheme points if you have them. Leave this empty to get an estimate without one."
                  value={mkScheme} onChange={e => setMkScheme(e.target.value)} />
                <p style={{ margin: '6px 0 0', fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Official mark schemes are published free on your exam board's website, under past papers.
                </p>
              </div>
              <div>
                <label className="label">Topic (optional)</label>
                <input className="input" placeholder="e.g. Electrolysis" value={mkTopic} onChange={e => setMkTopic(e.target.value)} />
              </div>
              <div>
                <label className="label">Your answer</label>
                <AutoFormatTextarea ref={mkAnswerRef} className="textarea" rows={6} placeholder="Type or paste your answer here..."
                  value={mkAnswer} onValueChange={setMkAnswer} />
                <MathSymbolToolbar fieldRef={mkAnswerRef} value={mkAnswer} onChange={setMkAnswer} />
                <div style={{ marginTop:8 }}>
                  {scanLocked ? (
                    <UpgradeNotice compact message={scanRefusal || entitlementMessage('LIFETIME_EXHAUSTED', 'photoMarking')} />
                  ) : (
                    <PhotoCapture uid={uid} kind="essay" onExtracted={setMkAnswer} label="or scan your handwritten answer"
                      feature="photoMarking" onEntitlement={scanUses.update}
                      onRefused={(res) => { if (isUpgradeCode(res.code)) { setScanRefusal(res.error); setScanNote('') } else setScanNote(res.error) }} />
                  )}
                  {!scanLocked && scanUses.label && <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:6 }}>{scanUses.label}</div>}
                  {scanNote && <p style={{ color:'var(--text-secondary)', fontSize:'0.78rem', marginTop:6 }}>{scanNote}</p>}
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', padding: '12px' }}
                onClick={handleMark} disabled={mkLoading || !canMark}>
                {mkLoading
                  ? <><span className="spinner-sm" /> Marking your answer...</>
                  : <><Brain size={15} /> Mark this answer ({mkMarks} marks)</>}
              </button>
            </div>
          </div>

          {/* History */}
          {mkHistory.length > 0 && (
            <div className="card">
              <h4 style={{ marginBottom: 12, fontSize: '0.9rem' }}>Recent marks</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {mkHistory.map((h, i) => {
                  const colour = (h.result?.pct || 0) >= 70 ? 'var(--success)' : (h.result?.pct || 0) >= 50 ? 'var(--warning)' : 'var(--danger)'
                  return (
                    <button key={i} onClick={() => setHistIdx(histIdx === i ? null : i)}
                      style={{ padding: '8px 12px', borderRadius: 14, border: '2px solid var(--border)',
                        background: histIdx === i ? 'var(--bg-surface)' : 'transparent',
                        cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden',
                          textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formatMathSymbols(h.question)}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {h.subject} {h.board} · {h.time}
                        </div>
                      </div>
                      {h.result?.awarded != null && (
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', color: colour, flexShrink: 0 }}>
                          {h.result.awarded}/{h.result.outOf}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
              {histIdx != null && mkHistory[histIdx] && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <ResultCard r={mkHistory[histIdx].result} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: results */}
        <div>
          {mkLoading && (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <div className="spinner" style={{ margin: '0 auto 16px' }} />
              <p style={{ fontWeight: 600, marginBottom: 4 }}>Marking your answer...</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Applying {mkBoard} {mkLevel} {mkSubject} mark scheme
              </p>
            </div>
          )}
          {!mkLoading && mkResult && (
            <>
              <ResultCard r={mkResult} />
              <SkillFlashcardSuggestion
                attempts={mkHistory.map(h => ({ commandWord: h.commandWord, pct: h.result?.pct }))}
                subject={mkSubject} board={mkBoard} level={mkLevel} uid={uid}
                exampleQuestion={mkQ} />
            </>
          )}
          {!mkLoading && !mkResult && (
            <EmptyState
              className="card"
              art="emptyMistakes"
              title="Your marked result appears here"
              body="Fill in the form, paste your answer, and hit Mark. You get awarded marks, what was missing, notes on your answer, and how to improve."
              style={{ padding: '48px 24px' }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default function Study() {
  const { user, profile } = useAuth()
  const { isPro } = useIsPro()
  // Question sounds: profile.studySounds (on unless it is false) goes to the sound module when the page opens and whenever
  // it changes, and the first click or key press unlocks audio (browsers keep it locked until a gesture).
  const soundsOn = profile?.studySounds !== false
  useEffect(() => { setSoundsEnabled(soundsOn) }, [soundsOn])
  useEffect(() => {
    const unlock = () => {
      try { unlockSounds() } catch { /* audio is optional */ }
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock) }
  }, [])
  // Read URL params. Older links (for example from the Topics page) used ?tab=notes. The topic-notes tab no longer exists,
  // so those links, and a link with no tab, open Flashcards.
  const urlParams  = new URLSearchParams(window.location.search)
  const requestedTab = urlParams.get('tab')
  const initTab    = !requestedTab || requestedTab === 'notes' ? 'flashcards' : requestedTab   // the topic-notes tab no longer exists
  const [tab, setTab] = useState(initTab)
  const [flashTab, setFlashTab] = useState('generate')
  const [studyCards, setStudyCards] = useState(null)
  const [studyTitle, setStudyTitle] = useState('')
  const [studySubj, setStudySubj] = useState('')
  const [studyTopic, setStudyTopic] = useState('')
  const [showSave,   setShowSave]   = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [showEdit,   setShowEdit]   = useState(null)   // set object being edited
  const [showPaste,  setShowPaste]  = useState(false)

  // Generate
  const [fcSubject, setFcSubject] = useState('')
  const [fcTopic, setFcTopic] = useState('')
  const [fcCount, setFcCount] = useState(10)
  const [fcLoading, setFcLoading] = useState(false)
  const [fcProgress, setFcProgress] = useState(null)   // { done, total } while a large set is generated in chunks
  const [weakTopics, setWeakTopics] = useState([])

  // My sets
  const [mySets, setMySets] = useState([])
  const [pubSets, setPubSets] = useState([])
  const [setsLoad, setSetsLoad] = useState(false)
  const [searchQ,   setSearchQ]   = useState('')
  const [pubBoardFilter, setPubBoardFilter] = useState('')
  const [pubLevelFilter, setPubLevelFilter] = useState('')
  const [pubSubject, setPubSubject] = useState('')      // '' = every subject, not just the student's own
  const [pubSource,  setPubSource]  = useState('all')   // all | official | community
  const [pubLimit,   setPubLimit]   = useState(50)
  const [mySearch,  setMySearch]   = useState('')
  const [myFcSubjectFilter, setMyFcSubjectFilter] = useState('')
  const [myFcBoardFilter,   setMyFcBoardFilter]   = useState('')
  const [myFcLevelFilter,   setMyFcLevelFilter]   = useState('')
  const practiceDueCount = buildDueQueue(mySets).length

  // Exam questions
  const [eqSubject, setEqSubject] = useState('')
  const [eqTopic, setEqTopic] = useState('')
  const [eqBoard, setEqBoard] = useState('AQA')
  const [eqLevel, setEqLevel] = useState('GCSE')
  const [eqMarks, setEqMarks] = useState(20)
  const [eqCount, setEqCount] = useState(3)
  const [eqLoading, setEqLoading] = useState(false)
  const [eqParsed, setEqParsed] = useState([])
  const [eqResult, setEqResult] = useState('')
  const [eqExpanded, setEqExpanded] = useState(null)
  // eqAttempts: { [questionIndex]: { answer, marking: text|null, loading } } — lets a student
  // write their own answer to a generated question and get it AI-marked before (or instead
  // of) revealing the model mark scheme, using the same markAnswer() the Answer Marker tab
  // already uses. Not persisted — these are scratch attempts against AI-generated practice
  // questions, not saved past-paper data.
  const [eqAttempts, setEqAttempts] = useState({})
  const eqAnswerRefs = useRef({})    // the exam-question answer boxes by question id, for the symbols toolbar

  // Answer marker tab delegates entirely to <AnswerMarkerTab> below, which owns its own state.

  const subjects = profile?.subjects?.map(s => s.name) || []

  useEffect(() => {
    if (subjects.length) {
      if (!fcSubject) setFcSubject(subjects[0])
      if (!eqSubject) {
        setEqSubject(subjects[0])
        const s = profile?.subjects?.[0]
        if (s?.board) setEqBoard(s.board)
        setEqLevel(profile?.qualification || 'GCSE')
      }
    }
  }, [subjects.length])

  useEffect(() => { if (user) loadMySets() }, [user])
  useEffect(() => {
    if (!user || !profile?.subjects?.length) return
    getTopicsWithConfidence(user.uid, profile).then(rows => {
      setWeakTopics((rows || []).filter(t => t.confidence > 0 && t.confidence <= 2).sort((a,b) => a.confidence-b.confidence).slice(0,8))
    }).catch(() => setWeakTopics([]))
  }, [user, profile?.subjects])
  useEffect(() => { if (flashTab === 'public') { setPubLimit(50); loadPublicSets(pubSubject || null, 50) } }, [flashTab, pubBoardFilter, pubLevelFilter, pubSource])

  async function loadMySets() {
    setSetsLoad(true)
    try { setMySets(await getFlashcardSets(user.uid)) } catch {}
    setSetsLoad(false)
  }

  async function loadPublicSets(subject, limitN) {
    setSetsLoad(true)
    try { setPubSets(await getPublicFlashcardSets(subject || null, limitN || pubLimit, { board: canonicalBoard(pubBoardFilter || ''), level: pubLevelFilter, source: pubSource })) }
    catch { toast.error('Could not load public sets. Try again.') }
    setSetsLoad(false)
  }

  async function handleGenerate() {
    if (!fcSubject) { toast.error('Select a subject first'); return }
    setFcLoading(true)
    try {
      const subjMeta = profile?.subjects?.find(s => s.name === fcSubject)
      const board = subjMeta?.board || 'AQA'
      const level = getSubjectQualification(subjMeta, profile)

      const cached = await getFlashcardSetFromCache(board, level, fcSubject, fcTopic, fcCount)
      let parsed
      if (cached?.cards?.length) {
        parsed = cached.cards
      } else {
        const res = await generateFlashcardsChunked(fcSubject, fcTopic, fcCount, user?.uid, { onProgress: (done, total) => setFcProgress({ done, total }) })
        if (res.error) { toast.error(res.error); return }
        parsed = parseFlashcards(res.text || '')
        if (!parsed.length) { toast.error('Could not parse flashcards — try again'); return }
        if (res.partial) {
          // Don't cache a short set under the full-size key; tell the student what they actually got.
          toast('Made ' + parsed.length + ' of ' + fcCount + ' cards' + (res.warning ? ' (' + res.warning + ')' : '') + '.')
        } else {
          saveFlashcardSetToCache(board, level, fcSubject, fcTopic, fcCount, parsed).catch(() => {})
        }
      }
      setStudyAI(true)
      setStudyCards(parsed)
      setStudyTitle(fcSubject + (fcTopic ? ' — ' + fcTopic : ''))
      setStudySubj(fcSubject)
      setStudyTopic(fcTopic)
      await checkAndAwardBadge(user.uid, 'flashcard_gen')
      await autoCompleteQuest(user.uid, 'use_ai')
    } catch (e) {
      toast.error('Generation failed: ' + e.message)
    } finally { setFcLoading(false); setFcProgress(null) }
  }

  async function handleSaveSet({ title, isPublic }) {
    try {
      const savedId = await saveFlashcardSet(user.uid, { title, subject: studySubj, topic: studyTopic, cards: studyCards, isPublic: isPublic && !studyAI, aiGenerated: studyAI, ...myQualificationFor(studySubj, profile) })
      toast.success('Set saved!' + (isPublic && !studyAI ? ' It\'s now public.' : ''))
      setShowSave(false)
      if (savedId) setStudySetId(savedId)      // the session now belongs to the saved set, so Save cannot create a duplicate
      loadMySets()
    } catch (e) { toast.error('Save failed: ' + e.message) }
  }

  async function handleCreateSet({ title, subject, topic, cards, isPublic }) {
    try {
      await saveFlashcardSet(user.uid, { title, subject, topic, cards, isPublic, ...myQualificationFor(subject, profile) })
      toast.success('Set created!')
      setShowCreate(false)
      loadMySets()
      setFlashTab('my-sets')
    } catch (e) { toast.error('Failed: ' + e.message) }
  }

  async function handleDeleteSet(set) {
    if (!confirm('Delete "' + set.title + '"?')) return
    await deleteFlashcardSet(user.uid, set.id, set.isPublic)
    loadMySets()
    toast.success('Set deleted')
  }

  async function handleTogglePublic(set) {
    if (!set.isPublic && set.aiGenerated) { toast.error('AI-generated sets stay private. To share a set, create it yourself.'); return }
    try {
      await updateFlashcardSetVisibility(user.uid, set.id, !set.isPublic)
      toast.success(set.isPublic ? 'Set is now private' : 'Set is now public')
      loadMySets()
    } catch (e) { toast.error(e.message || 'Could not change that set') }
  }

  async function handleEditSet({ title, subject, topic, cards, isPublic }) {
    try {
      await updateFlashcardSet(user.uid, showEdit.id, { title, subject, topic, cards, isPublic })
      toast.success('Set updated!')
      setShowEdit(null)
      loadMySets()
    } catch (e) { toast.error('Update failed: ' + e.message) }
  }

  async function handlePasteImport({ title, subject, cards }) {
    try {
      await saveFlashcardSet(user.uid, { title, subject, topic: '', cards, isPublic: false, ...myQualificationFor(subject, profile) })
      toast.success(cards.length + ' cards saved to My Sets!')
      setShowPaste(false)
      loadMySets()
      setFlashTab('my-sets')
    } catch (e) { toast.error('Import failed: ' + e.message) }
  }

  const [studySetId, setStudySetId] = useState(null)
  const [studyAI, setStudyAI] = useState(false)     // the open set was generated by AI: it stays private

  function studySet(set) {
    setStudyAI(!!set.aiGenerated)
    setStudyCards(set.cards)
    setStudyTitle(set.title)
    setStudySubj(set.subject)
    setStudyTopic(set.topic || '')
    setStudySetId(set.id || null)
  }

  async function handleGenEQ() {
    if (!eqSubject || !eqTopic) { toast.error('Fill in subject and topic'); return }
    setEqLoading(true); setEqResult(''); setEqParsed([]); setEqExpanded(null); setEqAttempts({})
    try {
      const subj = profile?.subjects?.find(s => s.name === eqSubject)
      const board = eqBoard || subj?.board || 'AQA'
      const res = await generatePredictedQuestions(eqSubject, board, eqLevel, eqTopic, eqMarks, eqCount, user?.uid)
      if (res.error) { toast.error(res.error); return }
      const text = res.text || ''
      setEqResult(text)
      const blocks = text.split(/---QUESTION\s*\d+---/i).filter(b => b && b.trim().length > 10)
      setEqParsed(blocks.map((b, i) => ({ id: i, text: b.trim(), marks: (b.match(/\[(\d+)\s*mark/i) || [])[1] || '?' })))
      await autoCompleteQuest(user.uid, 'use_ai')
    } catch (e) { toast.error('Generation failed: ' + e.message) }
    finally { setEqLoading(false) }
  }

  function setEqAttemptAnswer(qId, answer) {
    setEqAttempts(a => ({ ...a, [qId]: { ...(a[qId] || {}), answer } }))
  }

  async function markEqAttempt(qId, questionText, marksTotal) {
    const attempt = eqAttempts[qId]
    if (!attempt?.answer?.trim()) return
    setEqAttempts(a => ({ ...a, [qId]: { ...a[qId], loading: true } }))
    try {
      const subj = profile?.subjects?.find(s => s.name === eqSubject)
      const board = eqBoard || subj?.board || 'AQA'
      const marksNum = parseInt(marksTotal) || undefined
      const res = await markAnswer({
        question: questionText, studentAnswer: attempt.answer, marksAvailable: marksNum || 6,
        markScheme: 'No official mark scheme supplied (AI-generated practice question). Judge against the specification content for this topic and say where you are unsure.',
        markSchemeProvenance: 'none — AI-generated practice question',
        board, qualification: eqLevel, subject: eqSubject,
      }, user?.uid)
      if (res.error) { toast.error(res.error); setEqAttempts(a => ({ ...a, [qId]: { ...a[qId], loading: false } })); return }
      setEqAttempts(a => ({ ...a, [qId]: { ...a[qId], loading: false, marking: res.text || 'Could not mark answer.' } }))
      playOutcome(outcomeFromMarkerText(res.text))      // an AI estimate, so only a clear result (70% up, or under 50%) makes a sound
      await autoCompleteQuest(user.uid, 'use_ai')
    } catch (e) {
      toast.error('Marking failed: ' + e.message)
      setEqAttempts(a => ({ ...a, [qId]: { ...a[qId], loading: false } }))
    }
  }

  // If studying a set
  if (studyCards) return (
    <div className="fade-in">
      <StudySession cards={studyCards} title={studyTitle} subject={studySubj} onClose={() => { setStudyCards(null); setStudySetId(null); setStudyAI(false) }} onSave={() => setShowSave(true)} uid={user?.uid} setId={studySetId} />
      {showSave && <SaveSetModal cards={studyCards} subject={studySubj} topic={studyTopic} aiGenerated={studyAI} onSave={handleSaveSet} onClose={() => setShowSave(false)} />}
    </div>
  )

  const filteredMy = mySets
    .filter(s => !mySearch || s.title?.toLowerCase().includes(mySearch.toLowerCase()) || s.subject?.toLowerCase().includes(mySearch.toLowerCase()) || s.topic?.toLowerCase().includes(mySearch.toLowerCase()))
    .filter(s => !myFcSubjectFilter || s.subject === myFcSubjectFilter)
    .filter(s => {
      if (!myFcBoardFilter && !myFcLevelFilter) return true
      const { board, level } = deriveSetBoardLevel(s, profile)
      if (myFcBoardFilter && canonicalBoard(board) !== canonicalBoard(myFcBoardFilter)) return false
      if (myFcLevelFilter && level !== myFcLevelFilter) return false
      return true
    })
  const filteredPub = pubSets
    .filter(s => !searchQ || s.title?.toLowerCase().includes(searchQ.toLowerCase()) || s.subject?.toLowerCase().includes(searchQ.toLowerCase()))
    .filter(s => pubSource === 'all' ? true : pubSource === 'official' ? isOfficialSet(s) : isCommunitySet(s, user?.uid))
    .filter(s => {
      if (!pubBoardFilter && !pubLevelFilter) return true
      const { board, level } = deriveSetBoardLevel(s, null)
      if (pubBoardFilter && canonicalBoard(board || '') !== canonicalBoard(pubBoardFilter)) return false
      if (pubLevelFilter && level !== pubLevelFilter) return false
      return true
    })

  return (
    <div className="fade-in">
      {showSave   && <SaveSetModal cards={studyCards || []} subject={studySubj} topic={studyTopic} onSave={handleSaveSet} onClose={() => setShowSave(false)} />}
      {showCreate && <CustomSetEditor subjects={subjects} onSave={handleCreateSet} onClose={() => setShowCreate(false)} />}
      {showEdit   && <EditSetModal set={showEdit} subjects={subjects} onSave={handleEditSet} onClose={() => setShowEdit(null)} />}
      {showPaste  && <PasteImportModal subjects={subjects} onImport={handlePasteImport} onClose={() => setShowPaste(false)} />}

      <div className="rf-study-head">
        <div>
          <h2>Study Tools</h2>
          <p className="rf-study-subtitle">Flashcards, exam questions, and answer marking</p>
        </div>
        <SoundToggle />
      </div>

      {(() => {
        const untouched = subjectsNotPracticedThisWeek(mySets, profile)
        if (!untouched.length) return null
        return (
          <div className="card" style={{ marginBottom:16, padding:'10px 14px', display:'flex', alignItems:'center', gap:9, borderColor:'var(--border)' }}>
            <Repeat size={15} color="var(--accent)" />
            <span style={{fontSize:'0.8rem'}}><strong>Not touched this week:</strong> {untouched.slice(0,3).join(', ')}{untouched.length>3 ? ` +${untouched.length-3} more` : ''}.</span>
            <button className="btn btn-secondary btn-sm" style={{marginLeft:'auto'}} onClick={()=>setTab('practice')}>Review now</button>
          </div>
        )
      })()}

      {/* Main tabs */}
      <div className="rf-tabs-scroll">
        <div className="tabs" style={{ marginBottom: 24, padding: 4 }}>
          <button className={'tab' + (tab === 'flashcards' ? ' active' : '')} onClick={() => setTab('flashcards')}><Layers size={15} /> Flashcards</button>
          <button className={'tab' + (tab === 'practice' ? ' active' : '')} onClick={() => setTab('practice')}>
            <Repeat size={15} /> Practice
            {practiceDueCount > 0 && <span className="badge badge-accent" style={{ marginLeft: 6, fontSize: '0.65rem', padding: '1px 6px' }}>{practiceDueCount}</span>}
          </button>
          <button className={'tab' + (tab === 'quiz' ? ' active' : '')} onClick={() => setTab('quiz')}><ListChecks size={15} /> Quiz</button>
          <button className={'tab' + (tab === 'examqs' ? ' active' : '')} onClick={() => setTab('examqs')}><ClipboardList size={15} /> Exam Questions</button>
          <button className={'tab' + (tab === 'marker' ? ' active' : '')} onClick={() => setTab('marker')}><Brain size={15} /> Answer Marker</button>
        </div>
      </div>

      {/* ── FLASHCARDS ── */}
      {tab === 'flashcards' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {[{ k: 'generate', label: 'Generate' }, { k: 'my-sets', label: 'My Sets (' + mySets.length + ')' }, { k: 'public', label: 'Public Sets' }].map(t => (
                <button key={t.k} className={'btn btn-sm ' + (flashTab === t.k ? 'btn-primary' : 'btn-secondary')} onClick={() => setFlashTab(t.k)}>{t.label}</button>
              ))}
            </div>
            {flashTab !== 'my-sets' && <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}><Plus size={14} /> Create set</button>}
            {flashTab !== 'my-sets' && <button className="btn btn-secondary btn-sm" onClick={() => setShowPaste(true)}><ClipboardList size={14}/> Import</button>}
          </div>

          {flashTab === 'generate' && (
            <div className="card" style={{ maxWidth: 560 }}>
              <h4 style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Zap size={18} color="var(--accent-light)" /> Flashcard Generator</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {weakTopics.length > 0 && (
                  <div style={{padding:'10px 12px',border:'1px solid var(--border)',borderRadius:'var(--radius-md)',background:'var(--bg-surface-2)',minWidth:0}}>
                    <div style={{fontSize:'0.75rem',fontWeight:700,marginBottom:6}}>Low-confidence topic</div>
                    <div className="rf-weak-chips">
                      {weakTopics.slice(0,4).map(t => (
                        <button key={t.id || t.subjectId+t.name} className="btn btn-secondary btn-sm rf-weak-chip" onClick={()=>{setFcSubject(t.subjectId);setFcTopic(t.name)}}>
                          {t.subjectId} · {t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div><label className="label">Subject</label>
                  <select className="select" value={fcSubject} onChange={e => setFcSubject(e.target.value)}>
                    <option value="">Select…</option>
                    {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div><label className="label">Topic <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(optional — blank = mixed)</span></label>
                  <input className="input" placeholder="e.g. Organic chemistry, World War One…" value={fcTopic} onChange={e => setFcTopic(e.target.value)} />
                </div>
                <div><label className="label">Number of cards</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {(isPro ? [5, 10, 15, 20, 30, 50] : [5, 10, 15, 20]).map(n => <button key={n} onClick={() => setFcCount(n)} className={'btn btn-sm ' + (fcCount === n ? 'btn-primary' : 'btn-secondary')}>{n}</button>)}
                    {!isPro && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', alignSelf: 'center' }}>Max 20 free · <span style={{ color: 'var(--accent)' }}>Pro: 50+</span></span>}
                  </div>
                </div>
                <button className="btn btn-primary" onClick={handleGenerate} disabled={fcLoading || !fcSubject}>
                  {fcLoading ? (fcProgress ? 'Generating ' + fcProgress.done + ' of ' + fcProgress.total + '...' : 'Generating...') : 'Generate ' + fcCount + ' flashcards'}
                </button>
              </div>
            </div>
          )}

          {flashTab === 'my-sets' && (
            <div>
              {mySets.length > 0 && (
                <div className="rf-config-grid" style={{ marginBottom: 10 }}>
                  <select className="select" value={myFcSubjectFilter} onChange={e => setMyFcSubjectFilter(e.target.value)}>
                    <option value="">All subjects</option>
                    {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select className="select" value={canonicalBoard(myFcBoardFilter)} onChange={e => setMyFcBoardFilter(e.target.value)}>
                    <option value="">All boards</option>
                    <BoardOptions current={myFcBoardFilter} />
                  </select>
                  <select className="select" value={myFcLevelFilter} onChange={e => setMyFcLevelFilter(e.target.value)}>
                    <option value="">All levels</option>
                    {['GCSE','AS-Level','A-Level'].map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <input className="input" placeholder="Search my sets..." value={mySearch}
                  onChange={e => setMySearch(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
                <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}><Plus size={13} /> Create</button>
                <button className="btn btn-secondary btn-sm" onClick={() => setShowPaste(true)}><ClipboardList size={13}/> Import</button>
              </div>
              {setsLoad ? <div className="loading-center"><div className="spinner" /></div>
                : mySets.length > 0 && filteredMy.length === 0 ? (
                  <div className="empty-state">
                    <p>No sets match those filters</p>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setMyFcSubjectFilter(''); setMyFcBoardFilter(''); setMyFcLevelFilter(''); setMySearch('') }}>Clear filters</button>
                  </div>
                ) : filteredMy.length === 0 ? (
                  <EmptyState
                    art="emptyFlashcards"
                    title="No saved sets yet"
                    action={<>
                      <button className="btn btn-primary btn-sm" onClick={() => setFlashTab('generate')}>Generate with AI</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowCreate(true)}>Create manually</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowPaste(true)}><ClipboardList size={13}/> Import</button>
                    </>}
                  />
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>
                    {filteredMy.map(set => (
                      <div key={set.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, overflow: 'hidden' }}>
                            <SubjectTile subject={set.subject} size={32} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 2, overflowWrap: 'anywhere' }}>{set.title}{set.aiGenerated && <span className="badge badge-grey" style={{ marginLeft: 6, fontSize: '0.65rem', verticalAlign: 'middle' }}>AI draft</span>}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{set.subject}{deriveSetBoardLevel(set, null).board ? ' · ' + boardLabel(deriveSetBoardLevel(set, null).board) : ''}{set.topic ? ' · ' + set.topic : ''} · {set.cardCount || set.cards?.length || 0} cards</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                            <ExportButton iconOnly label="Download as PDF" className="btn btn-ghost btn-icon btn-sm" onExport={() => generateFlashcardsPDF(set)} />
                            <button className="btn btn-ghost btn-icon btn-sm" title="Edit set" onClick={() => setShowEdit(set)}><Edit3 size={13} /></button>
                            <button className="btn btn-ghost btn-icon btn-sm" title={!set.isPublic && set.aiGenerated ? 'AI-generated sets stay private' : set.isPublic ? 'Make private' : 'Make public'} disabled={!set.isPublic && !!set.aiGenerated} onClick={() => handleTogglePublic(set)}>
                              {set.isPublic ? <Globe size={13} style={{ color: 'var(--success)' }} /> : <Lock size={13} />}
                            </button>
                            <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDeleteSet(set)}><Trash2 size={13} /></button>
                          </div>
                        </div>
                        {set.isPublic && <span className="badge badge-accent" style={{ alignSelf: 'flex-start', fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Globe size={10}/> Public</span>}
                        <button className="btn btn-primary btn-sm" onClick={() => studySet(set)}>Study this set →</button>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}

          {flashTab === 'public' && (
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                <input className="input" placeholder="Search public sets…" value={searchQ} onChange={e => setSearchQ(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
              </div>
              <div className="rf-config-grid" style={{ marginBottom: 16 }}>
                <select className="select" aria-label="Subject" value={pubSubject}
                  onChange={e => { setPubSubject(e.target.value); setPubLimit(50); loadPublicSets(e.target.value || null, 50) }}>
                  <option value="">All subjects</option>
                  {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  <optgroup label="Other subjects">
                    {[...new Set(['GCSE', 'AS-Level', 'A-Level'].flatMap(l => getSubjectList(l)))]
                      .filter(n => !subjects.includes(n)).sort().map(n => <option key={n} value={n}>{n}</option>)}
                  </optgroup>
                </select>
                <select className="select" aria-label="Source" value={pubSource} onChange={e => setPubSource(e.target.value)}>
                  <option value="all">Official and community</option>
                  <option value="official">Official only (reviewed)</option>
                  <option value="community">Community only</option>
                </select>
                <select className="select" aria-label="Board" value={canonicalBoard(pubBoardFilter)} onChange={e => setPubBoardFilter(e.target.value)}>
                  <option value="">All boards</option>
                  <BoardOptions current={pubBoardFilter} />
                </select>
                <select className="select" aria-label="Level" value={pubLevelFilter} onChange={e => setPubLevelFilter(e.target.value)}>
                  <option value="">All levels</option>
                  {['GCSE','AS-Level','A-Level'].map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              {setsLoad ? <div className="loading-center"><div className="spinner" /></div>
                : filteredPub.length === 0 ? (
                  <EmptyState
                    art="emptyFlashcards"
                    size="sm"
                    as="p"
                    title={pubSets.length === 0 ? (pubSubject ? 'No public sets for this subject yet' : 'No public sets yet — be the first to share one!') : 'No sets match those filters'}
                    action={pubSets.length === 0 ? undefined : (
                      <button className="btn btn-secondary btn-sm" onClick={() => { setPubBoardFilter(''); setPubLevelFilter(''); setPubSource('all'); setSearchQ('') }}>Clear filters</button>
                    )}
                  />
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,280px),1fr))', gap: 12 }}>
                      {filteredPub.map(set => (
                        <div key={set.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 2, overflowWrap: 'anywhere' }}>
                              {set.title} <ProvenanceBadge source={flashcardSetSource(set, user?.uid)} />
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', overflowWrap: 'anywhere' }}>
                              {set.subject}{deriveSetBoardLevel(set, profile).board ? ' · ' + boardLabel(deriveSetBoardLevel(set, profile).board) : ''}{set.topic ? ' · ' + set.topic : ''} · {set.cardCount || set.cards?.length || 0} cards
                              {set.author && <span style={{ marginLeft: 4, fontWeight: 600 }}>{'· ' + set.author}</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => studySet(set)}>Study →</button>
                            <button className="btn btn-secondary btn-sm" title="Save to My Sets"
                              onClick={async () => {
                                try {
                                  const { saveFlashcardSet } = await import('../utils/firestore')
                                  await saveFlashcardSet(user.uid, {
                                    title: set.title + ' (copy)',
                                    subject: set.subject,
                                    topic: set.topic || '',
                                    cards: set.cards || [],
                                    isPublic: false,
                                    ...(set.board && set.level ? { board: set.board, level: set.level } : myQualificationFor(set.subject, profile)),
                                  })
                                  toast.success('Saved to My Sets!')
                                  loadMySets()
                                } catch(e) { toast.error(e.message) }
                              }}>
                              + Save
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {pubSets.length >= pubLimit && (
                      <div style={{ textAlign: 'center', marginTop: 14 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => { const n = pubLimit + 50; setPubLimit(n); loadPublicSets(pubSubject || null, n) }}>Load more</button>
                      </div>
                    )}
                  </>
                )}
            </div>
          )}
        </div>
      )}

      {/* ── PRACTICE (spaced repetition) ── */}
      {tab === 'practice' && (
        <PracticeTab mySets={mySets} uid={user?.uid} />
      )}

      {/* ── QUIZ ── */}
      {tab === 'quiz' && (
        <QuizTab mySets={mySets} uid={user?.uid} profile={profile} onSetsChanged={loadMySets} />
      )}

      {/* ── EXAM QUESTIONS ── */}
      {tab === 'examqs' && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <h4 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ClipboardList size={18} color="var(--accent-light)" /> Practice questions
            </h4>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 8, lineHeight: 1.6 }}>
              Written by AI for practice, in the style of your board. They are not from {eqBoard}, not checked by an examiner and not predictions.
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
              There are no verified {eqBoard} questions here yet.{getPastPaperSourceUrl(eqBoard, eqLevel) && <> For real ones, use the{' '}
              <a href={getPastPaperSourceUrl(eqBoard, eqLevel)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>official {eqBoard} past papers</a>.</>}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 10 }}>
              <div>
                <label className="label">Subject</label>
                <select className="select" value={eqSubject} onChange={e => {
                  setEqSubject(e.target.value)
                  const s = profile?.subjects?.find(x => x.name === e.target.value)
                  if (s?.board) setEqBoard(s.board)
                }}>
                  <option value="">Select…</option>
                  {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Exam board</label>
                <select className="select" value={canonicalBoard(eqBoard)} onChange={e => setEqBoard(e.target.value)}>
                  <BoardOptions current={eqBoard} />
                </select>
              </div>
              <div>
                <label className="label">Level</label>
                <select className="select" value={eqLevel} onChange={e => setEqLevel(e.target.value)}>
                  <option value="GCSE">GCSE</option>
                  <option value="A-Level">A-Level</option>
                  <option value="AS-Level">AS-Level</option>
                </select>
              </div>
              <div>
                <label className="label">Topic</label>
                <input className="input" placeholder="e.g. Photosynthesis" value={eqTopic} onChange={e => setEqTopic(e.target.value)} />
              </div>
              <div>
                <label className="label">Questions</label>
                <select className="select" value={eqCount} onChange={e => setEqCount(Number(e.target.value))}>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Total marks</label>
                <select className="select" value={eqMarks} onChange={e => setEqMarks(Number(e.target.value))}>
                  {[6,10,12,15,20,25,30,40,50].map(m => <option key={m} value={m}>{m} marks</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" style={{ marginTop: 14 }}
              onClick={handleGenEQ} disabled={eqLoading || !eqSubject || !eqTopic}>
              {eqLoading ? 'Writing...' : 'Write ' + eqCount + ' practice question' + (eqCount > 1 ? 's' : '') + ' (' + eqMarks + ' marks)'}
            </button>
          </div>

          {eqLoading && (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
              <div className="spinner" style={{ margin: '0 auto 16px' }} />
              <p style={{ fontWeight: 600, marginBottom: 4 }}>Writing practice questions...</p>
              <p style={{ fontSize: '0.8rem' }}>On {eqTopic}</p>
            </div>
          )}

          {eqParsed.length > 0 && !eqLoading && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h4 style={{ marginBottom: 2 }}>{eqParsed.length} AI practice question{eqParsed.length !== 1 ? 's' : ''}</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                    {eqBoard} {eqLevel} {eqSubject}, {eqTopic}. Written by AI, not from the exam board.
                  </p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard.writeText(eqResult); toast.success('Copied') }}>
                  <Copy size={13} /> Copy all
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {eqParsed.map((q, i) => {
                  const isOpen  = eqExpanded === i
                  const msIdx   = q.text.search(/MARK SCHEME:/i)
                  const tipIdx  = q.text.search(/EXAMINER TIP:/i)
                  const qText   = msIdx > 0 ? q.text.slice(0, msIdx).trim() : q.text
                  const msText  = msIdx > 0 ? (tipIdx > msIdx ? q.text.slice(msIdx, tipIdx).trim() : q.text.slice(msIdx).trim()) : null
                  const tipText = tipIdx > 0 ? q.text.slice(tipIdx).trim() : null
                  const attempt = eqAttempts[q.id] || {}
                  return (
                    <div key={q.id} className="card rf-eq-card">
                      <div className={`rf-eq-head${isOpen ? ' is-open' : ''}`} onClick={() => setEqExpanded(isOpen ? null : i)}>
                        <div className="rf-eq-num">{i + 1}</div>
                        <div style={{ flex: 1 }}>
                          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Question {i + 1}</span>
                          {q.marks !== '?' && (
                            <span className="badge badge-accent" style={{ marginLeft: 8, fontSize: '0.72rem' }}>
                              [{q.marks} mark{q.marks !== '1' ? 's' : ''}]
                            </span>
                          )}
                          {attempt.marking && <CheckCircle2 size={14} style={{ marginLeft: 8, color: 'var(--success)', verticalAlign: -2 }} />}
                        </div>
                        <ChevronDown size={16} style={{ color: 'var(--text-muted)', flexShrink: 0,
                          transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                      </div>
                      {isOpen && (
                        <div className="rf-eq-body">
                          <div className="rf-eq-question-box">
                            <div className="rf-eq-section-label" style={{ color: 'var(--accent-light)' }}>Question</div>
                            <AIOutput text={qText} compact />
                          </div>

                          {/* Attempt it yourself before checking the mark scheme */}
                          <div className="rf-eq-attempt-box">
                            <div className="rf-eq-section-label" style={{ color: 'var(--text-muted)' }}>Your answer</div>
                            <AutoFormatTextarea className="textarea" style={{ minHeight: 70, fontSize: '0.85rem' }}
                              placeholder="Try answering before you check the mark scheme…"
                              value={attempt.answer || ''}
                              onValueChange={v => setEqAttemptAnswer(q.id, v)}
                              ref={el => { eqAnswerRefs.current[q.id] = el }} />
                            <MathSymbolToolbar fieldRef={{ current: eqAnswerRefs.current[q.id] }} value={attempt.answer || ''} onChange={v => setEqAttemptAnswer(q.id, v)} />
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                              <button className="btn btn-secondary btn-sm"
                                onClick={() => markEqAttempt(q.id, qText, q.marks)}
                                disabled={!attempt.answer?.trim() || attempt.loading}>
                                <Edit3 size={13} /> {attempt.loading ? 'Marking…' : 'Mark my answer'}
                              </button>
                            </div>
                            {attempt.marking && (
                              <div className="rf-eq-mark-result">
                                <AIOutput text={attempt.marking} label="Your marked answer" compact />
                              </div>
                            )}
                          </div>

                          {msText && <ExamMarkScheme text={msText} />}
                          {tipText && (
                            <div className="rf-eq-tip-box">
                              <div className="rf-eq-section-label" style={{ color: 'var(--warning)', marginBottom: 6 }}>
                                Tip
                              </div>
                              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                                {tipText.replace(/^EXAMINER TIP:\s*/i, '')}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 12, lineHeight: 1.6 }}>
                AI-generated in {eqBoard} {eqLevel} style. Cross-reference with official past papers from your exam board.
              </p>
            </div>
          )}

          {!eqResult && !eqLoading && (
            <EmptyState
              art="emptyPapers"
              title="Write practice questions"
              body="Select your subject, board, and topic above. Try answering each one yourself, then reveal the mark scheme when you're ready."
            />
          )}
        </div>
      )}

      {/* ── ANSWER MARKER ── */}
      {tab === 'marker' && (
        <AnswerMarkerTab subjects={subjects} profile={profile} uid={user?.uid} />
      )}
    </div>
  )
}
