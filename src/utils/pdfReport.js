// src/utils/pdfReport.js
// The progress report for a parent or teacher: the student's own entries and logged work, with estimates labelled as estimates.
import { createFlow, loadPdfKit, longDate, mediumDate, pdfText, COLOURS } from './pdfTheme'
import { upcomingExams, examTable, sessionWhen } from './pdfTimetable'
import { toLocalDateStr, parseLocalDate, addLocalDays, diffLocalDays } from './localDate'
import { filterToCurrentSubjectInstance, isCurrentSubjectInstance } from './subjectKey'
import { filterTopicsByOptions } from './courseOptionsCore'
import { resolveTargetGrade } from './gradeTargets'
import { computeSubjectPredictions } from './gradeInsights'
import { boundarySourceOf } from './attemptGrade'
import { paperPromptText } from './attemptText'
import { sessionMinutes } from './sessionTime'
import { getSubjectQualification } from '../data/subjects'

const muted = { colour: COLOURS.muted }
const small = { size: 8, colour: COLOURS.muted }
const subjectOf = (record) => record.subjectId || record.subject

const attemptDay = (a) => (parseLocalDate(a.attemptDate) ? String(a.attemptDate).slice(0, 10)
  : a.createdAt?.seconds ? toLocalDateStr(new Date(a.createdAt.seconds * 1000)) : '')

// A grade not worked out from that paper's own boundaries: another year's (chosen or substituted), or the student's figures.
export function isEstimatedGrade(a) {
  if (boundarySourceOf(a) !== 'official') return true
  const p = a.gradeProvenance
  return !!(p && p.sourceYear && p.requestedYear && p.sourceYear !== p.requestedYear)
}
const gradeCell = (a) => (a.grade ? `${a.grade}${isEstimatedGrade(a) ? ' *' : ''}` : '-')

// The streak as it stands today: more than two days without activity has ended it (one missed day can still be frozen).
export function liveStreak(profile, now) {
  const streak = Number(profile?.streak) || 0
  const last = profile?.lastActivityDate ? new Date(profile.lastActivityDate) : null
  return last && !Number.isNaN(last.getTime()) && diffLocalDays(last, now) > 2 ? 0 : streak
}

const minutesText = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`)

export function buildProgressReportPdf(doc, autoTable, { profile, paperAttempts, topics, mistakes, examDates, sessions, quizResults, now = new Date() }) {
  const flow = createFlow(doc, autoTable)
  const todayStr = toLocalDateStr(now)
  const subjects = (profile?.subjects || []).filter((s) => s?.name)
  const names = new Set(subjects.map((s) => s.name))

  // Only the current qualification, board and tier of each subject, and only the course options the student takes.
  const attempts = filterToCurrentSubjectInstance(paperAttempts || [], profile)
    .sort((a, b) => attemptDay(b).localeCompare(attemptDay(a)) || (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
  const current = filterTopicsByOptions(filterToCurrentSubjectInstance(topics || [], profile), profile)
  const rated = current.filter((t) => Number(t.confidence) > 0)
  const quizzes = filterToCurrentSubjectInstance(quizResults || [], profile)
  const predictions = computeSubjectPredictions(current, attempts, quizzes, profile, {
    sessions: Array.isArray(sessions) ? filterToCurrentSubjectInstance(sessions, profile) : undefined,
    examDates: examDates || [],
    now,
  })
  const estimates = new Map(predictions.map((p) => [p.subject, p]))
  const exams = upcomingExams(examDates, todayStr)

  flow.brand('Progress report', `${profile?.displayName || 'RevisionFlow student'}, ${longDate(now)}. Prepared from the work logged in RevisionFlow.`)
  flow.facts([
    { value: subjects.length, label: subjects.length === 1 ? 'subject' : 'subjects' },
    { value: attempts.length, label: attempts.length === 1 ? 'past paper logged' : 'past papers logged' },
    { value: `${rated.length} of ${current.length}`, label: 'topics rated' },
    exams.length
      ? { value: exams[0].days === 0 ? 'Today' : exams[0].days === 1 ? '1 day' : `${exams[0].days} days`, label: 'to the next exam' }
      : { value: 'None', label: 'coming exams saved' },
  ])

  flow.heading('Subjects and grades')
  if (subjects.length) {
    flow.table({
      head: ['Subject', 'Started', 'Now', 'Target', 'Estimate from work'],
      body: subjects.map((s) => {
        const p = estimates.get(s.name)
        const course = [getSubjectQualification(s, profile), s.board, s.tier && s.tier !== 'N/A' ? s.tier : ''].filter(Boolean).join(' ')
        return [
          `${s.name}\n${course}`,
          profile?.startingGrades?.[s.name] || 'Not given',
          s.currentGrade || 'Not given',
          resolveTargetGrade(s, profile) || 'Not set',
          p ? `Grade ${p.grade}${p.range.low !== p.range.high ? `, likely between ${p.range.low} and ${p.range.high}` : ''}\n${p.evidenceSummary}` : 'No quiz or paper results yet',
        ]
      }),
      columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 20 }, 2: { cellWidth: 18 }, 3: { cellWidth: 18 } },
    })
    flow.paragraph('Started, now and target are the student’s own entries. Estimates use general percentage bands; real grade boundaries differ for every paper.', small)
  } else flow.paragraph('No subjects are set up yet.', muted)

  flow.heading('Coming exams')
  if (exams.length) {
    examTable(flow, exams.slice(0, 12), profile)
    if (exams.length > 12) flow.paragraph(`${exams.length - 12} later exams are not listed.`, muted)
  } else flow.paragraph('No coming exam dates are saved.', muted)

  flow.heading('Past papers', 45)
  if (!attempts.length) flow.paragraph('No past papers logged for the current subjects yet.', muted)
  else {
    flow.table({
      head: ['Subject', 'Papers', 'Average', 'Best', 'Latest grade'],
      body: [...new Set(attempts.map((a) => a.subject))].map((name) => {
        const list = attempts.filter((a) => a.subject === name)
        const marks = list.filter((a) => a.percentage != null && Number.isFinite(Number(a.percentage))).map((a) => Number(a.percentage))
        return [name, list.length,
          marks.length ? `${Math.round(marks.reduce((sum, v) => sum + v, 0) / marks.length)}%` : '-',
          marks.length ? `${Math.round(Math.max(...marks))}%` : '-',
          gradeCell(list[0])]
      }),
      columnStyles: { 0: { cellWidth: 70 } },
    })
    const recent = attempts.slice(0, 10)
    flow.paragraph(recent.length === attempts.length ? 'Every paper logged, newest first.' : `The last ${recent.length} papers logged, newest first.`, muted)
    flow.table({
      head: ['Date', 'Subject', 'Paper', 'Score', '%', 'Grade'],
      body: recent.map((a) => {
        const day = attemptDay(a)
        return [
          day ? mediumDate(parseLocalDate(day)) : '-',
          a.subject,
          paperPromptText(a) || '-',
          a.score != null && a.maxMarks != null ? `${a.score} / ${a.maxMarks}` : '-',
          a.percentage != null ? `${Math.round(a.percentage)}%` : '-',
          gradeCell(a),
        ]
      }),
      columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 40 }, 3: { cellWidth: 22 }, 4: { cellWidth: 15 }, 5: { cellWidth: 17 } },
    })
    if (attempts.some(isEstimatedGrade)) flow.paragraph('* Worked out with another year’s boundaries or figures the student entered, not that paper’s own.', small)
  }

  flow.heading('Topic confidence', 45)
  if (!current.length) flow.paragraph('No topics saved yet.', muted)
  else {
    const topicSubjects = [...new Set(current.map(subjectOf).filter(Boolean))]
    flow.table({
      head: ['Subject', 'Not rated', '1', '2', '3', '4', '5'],
      body: topicSubjects.map((name) => {
        const list = current.filter((t) => subjectOf(t) === name)
        return [name, list.filter((t) => !(Number(t.confidence) > 0)).length, ...[1, 2, 3, 4, 5].map((c) => list.filter((t) => Number(t.confidence) === c).length)]
      }),
      columnStyles: { 0: { cellWidth: 68 }, 1: { cellWidth: 24, halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    })
    flow.paragraph('Each column counts topics by the student’s own rating, from 1 (least confident) to 5 (most). Unrated topics are not a score.', small)
    const weakest = topicSubjects.flatMap((name) => current
      .filter((t) => subjectOf(t) === name && Number(t.confidence) > 0 && Number(t.confidence) <= 2)
      .sort((a, b) => a.confidence - b.confidence)
      .slice(0, 5))
    if (weakest.length) {
      flow.heading('Topics rated 1 or 2')
      flow.table({
        head: ['Subject', 'Topic', 'Rating'],
        body: weakest.map((t) => [subjectOf(t), t.name, t.confidence]),
        columnStyles: { 0: { cellWidth: 50 }, 2: { cellWidth: 18, halign: 'right' } },
      })
    }
  }

  // Older mistakes carry no course details, so they are kept when the subject is still one of the student's.
  const logged = (mistakes || []).filter((m) => m && !m.archived &&
    (m.qualification || m.subjectKey ? isCurrentSubjectInstance(m, profile) : names.has(m.subject)))
  if (logged.length) {
    flow.heading('Mistake log')
    flow.table({
      head: ['Subject', 'Logged', 'Still open', 'Resolved'],
      body: [...new Set(logged.map((m) => m.subject))].map((name) => {
        const list = logged.filter((m) => m.subject === name)
        const open = list.filter((m) => !m.resolved).length
        return [name, list.length, open, list.length - open]
      }),
      columnStyles: { 0: { cellWidth: 80 } },
    })
  }

  if (Array.isArray(sessions)) {
    const from = toLocalDateStr(addLocalDays(todayStr, -27))
    const done = sessions.filter((s) => s && !s.isTask && s.completed)
      .map((s) => ({ s, date: sessionWhen(s).date }))
      .filter((x) => x.date && x.date >= from && x.date <= todayStr)
    const days = new Set(done.map((x) => x.date)).size
    flow.heading('Study in the last four weeks', 40)
    flow.facts([
      { value: done.length, label: done.length === 1 ? 'session completed' : 'sessions completed' },
      { value: minutesText(done.reduce((sum, x) => sum + sessionMinutes(x.s), 0)), label: 'time studied' },
      { value: days, label: days === 1 ? 'day with a session' : 'days with a session' },
      { value: liveStreak(profile, now), label: 'day streak now' },
    ])
    flow.paragraph('Time is what the timer measured where it was used, otherwise the planned length of the session.', small)
  }

  flow.finish('Grades shown are estimates from logged work, not official results.')
  const who = pdfText(profile?.displayName).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'Student'
  return `RevisionFlow_Report_${who}_${todayStr}.pdf`
}

// extra (optional): { sessions, quizResults } — adds the study section and lets the estimates use quiz results.
export async function generateProgressReport(profile, paperAttempts, topics, mistakes, examDates, extra = {}) {
  const { doc, autoTable } = await loadPdfKit()
  const name = buildProgressReportPdf(doc, autoTable, { profile, paperAttempts, topics, mistakes, examDates, sessions: extra.sessions, quizResults: extra.quizResults })
  doc.save(name)
  return name
}
