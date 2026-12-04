// tests/client/aiStreak.test.mjs
// Which AI calls count as study (src/utils/ai.js). callAI records the activity streak for any successful call that is given a
// uid, so a call that runs by itself must pass none. The Dashboard writes the daily briefing by itself the first time it opens each
// day (getDailyAdvice), and merely opening the app must not extend the streak, use a streak freeze or give XP. AI features the
// student starts (the Tutor, the marker, flashcards, quiz options) do pass their uid and do count.
// Run for real: ai.js is bundled with esbuild, with the Firebase modules replaced by two small stubs and fetch faked.
// (This is not in tests/utils.test.js because that file cannot import ai.js: it imports firebase.)
import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const STUBS = {
  firestore: 'export const recordActivityStreak = (uid) => { (globalThis.__streakCalls ||= []).push(uid); return Promise.resolve() }',
  firebase: "export const auth = { currentUser: { getIdToken: async () => 'test-token' } }; export const getAppCheckHeader = async () => ({}); export const db = {}",
  // ai.js also loads the Firestore SDK on demand (the flashcard cache): none of that runs here, so empty stand-ins are enough
  sdk: 'export const doc = () => ({}); export const getDoc = async () => ({ exists: () => false, data: () => ({}) }); export const setDoc = async () => {}; export const serverTimestamp = () => 0',
}
const stubFirebase = {
  name: 'stub-firebase',
  setup(b) {
    b.onResolve({ filter: /^\.\/firestore$/ }, () => ({ path: 'firestore', namespace: 'stub' }))
    b.onResolve({ filter: /^\.\.\/firebase$/ }, () => ({ path: 'firebase', namespace: 'stub' }))
    b.onResolve({ filter: /^firebase\// }, () => ({ path: 'sdk', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUBS[a.path], loader: 'js' }))
  },
}
const bundle = await build({ entryPoints: [root + 'src/utils/ai.js'], bundle: true, write: false, platform: 'node', format: 'esm', plugins: [stubFirebase], logLevel: 'silent' })
const ai = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))

const json = (status, body) => ({ ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body })
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))          // recordActivityStreak is fire-and-forget
const streakCalls = () => globalThis.__streakCalls

beforeEach(() => {
  globalThis.__streakCalls = []
  globalThis.fetch = async () => json(200, { text: 'Your briefing', remaining: 7 })
})

describe('what counts as study', () => {
  test('the daily briefing the Dashboard writes by itself never records the streak', async () => {
    const out = await ai.getDailyAdvice('uid-1', [{ subject: 'Maths', type: 'Content Revision' }], 3, [])
    await settle()
    assert.equal(out.text, 'Your briefing')                                   // the briefing still appears
    assert.deepEqual(streakCalls(), [])
  })

  test('an AI call the student starts records the streak once, for that student', async () => {
    const out = await ai.callAI('Explain photosynthesis', undefined, 200, 'uid-2')
    await settle()
    assert.equal(out.text, 'Your briefing')
    assert.deepEqual(streakCalls(), ['uid-2'])
  })

  test('the AI features a student starts still count as study', async () => {
    await ai.getTopicAdvice('Maths', 'Algebra', 2, [], 'uid-3')
    await ai.generateMemoryAid('front', 'back', 'Maths', 'uid-4')
    await settle()
    assert.deepEqual(streakCalls(), ['uid-3', 'uid-4'])
  })

  test('a call with no uid, or one that fails, records nothing', async () => {
    await ai.callAI('hello', undefined, 100, null)
    globalThis.fetch = async () => json(429, { error: 'busy' })
    await ai.callAI('hello', undefined, 100, 'uid-5')
    globalThis.fetch = async () => json(200, {})                                 // an empty answer is not a success
    await ai.callAI('hello', undefined, 100, 'uid-6')
    await settle()
    assert.deepEqual(streakCalls(), [])
  })
})
