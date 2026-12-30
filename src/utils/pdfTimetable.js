// src/utils/pdfTimetable.js
// The revision timetable as a PDF: coming exams, then the next four weeks with every session listed.
import { createFlow, loadPdfKit, longDate, mediumDate, shortDate, dayDate, COLOURS } from './pdfTheme'
import { toLocalDateStr, parseLocalDate, addLocalDays, diffLocalDays, localWeekStartStr } from './localDate'
import { sessionMinutes } from './sessionTime'
import { resolveTargetGrade } from './gradeTargets'
import { getSubjectQualification } from '../data/subjects'

const pad = (n) => String(n).padStart(2, '0')

// Saved sessions carry a local date and start time; some older ones only a timestamp.
export function sessionWhen(session) {
  let date = parseLocalDate(session?.date) ? String(session.date).slice(0, 10) : null
  let start = typeof session?.start === 'string' ? session.start : ''
  if ((!date || !start) && session?.startTime) {
    const d = new Date(session.startTime)
    if (!Number.isNaN(d.getTime())) {
      if (!date) date = toLocalDateStr(d)
      if (!start) start = `${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
  }
  return { date, start }
}

export function sessionLabel(session) {
  const base = String(session?.title || [session?.subject, session?.topic].filter(Boolean).join(' — ') || session?.type || 'Study session')
  return session?.focusTopic && !base.includes(session.focusTopic) ? `${base}: ${session.focusTopic}` : base
}

// Exams still to come (today included), soonest first. Unreadable dates are left out rather than guessed.
export function upcomingExams(examDates, todayStr) {
  return (examDates || [])
    .filter((e) => e && parseLocalDate(e.examDate))
    .map((e) => ({ ...e, days: diffLocalDays(todayStr, e.examDate) }))
    .filter((e) => e.days >= 0)
    .sort((a, b) => a.days - b.days)
}

// The target saved with the exam date, otherwise the subject's own target. Never a made-up one.
function examTarget(exam, profile) {
  const subject = (profile?.subjects || []).find((s) => s.name === exam.subject && (!exam.qualification || getSubjectQualification(s, profile) === exam.qualification))
  const own = { name: exam.subject, qualification: exam.qualification || subject?.qualification, tier: exam.tier || subject?.tier, targetGrade: exam.targetGrade }
  return resolveTargetGrade(own, profile) || (subject && resolveTargetGrade(subject, profile)) || 'Not set'
}

export function examTable(flow, exams, profile) {
  flow.table({
    head: ['Subject', 'Paper', 'Date', 'In', 'Target'],
    body: exams.map((e) => [
      e.board ? `${e.subject} (${e.board})` : e.subject,
      [e.paper ? `Paper ${e.paper}` : 'Paper', e.paperName].filter(Boolean).join(', '),
      mediumDate(parseLocalDate(e.examDate)),
      e.days === 0 ? 'Today' : e.days === 1 ? '1 day' : `${e.days} days`,
      examTarget(e, profile),
    ]),
    columnStyles: { 0: { cellWidth: 48 }, 2: { cellWidth: 28 }, 3: { cellWidth: 20 }, 4: { cellWidth: 18 } },
    didParseCell: (d) => {
      if (d.section !== 'body' || d.column.index !== 3) return
      const days = exams[d.row.index].days
      d.cell.styles.textColor = days <= 7 ? COLOURS.bad : days <= 14 ? COLOURS.warn : COLOURS.good
      d.cell.styles.fontStyle = 'bold'
    },
  })
}

export function buildTimetablePdf(doc, autoTable, { profile, sessions, examDates, now = new Date() }) {
  const flow = createFlow(doc, autoTable)
  const todayStr = toLocalDateStr(now)
  const muted = { colour: COLOURS.muted }
  flow.brand('Revision timetable', `Prepared for ${profile?.displayName || 'a RevisionFlow student'} on ${longDate(now)}.`)

  const exams = upcomingExams(examDates, todayStr)
  flow.heading('Coming exams')
  if (exams.length) examTable(flow, exams, profile)
  else flow.paragraph('No coming exam dates are saved.', muted)

  const weekStart = localWeekStartStr(now)
  const lastDay = toLocalDateStr(addLocalDays(weekStart, 27))
  const planned = (sessions || [])
    .filter((s) => s && !s.isTask)
    .map((session) => ({ session, ...sessionWhen(session) }))
    .filter((x) => x.date && x.date >= weekStart)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))

  for (let week = 0; week < 4; week++) {
    const rows = [], marks = []
    let count = 0
    for (let i = 0; i < 7; i++) {
      const day = addLocalDays(weekStart, week * 7 + i)
      const key = toLocalDateStr(day)
      const list = planned.filter((x) => x.date === key)
      count += list.length
      if (!list.length) { rows.push([dayDate(day), '', 'Nothing planned', '', '']); marks.push('quiet') }
      list.forEach(({ session, start }, n) => {
        const minutes = sessionMinutes(session)
        rows.push([n ? '' : dayDate(day), start, sessionLabel(session) + (session.completed ? ' (done)' : ''), session.type || '', minutes ? String(minutes) : ''])
        marks.push(session.completed ? 'quiet' : '')
      })
    }
    flow.heading(`Week of ${shortDate(addLocalDays(weekStart, week * 7))} to ${mediumDate(addLocalDays(weekStart, week * 7 + 6))}`, 45)
    if (!count) { flow.paragraph('Nothing planned this week.', muted); continue }
    flow.table({
      head: ['Day', 'Start', 'Session', 'Type', 'Minutes'],
      body: rows,
      columnStyles: { 0: { cellWidth: 24, fontStyle: 'bold' }, 1: { cellWidth: 15 }, 3: { cellWidth: 34 }, 4: { cellWidth: 18, halign: 'right' } },
      didParseCell: (d) => { if (d.section === 'body' && marks[d.row.index] === 'quiet') d.cell.styles.textColor = COLOURS.muted },
    })
  }

  const later = planned.filter((x) => x.date > lastDay).length
  if (later) flow.paragraph(`${later} more session${later === 1 ? ' is' : 's are'} planned after ${mediumDate(addLocalDays(weekStart, 27))}.`, muted)
  flow.finish('Check exam dates against the timetable from your school or exam centre.')
  return `revision-timetable-${todayStr}.pdf`
}

export async function generateTimetablePDF(profile, sessions, examDates) {
  const { doc, autoTable } = await loadPdfKit()
  const name = buildTimetablePdf(doc, autoTable, { profile, sessions, examDates })
  doc.save(name)
  return name
}
