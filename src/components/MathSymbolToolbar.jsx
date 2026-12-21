// src/components/MathSymbolToolbar.jsx
// Drop-in row of maths symbol buttons for a text input/textarea. Pass a ref to the actual DOM
// node plus the field's current value and onChange so symbols insert at the cursor position
// rather than always at the end. αβγ opens a row of Greek letters, x₂ a row of science symbols.
import { useState } from 'react'

const SYMBOLS = [
  { label: 'x²', insert: '²' },
  { label: 'x³', insert: '³' },
  { label: '√',  insert: '√' },
  { label: 'π',  insert: 'π' },
  { label: '≤',  insert: '≤' },
  { label: '≥',  insert: '≥' },
  { label: '±',  insert: '±' },
  { label: '÷',  insert: '÷' },
  { label: '×',  insert: '×' },
  { label: 'θ',  insert: 'θ' },
  { label: 'Δ',  insert: 'Δ' },
  { label: '∞',  insert: '∞' },
]
const GREEK = ['α', 'β', 'γ', 'δ', 'ε', 'θ', 'λ', 'μ', 'ν', 'π', 'ρ', 'σ', 'τ', 'φ', 'ψ', 'ω', 'Γ', 'Δ', 'Σ', 'Φ', 'Ψ', 'Ω']
const SCIENCE = ['°', '≈', '≠', '→', '⇌', 'Å', '⁺', '⁻', '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

export default function MathSymbolToolbar({ fieldRef, value, onChange }) {
  const [more, setMore] = useState(null)   // null | 'greek' | 'science': one extra row open at a time

  function insertSymbol(symbol) {
    const el = fieldRef?.current
    const current = value ?? ''
    const start = el?.selectionStart ?? current.length
    const end   = el?.selectionEnd   ?? current.length
    const newValue = current.slice(0, start) + symbol + current.slice(end)
    onChange(newValue)
    if (el) {
      requestAnimationFrame(() => {
        el.focus()
        const pos = start + symbol.length
        el.setSelectionRange(pos, pos)
      })
    }
  }

  // onMouseDown preventDefault keeps the field focused and its selection intact when a button is pressed, so a symbol lands at the cursor.
  const keepFocus = e => e.preventDefault()
  const symbolButton = (label, insert) => (
    <button key={label} type="button" className="rf-sym-btn" aria-label={label}
      onMouseDown={keepFocus} onClick={() => insertSymbol(insert)}>
      {label}
    </button>
  )
  const toggleButton = (id, label, name) => (
    <button type="button" className="rf-sym-btn" aria-label={name} aria-expanded={more === id}
      onMouseDown={keepFocus} onClick={() => setMore(m => (m === id ? null : id))}>
      {label}
    </button>
  )

  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {SYMBOLS.map(s => symbolButton(s.label, s.insert))}
        {toggleButton('greek', 'αβγ', 'Greek letters')}
        {toggleButton('science', 'x₂', 'Science symbols')}
      </div>
      {more && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
          {(more === 'greek' ? GREEK : SCIENCE).map(c => symbolButton(c, c))}
        </div>
      )}
    </div>
  )
}
