// tests/client/mathToolbar.test.mjs
// The symbols toolbar under written answers (src/components/MathSymbolToolbar.jsx), rendered for real on the server: the first row,
// the two buttons that open the Greek and science rows (closed to start with), real accessible names, and the symbol lists themselves.
// (Opening a row needs a click; this file checks everything that can be checked without a browser.)
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const file = root + 'src/components/MathSymbolToolbar.jsx'
const out = join(mkdtempSync(join(tmpdir(), 'toolbar-')), 'bundle.cjs')
await build({
  stdin: { contents: `import { createElement } from 'react'; import { renderToString } from 'react-dom/server'; import Toolbar from ${JSON.stringify(file)}; export const html = (props) => renderToString(createElement(Toolbar, props))`, resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.jsx': 'jsx' }, outfile: out, logLevel: 'silent',
})
const { html } = createRequire(import.meta.url)(out)
const markup = html({ fieldRef: { current: null }, value: '', onChange() {} })
const source = readFileSync(file, 'utf8')
const list = (name) => JSON.parse('[' + source.match(new RegExp(`const ${name} = \\[([^\\]]*)\\]`))[1].replace(/'/g, '"') + ']')

describe('MathSymbolToolbar', () => {
  test('the first row has the twelve symbols and the two openers, every one a real button with a name', () => {
    const buttons = markup.match(/<button[^>]*>/g) || []
    assert.equal(buttons.length, 14)
    for (const b of buttons) { assert.match(b, /type="button"/); assert.match(b, /class="rf-sym-btn"/); assert.match(b, /aria-label="[^"]+"/) }
    assert.match(markup, /aria-label="x²"/)
    assert.match(markup, /aria-label="Greek letters"[^>]*aria-expanded="false"/)
    assert.match(markup, /aria-label="Science symbols"[^>]*aria-expanded="false"/)
  })

  test('the Greek and science rows are closed until asked for', () => {
    assert.doesNotMatch(markup, /aria-label="ω"/)
    assert.doesNotMatch(markup, /aria-label="⇌"/)
  })

  test('the Greek row has the letters a science student needs, each once; the science row has degrees, arrows, charges and subscripts, each once', () => {
    const greek = list('GREEK'), science = list('SCIENCE')
    for (const letter of ['α', 'β', 'λ', 'μ', 'ω', 'Δ', 'Ω', 'σ']) assert.ok(greek.includes(letter), letter)
    for (const sym of ['°', '≈', '≠', '→', '⇌', 'Å', '⁺', '⁻', '₂', '₄']) assert.ok(science.includes(sym), sym)
    assert.equal(new Set(greek).size, greek.length); assert.equal(new Set(science).size, science.length)
    for (const c of [...greek, ...science]) assert.equal(Array.from(c).length, 1, c)
  })
})
