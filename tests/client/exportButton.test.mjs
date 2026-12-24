// tests/client/exportButton.test.mjs
// The Pro download button (src/components/ExportButton.jsx) and the loader behind it (src/utils/pdfExports.js). There is no
// browser here, so the button runs against a small stand-in for React: enough for its hooks, clicks and the Escape key.
// Appearance is not checked.
import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const STUBS = {
  react: `
    export const h = { slots: [], i: 0, effects: [] }
    const slot = (make) => { const i = h.i++; if (!(i in h.slots)) h.slots[i] = make(); return i }
    export const useState = (init) => { const i = slot(() => init); return [h.slots[i], (v) => { h.slots[i] = v }] }
    export const useRef = (init) => h.slots[slot(() => ({ current: init }))]
    export const useEffect = (fn) => { h.i++; h.effects.push(fn) }
    export const useId = () => { h.i++; return 'id-1' }
    export const Fragment = 'fragment'
    export const jsx = (type, props) => ({ type, props })
    export const jsxs = jsx`,
  'react-dom': `export const createPortal = (node) => ({ type: 'portal', props: { children: node } })`,
  'lucide-react': `export const Download = 'Download', Loader = 'Loader', X = 'X'`,
  'react-hot-toast': `export default { success: (m) => globalThis.__toasts.push(['ok', m]), error: (m) => globalThis.__toasts.push(['error', m]) }`,
  './ProGate': `export const useIsPro = () => ({ isPro: globalThis.__isPro }); export const ProBadge = 'ProBadge'`,
  './UpgradeNotice': `export default 'UpgradeNotice'`,
  './firestore': `
    const call = (name) => async (...args) => { globalThis.__calls.push([name, ...args]); return [name] }
    export const getPaperAttempts = call('attempts'), getMistakes = call('mistakes'), getTopicsWithConfidence = call('topics'),
      getSessions = call('sessions'), getQuizResults = call('quizzes')`,
  './pdfReport': `export const generateProgressReport = async (...args) => { globalThis.__made.push(['report', ...args]); return 'report.pdf' }`,
  './pdfTimetable': `export const generateTimetablePDF = async (...args) => { globalThis.__made.push(['timetable', ...args]); return 'timetable.pdf' }`,
}
const stubs = {
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /^(react|react\/jsx-runtime|react-dom|lucide-react|react-hot-toast|\.\/ProGate|\.\/UpgradeNotice|\.\/firestore|\.\/pdfReport|\.\/pdfTimetable)$/ },
      (a) => ({ path: a.path === 'react/jsx-runtime' ? 'react' : a.path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUBS[a.path], loader: 'js' }))
  },
}
const bundle = await build({
  stdin: {
    resolveDir: root, loader: 'js',
    contents: `
      export { default as ExportButton } from './src/components/ExportButton.jsx'
      export { exportProgressReport, exportTimetable } from './src/utils/pdfExports.js'
      export { h } from 'react'`,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', jsx: 'automatic', plugins: [stubs], logLevel: 'silent',
})
const { ExportButton, exportProgressReport, exportTimetable, h } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))

const listeners = new Set()
globalThis.window = { addEventListener: (type, fn) => listeners.add(fn), removeEventListener: (type, fn) => listeners.delete(fn) }
globalThis.document = { body: {} }

const all = (node, match, found = []) => {
  if (Array.isArray(node)) node.forEach((n) => all(n, match, found))
  else if (node && typeof node === 'object') { if (match(node)) found.push(node); all(node.props?.children, match, found) }
  return found
}
const text = (node) => (Array.isArray(node) ? node.map(text).join('') : typeof node === 'string' ? node : text(node?.props?.children ?? ''))
const click = { stopPropagation: () => {} }
let props
const render = () => { h.i = 0; h.effects = []; return ExportButton(props) }
const button = (tree) => all(tree, (n) => n.type === 'button' && 'aria-busy' in n.props)[0]
const notice = (tree) => all(tree, (n) => n.type === 'UpgradeNotice')[0]

beforeEach(() => { h.slots = []; listeners.clear(); globalThis.__toasts = []; globalThis.__calls = []; globalThis.__made = [] })

describe('a free student', () => {
  test('gets the Pro notice instead of a file, and Escape closes it', () => {
    globalThis.__isPro = false
    let made = 0
    props = { onExport: async () => { made++ } }
    button(render()).props.onClick(click)
    const tree = render()
    assert.equal(made, 0)
    assert.equal(notice(tree).props.message, 'PDF download is a Pro feature.')
    const close = all(tree, (n) => n.type === 'button' && n.props['aria-label'] === 'Close')[0]
    assert.deepEqual(close.props.style, { minWidth: 44, minHeight: 44 }, 'a finger-sized close button: the dialog sits outside the page’s 44px rule')
    h.effects.forEach((effect) => effect())
    listeners.forEach((fn) => fn({ key: 'Escape' }))
    assert.equal(notice(render()), undefined)
  })
  test('the progress report names itself, and the button shows it is Pro', () => {
    globalThis.__isPro = false
    props = { feature: 'parentReport', label: 'Progress report', onExport: async () => {} }
    const first = render()
    assert.equal(all(button(first), (n) => n.type === 'ProBadge').length, 1)
    button(first).props.onClick(click)
    assert.equal(notice(render()).props.message, 'Parent and teacher progress report is a Pro feature.')
    props = { iconOnly: true, label: 'Download as PDF', onExport: async () => {} }
    h.slots = []
    assert.equal(button(render()).props.title, 'Download as PDF (Pro)')
    assert.equal(button(render()).props['aria-label'], 'Download as PDF')
  })
})

describe('a Pro student', () => {
  test('gets one file however many times the button is tapped while it is being made', async () => {
    globalThis.__isPro = true
    let made = 0, finish
    props = { onExport: () => new Promise((resolve) => { made++; finish = resolve }) }
    const first = button(render())
    const running = first.props.onClick(click)
    const busy = button(render())
    assert.equal(busy.props.disabled, true)
    assert.match(text(busy), /Preparing/)
    await first.props.onClick(click)
    assert.equal(made, 1)
    finish('timetable.pdf')
    await running
    assert.deepEqual(globalThis.__toasts, [['ok', 'Downloaded timetable.pdf']])
    assert.equal(button(render()).props.disabled, false)
    assert.equal(notice(render()), undefined)
  })
  test('is told calmly when the file cannot be made, and can try again', async () => {
    globalThis.__isPro = true
    let tries = 0
    props = { onExport: async () => { tries++; throw new Error('chunk failed to load') } }
    const quiet = console.error
    console.error = () => {}
    try {
      await button(render()).props.onClick(click)
      await button(render()).props.onClick(click)
    } finally { console.error = quiet }
    assert.equal(tries, 2)
    assert.equal(globalThis.__toasts[0][0], 'error')
    assert.doesNotMatch(globalThis.__toasts[0][1], /chunk|error/i)
  })
})

describe('what goes into each file', () => {
  const profile = { examDates: [{ subject: 'Biology' }] }
  test('the report gets every record, with sessions and quiz results', async () => {
    assert.equal(await exportProgressReport('u1', profile), 'report.pdf')
    assert.deepEqual(globalThis.__calls.map((c) => c.slice(0, 2)), [['attempts', 'u1'], ['mistakes', 'u1'], ['topics', 'u1'], ['sessions', 'u1'], ['quizzes', 'u1']])
    assert.deepEqual(globalThis.__made, [['report', profile, ['attempts'], ['topics'], ['mistakes'], profile.examDates, { sessions: ['sessions'], quizResults: ['quizzes'] }]])
  })
  test('the timetable gets the saved sessions and exam dates', async () => {
    assert.equal(await exportTimetable('u1', profile), 'timetable.pdf')
    assert.deepEqual(globalThis.__made, [['timetable', profile, ['sessions'], profile.examDates]])
  })
})
