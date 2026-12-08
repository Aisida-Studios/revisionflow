// src/utils/flashcardKeys.js
// What a key press should do on the flashcard screen (FlipCard in pages/Study.jsx). Pure, so tests can import it.
// Returns 'flip' | 'prev' | 'next' | 'rate1' | 'rate2' | 'rate3' | null (do nothing, let the browser have the key).
//
//   Space / Enter   flip the card, unless a button, link or the card itself has focus (those handle their own Space and Enter)
//   ArrowLeft/Right previous / next card, only when there is one
//   1, 2, 3         rate the card, only once it is flipped and rating is on
// Never while typing in a text box, never with Ctrl, Meta or Alt held, never for a held-down key (a long press would flip the
// card back and forth, or run through the deck), never while an IME is composing, and never for a key something else already handled.
export function flashcardKeyAction(e, { flipped, canRate, hasPrev, hasNext }) {
  if (!e || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return null
  const t = e.target
  const tag = t && t.tagName ? String(t.tagName).toLowerCase() : ''
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return null
  const onControl = !!(t && typeof t.closest === 'function' && t.closest('button, a, [role="button"]'))
  if (e.key === ' ' || e.key === 'Enter') return onControl ? null : 'flip'
  if (e.key === 'ArrowLeft') return hasPrev ? 'prev' : null
  if (e.key === 'ArrowRight') return hasNext ? 'next' : null
  if (flipped && canRate && (e.key === '1' || e.key === '2' || e.key === '3')) return 'rate' + e.key
  return null
}
