// src/utils/pdfExports.js
// Loads what each PDF needs and makes it, so every screen that offers a download gives the same result.
import { getPaperAttempts, getMistakes, getTopicsWithConfidence, getSessions, getQuizResults } from './firestore'
import { generateProgressReport } from './pdfReport'
import { generateTimetablePDF } from './pdfTimetable'

// The report covers everything logged for the student's current courses. Returns the file name.
export async function exportProgressReport(uid, profile) {
  const [attempts, mistakes, topics, sessions, quizResults] = await Promise.all([
    getPaperAttempts(uid, null),
    getMistakes(uid, null),
    getTopicsWithConfidence(uid, profile),
    getSessions(uid),
    getQuizResults(uid),
  ])
  return generateProgressReport(profile, attempts, topics, mistakes, profile?.examDates || [], { sessions, quizResults })
}

export async function exportTimetable(uid, profile) {
  const sessions = await getSessions(uid)
  return generateTimetablePDF(profile, sessions, profile?.examDates || [])
}
