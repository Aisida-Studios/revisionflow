// src/utils/studyPlan.js
// What "replace my earlier study plan" removes: upcoming, unfinished sessions that a study plan added. Completed sessions
// and anything added by hand, imported or made by the timetable generator are never touched.
import { toLocalDateStr } from './localDate'
import { recordDay } from './analyticsWindow'

export function earlierPlanSessions(sessions, now = new Date()) {
  const today = toLocalDateStr(now)
  return (sessions || []).filter((s) => s && s.source === 'ai-plan' && !s.completed && !s.isTask && (recordDay(s) || today) >= today)
}
