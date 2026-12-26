// tests/client/examHonesty.test.mjs
// AI-written practice questions are never presented as real, checked or predicted exam questions, and the prompt still
// produces the markers the page splits the answer on.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const page = read('src/pages/Study.jsx')
const ai = read('src/utils/ai.js')
const prompt = ai.slice(ai.indexOf('export async function generatePredictedQuestions'), ai.indexOf('Flashcard generation cache'))

test('no claim of board accuracy, real mark schemes or examiner authorship', () => {
  for (const [name, text] of [['Study.jsx', page], ['ai.js prompt', prompt]]) {
    assert.doesNotMatch(text, /board-accurate|spec-accurate|real mark schemes|indistinguishable|CHIEF EXAMINER|genuine exam question/i, name)
  }
  assert.match(page, /not predictions/)
  assert.match(page, /There are no verified \{eqBoard\} questions here yet\./)
  assert.match(page, /getPastPaperSourceUrl\(eqBoard, eqLevel\)/)
})
test('marking and feedback never claim to be an examiner’s', () => {
  assert.doesNotMatch(page, /Examiner annotation|examiner annotation/)
  assert.doesNotMatch(ai, /teacher and examiner/)
})
test('the markers the page reads are still asked for', () => {
  for (const marker of ['---QUESTION 1---', 'MARK SCHEME:', 'EXAMINER TIP:']) assert.ok(prompt.includes(marker), marker)
})
