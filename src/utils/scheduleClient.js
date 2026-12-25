// src/utils/scheduleClient.js
// Saving a generated timetable goes through /api/schedule (netlify/functions/schedule.js): the Firestore rules refuse
// generated sessions written straight from the browser, so the free plan's one timetable is counted on the server.
import { auth, getAppCheckHeader } from '../firebase'

// Never throws: always { ok, code?, message?, ...fields }, like entitlementsClient.
async function post(body) {
  const user = auth.currentUser
  if (!user) return { ok: false, code: 'SIGNED_OUT', message: 'Please sign in first.' }
  try {
    const idToken = await user.getIdToken()
    const res = await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken, ...(await getAppCheckHeader()) },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.ok) return data
    return { ...data, ok: false, code: data.code || 'UNAVAILABLE', message: data.error || 'Your timetable could not be saved. Please try again.' }
  } catch (e) {
    return { ok: false, code: 'UNAVAILABLE', message: 'Could not reach the server. Check your connection and try again.' }
  }
}

// One id per dialog: exporting and saving the same timetable count once, and sending a save again is harmless.
export const newPlanId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
export const claimTimetable = (planId) => post({ action: 'claim', planId })
export const saveTimetable = (planId, sessions, replace = null) => post({ action: 'save', planId, sessions, replace })
