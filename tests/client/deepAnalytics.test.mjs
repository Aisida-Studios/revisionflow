// tests/client/deepAnalytics.test.mjs
// The Readiness tab: the status rules (src/utils/readiness.js), the trend figures (src/utils/progressTrend.js) and what
// the tab shows a free and a Pro student (src/components/DeepAnalytics.jsx, rendered to HTML with the charts stood in).
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

process.env.TZ = 'Europe/London'
const root = fileURLToPath(new URL('../../', import.meta.url))
const stubs = {
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /^(\.\/ProGate|\.\/UpgradeNotice|recharts)$/ }, (a) => ({ path: a.path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({
      loader: 'js', resolveDir: root,
      contents: {
        './ProGate': 'export const useIsPro = () => ({ isPro: globalThis.__isPro })',
        './UpgradeNotice': 'export default ({ message }) => message',
        recharts: `
          import React from 'react'
          const chart = (kind) => ({ data, children }) => React.createElement('div', { 'data-chart': kind, 'data-points': data.length }, children)
          const series = ({ dataKey }) => React.createElement('i', null, 'series:' + dataKey)
          const nothing = () => null
          export const BarChart = chart('bar'), LineChart = chart('line'), Bar = series, Line = series
          export const ResponsiveContainer = ({ children }) => children
          export const XAxis = nothing, YAxis = nothing, CartesianGrid = nothing, Tooltip = nothing, Legend = nothing`,
      }[a.path],
    }))
  },
}
const bundle = await build({
  stdin: {
    resolveDir: root, loader: 'js',
    contents: `
      export { buildReadiness, gradeRank } from './src/utils/readiness.js'
      export { buildTrend, comparePeriods } from './src/utils/progressTrend.js'
      export { default as DeepAnalytics } from './src/components/DeepAnalytics.jsx'
      export { toLocalDateStr, addLocalDays } from './src/utils/localDate.js'`,
  },
  bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.css': 'empty' },
  external: ['react'], plugins: [stubs], logLevel: 'silent',
})
const require = createRequire(import.meta.url)
const cjs = { exports: {} }
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, cjs, cjs.exports)
const m = cjs.exports
const { createElement } = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const NOW = new Date(2026, 11, 24, 12)
const inDays = (n, base = NOW) => m.toLocalDateStr(m.addLocalDays(base, n))
const level = { qualification: 'A-Level' }
const subject = (name, targetGrade) => ({ name, board: 'AQA', ...level, ...(targetGrade ? { targetGrade } : {}) })
const topics = (name, ratings) => ratings.map((confidence, i) => ({ subjectId: name, board: 'AQA', ...level, name: `${name} ${i + 1}`, confidence }))
const papers = (name, grades) => grades.map((grade, i) => ({ subject: name, board: 'AQA', ...level, grade, attemptDate: inDays(-(i + 1)) }))
const one = (data) => m.buildReadiness({ now: NOW, ...data })[0]

describe('readiness status', () => {
  const profile = {
    ...level,
    subjects: [subject('Biology', 'A'), subject('Chemistry', 'A'), subject('Geography', 'B'), subject('Physics')],
    examDates: [{ subject: 'Biology', ...level, examDate: inDays(100) }],
  }
  const all = m.buildReadiness({
    now: NOW, profile,
    topics: [...topics('Biology', [5, 5, 4, 4, 4, 4, 3, 3, 0, 0]), ...topics('Physics', [1, 2, 1, 4])],
    attempts: [...papers('Biology', ['A', 'A*', 'A']), ...papers('Chemistry', ['B', 'B', 'A']), ...papers('Geography', ['D', 'E'])],
  })
  const by = Object.fromEntries(all.map((r) => [r.name, r]))

  test('papers at or above the target, within a grade of it, or further off', () => {
    assert.equal(by.Biology.status, 'on-track')
    assert.equal(by.Chemistry.status, 'nearly')
    assert.equal(by.Geography.status, 'work')
    assert.match(by.Geography.reasons[0], /^Target B\. Last 2 papers, newest first: D, E\.$/)
    assert.equal(by.Biology.reasons[1], '8 of 10 topics rated, 6 of them 4 or 5.')
    assert.equal(by.Biology.reasons[2], 'Next exam in 100 days.')
  })
  test('with no target none is made up: the topics speak, and never say “on track”', () => {
    assert.equal(by.Physics.status, 'work')
    assert.equal(by.Physics.reasons[0], 'No target grade set.')
    assert.match(by.Physics.next, /^Set a target grade/)
  })
  test('the subjects that need most come first', () => {
    assert.deepEqual(all.map((r) => r.status), ['work', 'work', 'nearly', 'on-track'])
  })
  test('unrated topics are not a score', () => {
    const r = one({ profile: { ...level, subjects: [subject('Biology', 'A')] }, topics: topics('Biology', [0, 0, 0, 0]) })
    assert.equal(r.status, 'unknown')
    assert.equal(r.reasons[1], '0 of 4 topics rated, 0 of them 4 or 5.')
  })
  test('a close exam lowers the status when topics are unrated or nothing has been studied lately', () => {
    const near = (days) => ({ ...level, subjects: [subject('Biology', 'A')], examDates: [{ subject: 'Biology', ...level, examDate: inDays(days) }] })
    const base = { attempts: papers('Biology', ['A', 'A']), topics: topics('Biology', [5, 5, 0, 0, 0]) }
    const soon = one({ profile: near(30), ...base })
    assert.equal(soon.status, 'nearly')
    assert.match(soon.reasons.at(-1), /Under 60% of topics are rated/)
    const rated = { attempts: base.attempts, topics: topics('Biology', [5, 5, 5, 4, 4]) }
    assert.equal(one({ profile: near(80), ...rated }).status, 'nearly')
    const session = { subject: 'Biology', ...level, completed: true, duration: 200, date: inDays(-3) }
    const studied = one({ profile: near(80), ...rated, sessions: [session] })
    assert.equal(studied.status, 'on-track')
    assert.ok(studied.reasons.includes('3 h 20 min studied in the last 14 days.'))
  })
  test('a single Combined Science digit is read on the double-grade scale', () => {
    assert.equal(m.gradeRank(['9-9', '8-8', '7-7', 'U'], '7'), 2)
    assert.equal(m.gradeRank(['9', '8'], 'B'), null)
  })
})

describe('trends', () => {
  const sessions = [
    { subject: 'Biology', date: '2026-12-01', duration: 60 },
    { subject: 'Biology', date: '2026-12-08', duration: 60, actualDuration: 30 },
    { subject: 'Chemistry', date: '2026-12-24', duration: 90 },
    { subject: 'Biology', date: '2026-11-20', duration: 45 },
  ]
  const attempts = [
    { subject: 'Biology', attemptDate: '2026-12-02', percentage: 60 },
    { subject: 'Biology', attemptDate: '2026-12-03', percentage: 70 },
  ]
  test('weeks start on Monday and empty weeks stay on the axis', () => {
    const t = m.buildTrend({ sessions, attempts, from: '2026-12-01', to: '2026-12-24' })
    assert.deepEqual(t.study, [{ label: '30 Nov', Biology: 1 }, { label: '7 Dec', Biology: 0.5 }, { label: '14 Dec' }, { label: '21 Dec', Chemistry: 1.5 }])
    assert.deepEqual(t.papers[0], { label: '30 Nov', Biology: 65 })
    assert.deepEqual([t.studySubjects, t.paperSubjects], [['Biology', 'Chemistry'], ['Biology']])
  })
  test('by month, and for one subject', () => {
    const t = m.buildTrend({ sessions, attempts, from: '2026-10-15', to: '2026-12-24', unit: 'month', subject: 'Biology' })
    assert.deepEqual(t.study, [{ label: 'Oct 26' }, { label: 'Nov 26', Biology: 0.8 }, { label: 'Dec 26', Biology: 1.5 }])
  })
  test('compared with the same number of days just before', () => {
    const c = m.comparePeriods({ sessions, attempts, from: '2026-12-01', to: '2026-12-24' })
    assert.equal(c.previousFrom, '2026-11-07')
    assert.deepEqual(c.current, { minutes: 180, sessions: 3, days: 3, papers: 2, average: 65 })
    assert.deepEqual(c.previous, { minutes: 45, sessions: 1, days: 1, papers: 0, average: null })
  })
})

describe('the tab', () => {
  const today = new Date()
  const data = {
    profile: { ...level, subjects: [subject('Biology', 'A')] },
    sessions: [{ subject: 'Biology', ...level, completed: true, duration: 80, date: m.toLocalDateStr(today) }],
    attempts: [], topics: topics('Biology', [0, 0]),
    rangeStart: m.addLocalDays(today, -30), dateRange: 30, analyticsStart: '',
  }
  const show = (isPro, props = {}) => {
    globalThis.__isPro = isPro
    return renderToStaticMarkup(createElement(m.DeepAnalytics, { ...data, ...props }))
  }
  test('a free student sees what it is and the Pro notice only', () => {
    const html = show(false)
    assert.match(html, /Deeper analytics and exam readiness is a Pro feature\./)
    assert.ok(!html.includes('Not enough to say yet') && !html.includes('1 h 20 min') && !html.includes('data-chart'))
  })
  test('a Pro student sees each subject, the figures, the comparison and the chart', () => {
    const html = show(true)
    for (const words of ['Where each subject stands', 'Not enough to say yet', 'Compared with the same number of days before.', '1 h 20 min', 'up 1 h 20 min',
      'data-chart="bar"', 'series:Biology']) assert.ok(html.includes(words), `missing: ${words}`)
  })
  test('no comparison when the period before is not all there', () => {
    for (const props of [{ dateRange: 0 }, { analyticsStart: m.toLocalDateStr(m.addLocalDays(today, -40)) }]) {
      const html = show(true, props)
      assert.ok(!html.includes('Compared with') && !html.includes('up 1 h'), JSON.stringify(props))
      assert.match(html, props.dateRange === 0 ? /Choose “Last 7 days”/ : /No comparison:/)
    }
  })
})
