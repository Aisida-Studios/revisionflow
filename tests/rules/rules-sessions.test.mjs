// tests/rules/rules-sessions.test.mjs
// Static check of the session rules in firestore.rules (not the emulator): the browser cannot create a 'generated'
// session or turn another session into one, so the free plan's one timetable can only come from /api/schedule.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const block = (rules.match(/match \/sessions\/\{id\}\s*\{([\s\S]*?)\n\s*\}/) || [])[1] || ''

test('the owner can read and delete sessions, and write anything that is not generated', () => {
  assert.match(block, /allow read, delete: if isOwner\(uid\);/)
  assert.match(block, /allow create: if isOwner\(uid\) && request\.resource\.data\.get\('source', ''\) != 'generated';/)
  assert.match(block, /allow update: if isOwner\(uid\) && \(request\.resource\.data\.get\('source', ''\) != 'generated'\s*\|\| resource\.data\.get\('source', ''\) == 'generated'\);/)
  assert.doesNotMatch(block, /allow[^;]*\bwrite\b/, 'a blanket write rule would undo the lock')
})
