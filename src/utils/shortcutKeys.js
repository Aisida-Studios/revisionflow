// src/utils/shortcutKeys.js
// Pure matching for keyboard shortcuts. A binding's keys look like 'r', 'Space', 'ArrowLeft', '?', 'Mod+Enter' (Ctrl, or
// Cmd on a Mac) or a two-key sequence like 'g d'.
export const SEQUENCE_MS = 1000
const BUTTON_TYPES = ['button', 'submit', 'reset', 'checkbox', 'radio']

export const isMac = () => /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || '')
export const normalKey = (key) => (key === ' ' ? 'Space' : String(key).length === 1 ? String(key).toLowerCase() : String(key))

export function isTypingTarget(el) {
  if (!el) return false
  const tag = String(el.tagName || '').toUpperCase()
  if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true
  return tag === 'INPUT' && ![...BUTTON_TYPES, 'range', 'file', 'color'].includes(String(el.type || 'text').toLowerCase())
}

// Something that Space or Enter already "presses": a shortcut on those keys must not fire as well.
export function isActivatableTarget(el) {
  if (!el) return false
  const tag = String(el.tagName || '').toUpperCase()
  if (tag === 'BUTTON' || tag === 'SUMMARY' || (tag === 'A' && el.getAttribute?.('href') != null)) return true
  if (tag === 'INPUT' && BUTTON_TYPES.includes(String(el.type || '').toLowerCase())) return true
  return ['button', 'menuitem', 'tab', 'checkbox', 'switch'].includes(el.getAttribute?.('role'))
}

export function matches(keys, e, mac = false) {
  if (e.isComposing || e.repeat || e.altKey) return false
  const parts = keys === '+' ? ['+'] : keys.split('+')
  const key = normalKey(parts.pop())
  if (normalKey(e.key) !== key) return false
  if (parts.includes('Mod')) { if (mac ? !e.metaKey || e.ctrlKey : !e.ctrlKey || e.metaKey) return false } else if (e.ctrlKey || e.metaKey) return false
  // Shift only matters for letters and named keys: symbols such as ? need it on some keyboards and not others.
  return !(key.length > 1 || /[a-z]/.test(key)) || !!e.shiftKey === parts.includes('Shift')
}

export function shouldFire(binding, e, mac = false) {
  if (e.defaultPrevented || !matches(binding.keys, e, mac)) return false
  if (!binding.whileTyping && isTypingTarget(e.target)) return false
  const key = normalKey(e.key)
  return !((key === 'Space' || key === 'Enter') && !binding.keys.includes('Mod') && isActivatableTarget(e.target))
}

// bindings: newest first. pending: the first key of a sequence being typed. Returns { binding, pending }.
export function dispatch(bindings, e, pending, now, mac = false) {
  const key = normalKey(e.key)
  const plain = !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !e.isComposing && !isTypingTarget(e.target)
  if (pending && now - pending.at <= SEQUENCE_MS && plain) {
    const hit = bindings.find((b) => b.keys === `${pending.key} ${key}`)
    if (hit) return { binding: hit, pending: null }
  }
  const single = bindings.find((b) => !b.keys.includes(' ') && shouldFire(b, e, mac))
  if (single) return { binding: single, pending: null }
  const starts = plain && bindings.some((b) => b.keys.startsWith(`${key} `))
  return { binding: null, pending: starts ? { key, at: now } : null }
}

const NAMES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Space: 'Space', Enter: 'Enter' }
export function keyLabels(keys, mac = false) {
  if (keys.includes(' ')) return keys.split(' ').flatMap((k, i) => (i ? ['then', ...keyLabels(k, mac)] : keyLabels(k, mac)))
  return (keys === '+' ? ['+'] : keys.split('+')).map((k) => (k === 'Mod' ? (mac ? '⌘' : 'Ctrl') : NAMES[k] || (k.length === 1 ? k.toUpperCase() : k)))
}
