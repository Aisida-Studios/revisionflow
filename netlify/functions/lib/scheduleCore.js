// netlify/functions/lib/scheduleCore.js
// Checks what /api/schedule is asked to save. Only these fields are kept; 'source' and 'completed' are set here, never taken
// from the request.
const MAX_SESSIONS = 1500
const PLAN_ID = /^[A-Za-z0-9_-]{8,40}$/
const TEXT = { id: 80, type: 40, title: 200, focusTopic: 200, board: 60, qualification: 40, tier: 40, subjectKey: 200, startTime: 40, endTime: 40 }

function isDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

// Returns the document to store, or null when the session cannot be trusted.
function cleanSession(raw) {
  if (!raw || typeof raw !== 'object') return null
  const subject = typeof raw.subject === 'string' ? raw.subject.trim() : ''
  if (!subject || subject.length > 120 || !isDay(raw.date)) return null
  const duration = Math.round(Number(raw.duration))
  if (!(duration >= 1 && duration <= 600)) return null
  const out = { subject, date: raw.date, duration, source: 'generated', completed: false }
  for (const [key, max] of Object.entries(TEXT)) {
    const v = raw[key]
    if (v == null || v === '') continue
    if (typeof v !== 'string') return null
    out[key] = v.slice(0, max) // an over-long title must not stop the whole timetable saving
  }
  for (const key of ['start', 'end']) {
    if (raw[key] == null || raw[key] === '') continue
    if (typeof raw[key] !== 'string' || !/^([01]?\d|2[0-4]):[0-5]\d$/.test(raw[key])) return null
    out[key] = raw[key]
  }
  if (raw.paper != null && raw.paper !== '') {
    if (!['string', 'number'].includes(typeof raw.paper) || String(raw.paper).length > 60) return null
    out.paper = raw.paper
  }
  for (const key of ['isEmergency', 'viaFreePeriod']) if (raw[key] != null) out[key] = raw[key] === true
  return out
}

// replace: null, or { from, to } — the generated, unfinished sessions in that range are removed.
function readRequest(body) {
  const { planId, sessions, replace = null } = body || {}
  if (typeof planId !== 'string' || !PLAN_ID.test(planId)) return { error: 'This timetable could not be identified. Generate it again.' }
  if (!Array.isArray(sessions) || sessions.length < 1 || sessions.length > MAX_SESSIONS) return { error: `A timetable needs between 1 and ${MAX_SESSIONS} sessions.` }
  const cleaned = sessions.map(cleanSession)
  if (cleaned.includes(null)) return { error: 'One of the sessions could not be saved. Generate the timetable again.' }
  if (replace !== null && !(replace && isDay(replace.from) && isDay(replace.to) && replace.from <= replace.to)) return { error: 'The dates to replace are not valid.' }
  return { planId, sessions: cleaned, replace }
}

module.exports = { MAX_SESSIONS, PLAN_ID, isDay, cleanSession, readRequest }
