// tests/client/weaknessReport.test.mjs
// "Where you lose marks": the figures (src/utils/weaknessReport.js) and what the panel shows a free and a Pro student
// (src/components/WeaknessReport.jsx, rendered to plain HTML). Appearance is not checked.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = fileURLToPath(new URL('../../', import.meta.url))
const stubs = {
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /^\.\/(ProGate|UpgradeNotice)$/ }, (a) => ({ path: a.path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({
      loader: 'js',
      contents: a.path === './ProGate'
        ? 'export const useIsPro = () => ({ isPro: globalThis.__isPro })'
        : 'export default ({ message }) => message',
    }))
  },
}
const bundle = await build({
  stdin: {
    resolveDir: root, loader: 'js',
    contents: `
      export { buildWeaknessReport } from './src/utils/weaknessReport.js'
      export { default as WeaknessReport } from './src/components/WeaknessReport.jsx'
      export { hiddenTopicNames } from './src/utils/courseOptionsCore.js'
      export { TOPIC_OPTIONS } from './src/data/topics.js'`,
  },
  bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.css': 'empty' },
  external: ['react'], plugins: [stubs], logLevel: 'silent',
})
// React comes from node_modules so that the server renderer is the Node one (the browser build never lets Node exit).
const require = createRequire(import.meta.url)
const cjs = { exports: {} }
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, cjs, cjs.exports)
const m = { ...cjs.exports, createElement: require('react').createElement, renderToStaticMarkup: require('react-dom/server').renderToStaticMarkup }

const q = (marks, scored, topic = '') => ({ marks, scored, topic })
const biology = { subject: 'Biology', qualification: 'GCSE', board: 'AQA' }
const attempts = [
  { id: 'a1', ...biology, questionMarks: [q(2, 2, 'Cells'), q(6, 2, 'Enzymes'), q(1, 1), q(2, 0, 'Transport')] },
  { id: 'a2', ...biology, questionMarks: [q(6, 2, 'enzymes'), q(6, 3, 'Genetics'), q(2, 1), q(2, '', 'Cells'), q(3, 9, 'Cells')] },
  { id: 'a3', ...biology, questionMarks: [] },
  { id: 'p1', subject: 'Physics', qualification: 'GCSE', board: 'AQA' },
]
const profile = { subjects: [{ name: 'Biology', board: 'AQA', qualification: 'GCSE' }, { name: 'Physics', board: 'AQA', qualification: 'GCSE' }] }

describe('where the marks go', () => {
  const [bio, physics] = m.buildWeaknessReport(attempts, profile)

  test('topics are ranked by marks lost, and one question is not enough to judge one', () => {
    assert.deepEqual([bio.attempts, bio.withBreakdown, bio.marks, bio.scored, bio.lost], [3, 2, 25, 11, 14])
    assert.deepEqual(bio.topics, [{ name: 'Enzymes', questions: 2, marks: 12, scored: 4, lost: 8, percent: 33 }])
    assert.deepEqual(bio.thin, ['Genetics', 'Transport'])
    assert.equal(bio.untagged.lost, 1)
    assert.deepEqual([physics.withBreakdown, physics.topics.length], [0, 0])
  })
  test('question sizes, leaving out blank and impossible scores', () => {
    assert.deepEqual(bio.sizes.map((b) => [b.id, b.questions, b.scored, b.marks, b.percent, b.enough]), [['short', 4, 4, 7, 57, true], ['long', 3, 7, 18, 39, true]])
    assert.deepEqual(bio.headlines, ['Most marks lost on Enzymes (8 of 12).', 'You score 39% on 6–9 mark questions and 57% on 1–2 mark questions.'])
  })
  test('the same subject at two levels stays two reports', () => {
    const both = [{ subject: 'Maths', qualification: 'GCSE', questionMarks: [q(4, 1)] }, { subject: 'Maths', qualification: 'A-Level', questionMarks: [q(4, 4)] }]
    assert.deepEqual(m.buildWeaknessReport(both, {}).map((g) => g.label), ['Maths (GCSE)', 'Maths (A-Level)'])
  })
  test('a course option the student does not take is never named', () => {
    let found = null
    search: for (const [qualification, boards] of Object.entries(m.TOPIC_OPTIONS)) {
      for (const [board, subjects] of Object.entries(boards)) {
        for (const [name, entry] of Object.entries(subjects)) {
          for (const slot of entry.slots || []) {
            const subject = { name, board, qualification, options: { [slot.id]: (slot.options || []).slice(0, slot.pick || 1).map((o) => o.id) } }
            const hidden = m.hiddenTopicNames(subject, { subjects: [subject] })
            const topic = (slot.options || []).flatMap((o) => o.topics || []).find((t) => hidden.has(t.trim().toLowerCase()))
            if (topic) { found = { subject, topic }; break search }
          }
        }
      }
    }
    assert.ok(found, 'no course option found to test with')
    const { subject, topic } = found
    const attempt = { subject: subject.name, board: subject.board, qualification: subject.qualification, questionMarks: [q(4, 0, topic), q(4, 0, topic), q(4, 0, 'A shared topic'), q(4, 0, 'A shared topic')] }
    const [group] = m.buildWeaknessReport([attempt], { subjects: [subject] })
    assert.deepEqual(group.topics.map((t) => t.name), ['A shared topic'])
    assert.equal(group.lost, 16, 'its marks still count towards the totals')
  })
})

describe('the panel', () => {
  const show = (isPro, list = attempts) => {
    globalThis.__isPro = isPro
    return m.renderToStaticMarkup(m.createElement(m.WeaknessReport, { attempts: list, profile }))
  }
  test('a free student sees what it is and the Pro notice, and no figures', () => {
    const html = show(false)
    assert.match(html, /Where you lose marks/)
    assert.match(html, /Deep past-paper analysis is a Pro feature\./)
    assert.ok(!html.includes('Enzymes') && !html.includes('Based on'))
  })
  test('a Pro student sees the report and what it is based on', () => {
    const html = show(true)
    for (const words of ['Based on 2 of 3 papers with a question breakdown.', 'lost 8 of 12 marks', '7 of 18 marks',
      '1 lost mark is on questions with no topic.', 'Not enough questions yet to judge: Genetics, Transport.', 'No question breakdown yet: Physics.']) {
      assert.ok(html.includes(words), `missing: ${words}`)
    }
  })
  test('with no breakdowns yet it says how to start', () => {
    assert.match(show(true, [attempts[3]]), /open the Attempts tab and use “Add questions”/)
    assert.match(show(true, []), /open the Attempts tab/)
  })
})
