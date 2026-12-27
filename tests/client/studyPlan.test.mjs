// tests/client/studyPlan.test.mjs
// "Replace my earlier study plan" never removes completed or other sessions, and the Advisor is told about recent and
// planned study without anything the student typed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.env.TZ = 'Europe/London'
const root = fileURLToPath(new URL('../../', import.meta.url))
const bundle = await build({
  stdin: { resolveDir: root, loader: 'js', contents: "export { earlierPlanSessions } from './src/utils/studyPlan.js'; export { buildAdvisorContext } from './src/utils/advisorContext.js'" },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
})
const { earlierPlanSessions, buildAdvisorContext } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const now = new Date(2026, 11, 27, 12)

test('replace takes only upcoming, unfinished sessions that a study plan added', () => {
  const s = (id, more) => ({ id, source: 'ai-plan', date: '2026-12-29', completed: false, ...more })
  const sessions = [s('next'), s('today', { date: '2026-12-27' }), s('timestamp', { date: undefined, startTime: new Date(2027, 0, 2, 17).toISOString() }),
    s('done', { completed: true }), s('missed', { date: '2026-12-20' }), s('manual', { source: 'manual' }), s('timetable', { source: 'generated' }), s('task', { isTask: true })]
  assert.deepEqual(earlierPlanSessions(sessions, now).map((x) => x.id), ['next', 'today', 'timestamp'])
  assert.doesNotMatch(readFileSync(new URL('../../src/pages/AIAdvisor.jsx', import.meta.url), 'utf8'), /snap\.docs\.forEach\(d => batch\.delete/, 'the page deletes every session')
})

test('the Advisor is told about recent and planned study, never the titles the student typed', () => {
  const profile = { subjects: [{ name: 'Biology', board: 'AQA', qualification: 'GCSE' }] }
  const base = { subject: 'Biology', qualification: 'GCSE' }
  const sessions = [
    { ...base, completed: true, duration: 40, date: '2026-12-20', title: 'my secret note' },
    { ...base, completed: true, duration: 30, actualDuration: 50, date: '2026-12-26' },
    { ...base, completed: true, duration: 99, date: '2026-11-01' },
    { ...base, completed: false, date: '2026-12-29', start: '17:00', source: 'generated', focusTopic: 'Cells', title: 'typed title' },
    { ...base, completed: false, date: '2026-12-30', source: 'manual', focusTopic: 'typed topic' },
    { ...base, qualification: 'A-Level', completed: true, duration: 500, date: '2026-12-26' },
  ]
  const text = buildAdvisorContext(profile, { sessions, now })
  assert.match(text, /Study logged in the last 14 days: Biology 90 min/)
  assert.match(text, /Sessions planned in the next 7 days: 2026-12-29 Biology \(Cells\); 2026-12-30 Biology$/m)
  assert.doesNotMatch(text, /secret|typed/)
  assert.doesNotMatch(buildAdvisorContext(profile, {}), /last 14 days/)
})
