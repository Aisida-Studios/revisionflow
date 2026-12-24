// src/utils/readiness.js
// Exam readiness: a plain status per subject with the facts behind it. It is worked out from recent papers against the
// student's own target, the topics they have rated, days to the exam and study in the last two weeks. Pure, no AI.
// An unrated topic is never treated as a score, and a target grade is never made up.
import { getGradeOptions, getSubjectQualification } from '../data/subjects'
import { resolveTargetGrade } from './gradeTargets'
import { filterToCurrentSubjectInstance } from './subjectKey'
import { filterTopicsByOptions } from './courseOptionsCore'
import { recordDay } from './analyticsWindow'
import { toLocalDateStr, parseLocalDate, addLocalDays, diffLocalDays } from './localDate'
import { sessionMinutes } from './sessionTime'

export const STATUSES = {
  'on-track': { label: 'On track', tone: 'good', order: 3 },
  nearly: { label: 'Nearly there', tone: 'warn', order: 1 },
  work: { label: 'Needs work', tone: 'bad', order: 0 },
  unknown: { label: 'Not enough to say yet', tone: 'quiet', order: 2 },
}
const oneDown = { 'on-track': 'nearly', nearly: 'work' }

// Position on the subject's grade scale, 0 = best. A Combined Science paper can carry a single digit.
export function gradeRank(scale, grade) {
  const g = String(grade || '').trim()
  if (!g) return null
  let i = scale.indexOf(g)
  if (i < 0 && /^\d$/.test(g)) i = scale.indexOf(`${g}-${g}`)
  return i < 0 ? null : i
}

const minutesText = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`)
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function buildReadiness({ profile, topics = [], attempts = [], sessions = [], now = new Date() }) {
  const today = toLocalDateStr(now)
  const twoWeeksAgo = toLocalDateStr(addLocalDays(today, -13))
  const current = filterTopicsByOptions(filterToCurrentSubjectInstance(topics, profile), profile)

  return (profile?.subjects || []).filter((s) => s?.name).map((subject) => {
    const name = subject.name
    const qualification = getSubjectQualification(subject, profile)
    const sameCourse = (r) => !r.qualification || r.qualification === qualification

    const list = current.filter((t) => (t.subjectId || t.subject) === name && sameCourse(t))
    const rated = list.filter((t) => Number(t.confidence) > 0)
    const secure = rated.filter((t) => Number(t.confidence) >= 4).length
    const weak = rated.filter((t) => Number(t.confidence) <= 2).sort((a, b) => a.confidence - b.confidence || String(a.name).localeCompare(String(b.name)))

    const scale = getGradeOptions(name, qualification, subject.tier)
    const target = resolveTargetGrade(subject, profile)
    const papers = attempts.filter((a) => a.subject === name && sameCourse(a) && gradeRank(scale, a.grade) != null)
      .sort((a, b) => String(recordDay(b)).localeCompare(String(recordDay(a))))
      .slice(0, 3)
    const targetRank = target ? gradeRank(scale, target) : null
    let paper = null
    if (targetRank != null && papers.length) {
      const gap = papers.reduce((sum, a) => sum + gradeRank(scale, a.grade), 0) / papers.length - targetRank
      paper = gap <= 0 ? 'meets' : gap <= 1 ? 'close' : 'below'
    }

    const exams = (profile?.examDates || [])
      .filter((e) => e?.subject === name && sameCourse(e) && parseLocalDate(e.examDate))
      .map((e) => diffLocalDays(today, e.examDate))
      .filter((d) => d >= 0)
    const examDays = exams.length ? Math.min(...exams) : null

    const recent = sessions.filter((s) => {
      if (s.subject !== name || !sameCourse(s) || !s.completed || s.isTask) return false
      const day = recordDay(s)
      return !!day && day >= twoWeeksAgo && day <= today
    })
    const minutes = recent.reduce((sum, s) => sum + sessionMinutes(s), 0)

    const ratedShare = list.length ? rated.length / list.length : 0
    let status
    if (paper) status = paper === 'meets' ? 'on-track' : paper === 'close' ? 'nearly' : 'work'
    // without paper results against a target, the topics can only say so much, and never "on track"
    else if (ratedShare < 0.25) status = 'unknown'
    else if (weak.length >= rated.length * 0.4) status = 'work'
    else status = secure >= list.length * 0.6 ? 'nearly' : 'unknown'

    let warning = ''
    if (oneDown[status] && examDays != null) {
      if (examDays <= 42 && ratedShare < 0.6) warning = 'Under 60% of topics are rated with the exam six weeks away or less.'
      else if (examDays <= 90 && !recent.length) warning = 'No study logged in the last two weeks, with the exam within 90 days.'
      if (warning) status = oneDown[status]
    }

    const reasons = []
    if (!target) reasons.push('No target grade set.')
    else if (!papers.length) reasons.push(`Target ${target}. No past paper to compare it with yet.`)
    else reasons.push(`Target ${target}. ${papers.length === 1 ? 'Last paper' : `Last ${papers.length} papers, newest first`}: ${papers.map((a) => a.grade).join(', ')}.`)
    reasons.push(list.length ? `${rated.length} of ${list.length} topics rated, ${secure} of them 4 or 5.` : 'No topics added for this subject yet.')
    reasons.push(examDays == null ? 'No exam date saved.' : examDays === 0 ? 'Exam today.' : `Next exam in ${plural(examDays, 'day')}.`)
    reasons.push(minutes ? `${minutesText(minutes)} studied in the last 14 days.` : 'No study logged in the last 14 days.')
    if (warning) reasons.push(warning)

    const unrated = list.length - rated.length
    const next = !target ? 'Set a target grade, so your papers can be compared with it.'
      : !papers.length ? 'Log a past paper to see how you compare with your target.'
        : list.length && ratedShare < 0.6 ? `Rate the ${plural(unrated, 'topic')} you have not rated yet.`
          : weak.length ? `Work on your lowest-rated topics: ${weak.slice(0, 3).map((t) => t.name).join(', ')}.`
            : !recent.length ? 'Plan a session for this subject this week.'
              : 'Keep a timed paper going every couple of weeks.'

    return {
      key: `${name}|${qualification || ''}`, name, qualification, status,
      label: STATUSES[status].label, tone: STATUSES[status].tone, examDays, reasons, next,
    }
  }).sort((a, b) => STATUSES[a.status].order - STATUSES[b.status].order || (a.examDays ?? 1e9) - (b.examDays ?? 1e9) || a.name.localeCompare(b.name))
}
