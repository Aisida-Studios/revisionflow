// tests/client/shortcuts.test.mjs
// The app's one keydown listener (src/hooks/useShortcuts.js): newest first, paused behind a dialog, and dialog keys.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const bundle = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../../', import.meta.url)), loader: 'js', contents: "export { useShortcuts, useDialogKeys, currentShortcuts } from './src/hooks/useShortcuts.js'" },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
  plugins: [{ name: 'react-stub', setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useRef = (v) => ({ current: v }); export const useEffect = (fn) => { fn() }', loader: 'js' }))
  } }],
})
const { useShortcuts, useDialogKeys, currentShortcuts } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))

let listener, modal = false
globalThis.window = { addEventListener: (type, fn) => { listener = fn }, removeEventListener: () => {} }
globalThis.document = { querySelector: () => (modal ? {} : null) }
const press = (key, more = {}) => {
  let prevented = false
  listener({ key, target: { tagName: 'BODY' }, preventDefault: () => { prevented = true }, ...more })
  return prevented
}

test('newest first, paused behind a dialog, and the dialog’s own keys', () => {
  const log = []
  useShortcuts([{ keys: 't', label: 'older', run: () => log.push('older') }, { keys: 'x', label: 'nothing to do', run: () => false }])
  useShortcuts([{ keys: 't', label: 'newer', run: () => { log.push('newer') } }])
  assert.equal(press('t'), true)
  assert.equal(press('x'), false, 'a binding with nothing to do leaves the key alone')
  useDialogKeys(() => { log.push('close') }, { onSave: () => { log.push('save') }, enterSaves: true })
  modal = true
  press('t')
  press('Escape')
  press('Enter', { ctrlKey: true, target: { tagName: 'TEXTAREA' } })
  press('Enter', { target: { tagName: 'INPUT', type: 'text', getAttribute: () => null } })
  assert.equal(press('Enter', { target: { tagName: 'INPUT', type: 'text', getAttribute: (n) => (n === 'list' ? 'topics' : null) } }), false)
  assert.equal(press('Enter', { target: { tagName: 'TEXTAREA' } }), false, 'Enter is a new line in a large box')
  assert.deepEqual(log, ['newer', 'close', 'save', 'save'])
  assert.ok(currentShortcuts().some((b) => b.label === 'older'))
})
