// src/utils/quizKeys.js
// What a key press does during a quiz question (TestMode in pages/Study.jsx). Pure, so tests can import it.
// Returns { type: 'option', index } | { type: 'next' } | null (do nothing, let the browser have the key).
//
//   1-4 or A-D   choose that option, for a multiple-choice question not yet answered, up to the number of options it has
//   Enter / →    go to the next question, once this one has a final result (Enter is left alone when a button or link has focus:
//                it presses that)
// Never while typing in a text box, never with Ctrl, Meta or Alt held, never for a held-down key (a long press would run through
// the questions), never while an IME is composing, and never for a key something else already handled.
export function quizKeyAction(e, { isMc, answered, optionCount, canAdvance }) {
  if (!e || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return null
  const t = e.target
  const tag = t && t.tagName ? String(t.tagName).toLowerCase() : ''
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return null
  const onControl = !!(t && typeof t.closest === 'function' && t.closest('button, a, [role="button"]'))
  if (isMc && !answered) {
    const k = String(e.key).toLowerCase()
    const i = k.length === 1 ? Math.max('1234'.indexOf(k), 'abcd'.indexOf(k)) : -1
    if (i >= 0 && i < optionCount) return { type: 'option', index: i }
  }
  if (canAdvance && (e.key === 'ArrowRight' || (e.key === 'Enter' && !onControl))) return { type: 'next' }
  return null
}
