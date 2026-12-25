// netlify/functions/schedule.js  —  POST /api/schedule
// The only way a generated timetable is saved (the Firestore rules refuse 'generated' sessions from the browser), so the
// free plan's one timetable is counted here. A free account may add, edit and delete its own sessions as before.
//   { action: 'claim', planId }                      spend the timetable without saving it (used when exporting)
//   { action: 'save', planId, sessions, replace }    save it; repeating the same planId is safe
const ent = require('./lib/entitlementLogic')
const { route, parseJsonBody, respond, HttpError, scrub } = require('./lib/http')
const { getAdmin, verifyUser, enforceAppCheck } = require('./lib/auth')
const { enforceRateLimit } = require('./lib/rateLimit')
const { PLAN_ID, readRequest } = require('./lib/scheduleCore')

const MAX_BODY_BYTES = 900 * 1024
const CHUNK = 400 // a Firestore batch holds at most 500 writes

const userRef = (db, uid) => db.collection('users').doc(uid)
const usageRef = (db, uid) => userRef(db, uid).collection('usage').doc('lifetime')

// Atomically spend the free timetable on this plan. fresh: this call spent it (so a failed save gives it back).
async function claim(db, uid, planId) {
  const user = (await userRef(db, uid).get()).data() || null
  if (ent.isProUser(user)) return { allowed: true, pro: true, fresh: false }
  const ref = usageRef(db, uid)
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    let doc = snap.exists ? snap.data() : {}
    if (doc.timetablePlanId === planId) return { allowed: true, fresh: false, saved: doc.timetableSavedPlan === planId }
    if (doc.timetable === undefined) {
      const already = await userRef(db, uid).collection('sessions').where('source', '==', 'generated').limit(1).get()
      if (!already.empty) doc = { ...doc, timetable: 1 }
    }
    const day = ent.utcDay(new Date())
    const decision = ent.decideConsume('timetable', doc, { pro: false, day })
    if (!decision.allowed) return { allowed: false, decision }
    tx.set(ref, { ...decision.write, timetablePlanId: planId, updatedAt: new Date().toISOString() }, { merge: true })
    return { allowed: true, fresh: true }
  })
}

async function commit(db, refs, apply) {
  for (let i = 0; i < refs.length; i += CHUNK) {
    const batch = db.batch()
    refs.slice(i, i + CHUNK).forEach((item) => apply(batch, item))
    await batch.commit()
  }
}

async function save(db, uid, { planId, sessions, replace }, createdAt) {
  const col = userRef(db, uid).collection('sessions')
  const writes = sessions.map((data, i) => ({ ref: col.doc(`${planId}-${String(i).padStart(4, '0')}`), data }))
  // Look up what "replace" removes before writing, so the new sessions are never among them.
  let old = []
  if (replace) {
    const found = await col.where('source', '==', 'generated').get()
    const mine = new Set(writes.map((w) => w.ref.id))
    old = found.docs.filter((d) => {
      const s = d.data()
      return !mine.has(d.id) && s.completed !== true && s.date >= replace.from && s.date <= replace.to
    }).map((d) => col.doc(d.id))
  }
  await commit(db, writes, (batch, w) => batch.set(w.ref, { ...w.data, createdAt }))
  // The new timetable is in by now: a failed clean-up must not undo it (old sessions may already be gone).
  try {
    await commit(db, old, (batch, ref) => batch.delete(ref))
  } catch (err) {
    console.error(`[schedule] clean-up failed: ${scrub(err && err.message)}`)
    return { saved: writes.length, replaced: 0, leftover: true }
  }
  return { saved: writes.length, replaced: old.length }
}

async function handle(event) {
  await enforceAppCheck(event) // monitor-only unless APP_CHECK_ENFORCE=true
  const decoded = await verifyUser(event)
  const body = parseJsonBody(event, { maxBytes: MAX_BODY_BYTES })
  const uid = decoded.uid // the verified account, never anything in the body
  const { action } = body
  if (action !== 'claim' && action !== 'save') throw new HttpError(400, 'Unknown action.', 'bad_request')

  const db = getAdmin().firestore()
  await enforceRateLimit(db, event, { route: 'schedule.' + action, uid, limit: 30, windowSec: 3600 })

  let request
  if (action === 'save') {
    request = readRequest(body)
    if (request.error) throw new HttpError(400, request.error, 'bad_request')
  } else if (typeof body.planId !== 'string' || !PLAN_ID.test(body.planId)) {
    throw new HttpError(400, 'This timetable could not be identified. Generate it again.', 'bad_request')
  }
  const planId = body.planId

  const claimed = await claim(db, uid, planId)
  if (!claimed.allowed) { const r = ent.denialResponse(claimed.decision); return respond(r.status, r.body, event) }
  if (action === 'claim') return respond(200, { ok: true }, event)
  if (claimed.saved) return respond(200, { ok: true, saved: request.sessions.length, repeated: true }, event)

  let result
  try {
    result = await save(db, uid, request, getAdmin().firestore.FieldValue.serverTimestamp()) // as the app's own sessions have
  } catch (err) {
    console.error(`[schedule] save failed: ${scrub(err && err.message)}`)
    // A student never loses the free timetable to a save that failed: remove what was written, then give it back.
    if (claimed.fresh) await release(db, uid, planId).catch((e) => console.error(`[schedule] release failed: ${scrub(e && e.message)}`))
    throw new HttpError(503, 'Your timetable could not be saved. Please try again.', 'save_failed')
  }
  if (!claimed.pro) await usageRef(db, uid).set({ timetableSavedPlan: planId }, { merge: true })
  return respond(200, { ok: true, ...result }, event)
}

async function release(db, uid, planId) {
  const col = userRef(db, uid).collection('sessions')
  const found = await col.where('source', '==', 'generated').get()
  await commit(db, found.docs.filter((d) => d.id.startsWith(planId + '-')).map((d) => col.doc(d.id)), (batch, ref) => batch.delete(ref))
  await usageRef(db, uid).set({ timetable: 0, timetablePlanId: null }, { merge: true })
}

exports.handler = route('schedule', handle)
