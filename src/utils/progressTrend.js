// src/utils/progressTrend.js
// Study time and paper scores over a chosen period, by week or month, and the same figures for the period before it.
import { recordDay } from './analyticsWindow'
import { toLocalDateStr, parseLocalDate, addLocalDays, diffLocalDays, localWeekStartStr } from './localDate'
import { sessionMinutes } from './sessionTime'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const keyFor = (day, unit) => (unit === 'month' ? day.slice(0, 7) : localWeekStartStr(parseLocalDate(day)))
const labelFor = (key, unit) => {
  const d = parseLocalDate(unit === 'month' ? `${key}-01` : key)
  return unit === 'month' ? `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` : `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
const hasScore = (a) => a.percentage != null && Number.isFinite(Number(a.percentage))
const mean = (numbers) => (numbers.length ? Math.round(numbers.reduce((sum, v) => sum + v, 0) / numbers.length) : null)

// sessions: completed ones; attempts: past papers. from and to are local 'YYYY-MM-DD', both included.
function within(records, from, to, subject) {
  return (records || [])
    .map((r) => ({ r, day: recordDay(r) }))
    .filter(({ r, day }) => day && day >= from && day <= to && r.subject && (!subject || r.subject === subject))
}

export function buildTrend({ sessions, attempts, from, to, unit = 'week', subject = '' }) {
  const keys = []
  let cursor = parseLocalDate(keyFor(from, unit) + (unit === 'month' ? '-01' : ''))
  while (toLocalDateStr(cursor) <= to) {
    keys.push(unit === 'month' ? toLocalDateStr(cursor).slice(0, 7) : toLocalDateStr(cursor))
    cursor = unit === 'month' ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1) : addLocalDays(cursor, 7)
  }
  const minutes = new Map(keys.map((k) => [k, {}]))
  const scores = new Map(keys.map((k) => [k, {}]))
  const studied = new Set(), sat = new Set()
  for (const { r, day } of within(sessions, from, to, subject)) {
    const m = sessionMinutes(r)
    if (!m) continue
    const bucket = minutes.get(keyFor(day, unit))
    bucket[r.subject] = (bucket[r.subject] || 0) + m
    studied.add(r.subject)
  }
  for (const { r, day } of within(attempts, from, to, subject)) {
    if (!hasScore(r)) continue
    const bucket = scores.get(keyFor(day, unit));
    (bucket[r.subject] = bucket[r.subject] || []).push(Number(r.percentage))
    sat.add(r.subject)
  }
  return {
    study: keys.map((k) => ({ label: labelFor(k, unit), ...Object.fromEntries(Object.entries(minutes.get(k)).map(([s, m]) => [s, Math.round(m / 6) / 10])) })),
    papers: keys.map((k) => ({ label: labelFor(k, unit), ...Object.fromEntries(Object.entries(scores.get(k)).map(([s, list]) => [s, mean(list)])) })),
    studySubjects: [...studied].sort((a, b) => a.localeCompare(b)),
    paperSubjects: [...sat].sort((a, b) => a.localeCompare(b)),
  }
}

// This period against the same number of days just before it.
export function comparePeriods({ sessions, attempts, from, to, subject = '' }) {
  const length = diffLocalDays(from, to) + 1
  const previousFrom = toLocalDateStr(addLocalDays(from, -length))
  const previousTo = toLocalDateStr(addLocalDays(from, -1))
  const measure = (a, b) => {
    const done = within(sessions, a, b, subject)
    const papers = within(attempts, a, b, subject).filter(({ r }) => hasScore(r))
    return {
      minutes: done.reduce((sum, { r }) => sum + sessionMinutes(r), 0),
      sessions: done.length,
      days: new Set(done.map((x) => x.day)).size,
      papers: papers.length,
      average: mean(papers.map(({ r }) => Number(r.percentage))),
    }
  }
  return { current: measure(from, to), previous: measure(previousFrom, previousTo), previousFrom }
}
