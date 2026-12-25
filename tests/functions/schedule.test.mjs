// tests/functions/schedule.test.mjs
// netlify/functions/schedule.js against the fake Admin SDK (not the emulator): the free plan's one timetable, what is
// stored, "replace", and that a failed save costs nothing.
import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { makeFakeAdmin, freshRequire, makeEvent, parse } from '../helpers/fakeAdmin.js'

let fake, handler, entitlements
const real = { log: console.log, warn: console.warn, error: console.error }

beforeEach(() => {
  fake = makeFakeAdmin()
  fake.install()
  for (const uid of ['alice', 'paula', 'gina']) fake.addAuthUser(uid)
  fake.seed({
    'users/alice': { isPro: false },
    'users/paula': { isPro: true },
    'users/paula/sessions/mine': { source: 'manual', subject: 'Maths', date: '2027-01-05', completed: false },
    'users/paula/sessions/done': { source: 'generated', subject: 'Maths', date: '2027-01-05', completed: true },
    'users/paula/sessions/old': { source: 'generated', subject: 'Maths', date: '2027-01-05', completed: false },
    'users/paula/sessions/later': { source: 'generated', subject: 'Maths', date: '2027-03-01', completed: false },
    'users/gina': {},
    'users/gina/sessions/s1': { source: 'generated', subject: 'Maths' },
  })
  for (const k of Object.keys(real)) console[k] = () => {}
  handler = freshRequire('netlify/functions/schedule.js').handler
  entitlements = freshRequire('netlify/functions/entitlements.js').handler
})
afterEach(() => { Object.assign(console, real) })

const post = async (uid, body, run = handler) => parse(await run(makeEvent({ token: uid ? fake.tokenFor(uid) : undefined, body })))
const session = (more = {}) => ({ subject: 'Biology', date: '2027-01-06', start: '17:00', duration: 45, title: 'Cells', ...more })
const save = (uid, planId, sessions = [session()], replace = null) => post(uid, { action: 'save', planId, sessions, replace })
const usage = (uid) => fake.read(`users/${uid}/usage/lifetime`)

describe('the free plan’s one timetable', () => {
  test('is saved once, marked as generated, with nothing the request says about completion or source', async () => {
    const res = await save('alice', 'plan-aaaa', [session({ completed: true, source: 'manual', xp: 500 })])
    assert.equal(res.status, 200)
    const stored = fake.read('users/alice/sessions/plan-aaaa-0000')
    assert.deepEqual([stored.source, stored.completed, stored.xp], ['generated', false, undefined])
    assert.equal(usage('alice').timetable, 1)
  })
  test('cannot be had twice, but sending the same one again is harmless', async () => {
    await save('alice', 'plan-aaaa')
    const again = await save('alice', 'plan-aaaa', [session(), session()])
    assert.deepEqual([again.status, again.json.repeated], [200, true])
    assert.equal(fake.read('users/alice/sessions/plan-aaaa-0001'), undefined)
    const second = await save('alice', 'plan-bbbb')
    assert.equal(second.status >= 400, true)
    assert.equal(second.json.code, 'LIFETIME_EXHAUSTED')
    assert.equal(fake.read('users/alice/sessions/plan-bbbb-0000'), undefined)
  })
  test('an existing generated timetable counts as it', async () => {
    assert.equal((await save('gina', 'plan-aaaa')).json.code, 'LIFETIME_EXHAUSTED')
  })
  test('exporting first, then saving the same plan, is one use; the browser cannot take it back', async () => {
    assert.equal((await post('alice', { action: 'claim', planId: 'plan-aaaa' })).status, 200)
    const back = await post('alice', { action: 'refund', feature: 'timetable' }, entitlements)
    assert.equal(back.json.code, 'NOT_REFUNDABLE')
    assert.equal((await save('alice', 'plan-aaaa')).status, 200)
    assert.equal((await post('alice', { action: 'claim', planId: 'plan-bbbb' })).json.code, 'LIFETIME_EXHAUSTED')
  })
  test('a save that fails costs nothing', async () => {
    fake.failNext({ op: 'set', path: /sessions\/plan-aaaa-0001$/ }, new Error('unavailable'))
    const res = await save('alice', 'plan-aaaa', [session(), session()])
    assert.deepEqual([res.status, res.json.code], [503, 'save_failed'])
    assert.equal(fake.read('users/alice/sessions/plan-aaaa-0000'), undefined)
    assert.equal(usage('alice').timetable, 0)
    assert.equal((await save('alice', 'plan-cccc')).status, 200)
  })
})

describe('Pro, replace and bad requests', () => {
  test('Pro saves as often as wanted; replace removes only unfinished generated sessions in the dates given', async () => {
    const res = await save('paula', 'plan-aaaa', [session()], { from: '2027-01-01', to: '2027-01-31' })
    assert.deepEqual([res.status, res.json.saved, res.json.replaced], [200, 1, 1])
    assert.equal(fake.read('users/paula/sessions/old'), undefined)
    for (const id of ['mine', 'done', 'later', 'plan-aaaa-0000']) assert.ok(fake.read(`users/paula/sessions/${id}`), id)
    assert.equal((await save('paula', 'plan-bbbb')).status, 200)
    assert.equal(usage('paula'), undefined)
  })
  test('a failed clean-up keeps the new timetable', async () => {
    fake.failNext({ op: 'delete', path: /sessions\/old$/ }, new Error('unavailable'))
    const res = await save('paula', 'plan-aaaa', [session()], { from: '2027-01-01', to: '2027-01-31' })
    assert.deepEqual([res.status, res.json.leftover], [200, true])
    assert.ok(fake.read('users/paula/sessions/plan-aaaa-0000'))
  })
  test('refused without a signed-in account, and for sessions or ids that do not check out', async () => {
    assert.equal((await save(null, 'plan-aaaa')).status, 401)
    for (const bad of [session({ date: '2027-02-30' }), session({ duration: 10000 }), session({ subject: '' }), session({ start: '25:00' })]) {
      assert.equal((await save('alice', 'plan-aaaa', [bad])).status, 400)
    }
    assert.equal((await save('alice', '../x')).status, 400)
    assert.equal((await save('alice', 'plan-aaaa', [])).status, 400)
    assert.equal((await post('alice', { action: 'wipe' })).status, 400)
    assert.equal(usage('alice'), undefined, 'a refused request spends nothing')
  })
})
