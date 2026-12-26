// src/utils/reschedule.js
// Plans where missed sessions could go: free time in the next two weeks, inside the student's own study hours. It only
// plans, nothing is saved here. Completed sessions are never touched and nothing is deleted.
import { getBaseWindows } from './scheduler'
import { toLocalDateStr, addLocalDays } from './localDate'

export const LOOK_BACK_DAYS = 14
export const LOOK_AHEAD_DAYS = 14
const GAP = 10 // minutes between sessions

// Used when the student has not saved study hours: the same hours the generator starts from.
const DEFAULT_HOURS = Object.fromEntries(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) =>
  [d, { enabled: d !== 'Sunday', ranges: [{ start: d === 'Wednesday' ? '16:00' : d === 'Saturday' ? '12:00' : '17:00', end: '21:00' }] }]))

const toMinutes = (clock) => { const m = /^(\d{1,2}):(\d{2})$/.exec(clock || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null }
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function missedSessions(sessions, now = new Date()) {
  const today = toLocalDateStr(now)
  const since = toLocalDateStr(addLocalDays(today, -LOOK_BACK_DAYS))
  return (sessions || []).filter((s) => s && !s.isTask && s.source === 'generated' && !s.completed && s.date >= since && s.date < today)
}

export function planReschedule({ sessions, availability, examDates = [], now = new Date(), maxPerDay = 4 }) {
  const today = toLocalDateStr(now)
  const examDay = (subject) => (examDates || []).filter((e) => e.subject === subject && e.examDate >= today).map((e) => e.examDate).sort()[0] || '9999-99-99'
  // the soonest exam first, then the oldest miss
  const queue = missedSessions(sessions, now).sort((a, b) =>
    examDay(a.subject).localeCompare(examDay(b.subject)) || a.date.localeCompare(b.date) || String(a.start).localeCompare(String(b.start)))

  const busy = new Map()
  const count = new Map()
  const take = (day, from, to) => { busy.set(day, [...(busy.get(day) || []), [from, to]].sort((a, b) => a[0] - b[0])) }
  for (const s of sessions || []) {
    if (!s || s.isTask || !(s.date >= today)) continue
    count.set(s.date, (count.get(s.date) || 0) + 1)
    const from = toMinutes(s.start)
    if (from != null) take(s.date, from, from + (Number(s.duration) || 30))
  }

  const soonestToday = Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 5) * 5
  const moves = []
  const unplaced = []
  for (const session of queue) {
    const duration = Number(session.duration) || 30
    const deadline = examDay(session.subject) // never on or after that subject's exam
    let to = null
    for (let i = 0; i < LOOK_AHEAD_DAYS && !to; i++) {
      const date = addLocalDays(today, i)
      const day = toLocalDateStr(date)
      if (day >= deadline) break
      if ((count.get(day) || 0) >= maxPerDay) continue
      for (const window of getBaseWindows(date, availability || DEFAULT_HOURS, false)) {
        let start = Math.max(window.start, i === 0 ? soonestToday : 0)
        for (const [from, end] of busy.get(day) || []) {
          if (start + duration + GAP <= from) break
          if (start < end + GAP) start = end + GAP
        }
        if (start + duration > window.end) continue
        const at = (m) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(m / 60), m % 60).toISOString()
        to = { date: day, start: clock(start), end: clock(start + duration), startTime: at(start), endTime: at(start + duration) }
        take(day, start, start + duration)
        count.set(day, (count.get(day) || 0) + 1)
        break
      }
    }
    if (to) moves.push({ id: session._docId || session.id, session, to })
    else unplaced.push(session)
  }
  return { moves, unplaced }
}
