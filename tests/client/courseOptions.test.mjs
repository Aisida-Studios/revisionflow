// tests/client/courseOptions.test.mjs
// While a course choice is only half made, a topic that an unanswered question still offers is never hidden.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const bundle = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../../', import.meta.url)), loader: 'js', contents:
    "export { hiddenTopicNames, slotsForSubject, chosenMap, slotState, isSlotComplete } from './src/utils/courseOptionsCore.js'; export { TOPIC_OPTIONS } from './src/data/topics.js'" },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const norm = (t) => String(t).trim().toLowerCase()

// The same rule with made-up data, so it is tested whatever the topic files hold.
const fake = `export const TOPIC_OPTIONS = { GCSE: { Edexcel: { 'Religious Studies': { slots: [
  { id: 'p1', pick: 1, options: [{ id: 'cath', topics: ['Catholic beliefs'] }, { id: 'islam', topics: ['Islam beliefs'] }] },
  { id: 'p2c', pick: 1, onlyIf: { slot: 'p1', option: 'cath' }, options: [{ id: 'a', topics: ['Philosophy', 'Catholic ethics'] }] },
  { id: 'p2i', pick: 1, onlyIf: { slot: 'p1', option: 'islam' }, options: [{ id: 'b', topics: ['Philosophy'] }, { id: 'c', topics: ['Islam ethics'] }] },
] } } } }`
const small = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../../', import.meta.url)), loader: 'js', contents: "export { hiddenTopicNames } from './src/utils/courseOptionsCore.js'" },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
  plugins: [{ name: 'fake-topics', setup(b) {
    b.onResolve({ filter: /data\/topics$/ }, () => ({ path: 'topics', namespace: 'fake' }))
    b.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({ contents: fake, loader: 'js' }))
  } }],
})
const f = await import('data:text/javascript;base64,' + Buffer.from(small.outputFiles[0].text).toString('base64'))

test('a topic a ruled-out question also lists stays visible until the open question is answered', () => {
  const hiddenWith = (options) => [...f.hiddenTopicNames({ name: 'Religious Studies', board: 'Edexcel', qualification: 'GCSE', options }, {})].sort()
  assert.deepEqual(hiddenWith({ p1: ['islam'] }), ['catholic beliefs', 'catholic ethics'])
  assert.deepEqual(hiddenWith({ p1: ['islam'], p2i: ['c'] }), ['catholic beliefs', 'catholic ethics', 'philosophy'])
  assert.deepEqual(hiddenWith({}), [])
})

test('after the first choice only, nothing still on offer is hidden (current topic data)', () => {
  let checked = 0
  const wrong = []
  for (const [qualification, boards] of Object.entries(m.TOPIC_OPTIONS)) {
    for (const [board, subjects] of Object.entries(boards)) {
      for (const [name, entry] of Object.entries(subjects)) {
        const first = entry.slots?.[0]
        if (!first?.options?.length) continue
        for (const option of first.options) {
          const subject = { name, board, qualification, options: { [first.id]: [option.id] } }
          const slots = m.slotsForSubject(subject, { subjects: [subject] })
          const chosen = m.chosenMap(subject, slots)
          const answered = (s) => m.slotState(slots, s, chosen) !== 'pending' && m.isSlotComplete(s, chosen[s.id])
          const ruledIn = (s) => m.slotState(slots, s, chosen) !== 'excluded'
          // topics another, answered question has turned down stay hidden; that is not this rule
          const turnedDown = new Set(slots.filter((s) => ruledIn(s) && answered(s))
            .flatMap((s) => s.options.filter((o) => !chosen[s.id].includes(o.id)).flatMap((o) => (o.topics || []).map(norm))))
          const hidden = m.hiddenTopicNames(subject, { subjects: [subject] })
          for (const s of slots.filter((x) => ruledIn(x) && !answered(x))) {
            for (const topic of s.options.flatMap((o) => o.topics || []).map(norm)) {
              checked++
              if (hidden.has(topic) && !turnedDown.has(topic)) wrong.push(`${board} ${qualification} ${name}: ${topic}`)
            }
          }
        }
      }
    }
  }
  assert.ok(checked > 0, 'no half-made choice was checked')
  assert.equal(wrong.length, 0, `${wrong.length} topics hidden while still on offer, such as ${wrong[0]}`)
})
