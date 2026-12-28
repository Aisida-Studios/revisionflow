// tests/client/flashcardCache.test.mjs
// Browsers only read the shared flashcard cache; each student's quiz options are kept in their own documents.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const sources = readdirSync(join(root, 'src'), { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !f.startsWith('data'))

test('nothing in the app writes the shared cache', () => {
  for (const f of sources) assert.doesNotMatch(read(join('src', f)), /saveFlashcardSetToCache|setDoc\(doc\(db, 'flashcardCache'/, f)
  assert.match(read('src/utils/firestore.js'), /setDoc\(doc\(db, 'users', uid, 'quizOptions', setId\)/)
})
test('the rules refuse browser writes to it and keep quiz options private', () => {
  const rules = read('firestore.rules')
  assert.match(rules, /match \/flashcardCache\/\{id\} \{\s*allow read: if signedIn\(\);\s*allow write: if false;\s*\}/)
  assert.match(rules, /match \/quizOptions\/\{id\}\s*\{ allow read, write: if isOwner\(uid\); \}/)
})
