// src/hooks/useShortcuts.js
// One keydown listener for the whole app. The newest registration wins, and shortcuts pause while a dialog is open
// (unless the binding says inModal). Bindings: { keys, label, group, run, inModal?, whileTyping?, info? }. info bindings
// never fire: they are for keys a page handles itself, so the cheat sheet can list them.
import { useEffect, useRef } from 'react'
import { dispatch, isMac } from '../utils/shortcutKeys'

const MODAL = '.modal-overlay, [role="dialog"], [aria-modal="true"]'
const layers = []
let pending = null

function onKey(e) {
  const blocked = !!document.querySelector(MODAL)
  const active = []
  for (let i = layers.length - 1; i >= 0; i--) {
    for (const b of layers[i].current) if (!b.info && (!blocked || b.inModal)) active.push(b)
  }
  const result = dispatch(active, e, pending, Date.now(), isMac())
  pending = result.pending
  // run returns false when it had nothing to do, so the key keeps its normal meaning
  if (result.binding && result.binding.run(e) !== false) e.preventDefault()
}

export const currentShortcuts = () => layers.flatMap((l) => l.current)

// Keys for a dialog: Escape closes, Ctrl or Cmd with Enter saves (submitting its form unless onSave is given), and with
// enterSaves, Enter in a one-line box saves too (not in a box with suggestions, where Enter picks one).
export function useDialogKeys(onClose, { onSave, enterSaves = false, enabled = true } = {}) {
  const save = (e) => {
    if (onSave) return onSave()
    const form = e.target?.closest?.('form') || document.querySelector('.modal-overlay form')
    return form ? form.requestSubmit() : false
  }
  const dialog = { group: 'In a form', inModal: true, whileTyping: true }
  useShortcuts([
    { ...dialog, keys: 'Escape', label: 'Close', run: onClose },
    { ...dialog, keys: 'Mod+Enter', label: 'Save', run: save },
    ...(enterSaves ? [{ ...dialog, keys: 'Enter', run: (e) => (e.target?.tagName === 'INPUT' && !e.target.getAttribute('list') ? save(e) : false) }] : []),
  ], enabled)
}

export function useShortcuts(bindings, enabled = true) {
  const ref = useRef(bindings)
  ref.current = bindings
  useEffect(() => {
    if (!enabled) return undefined
    if (!layers.length) window.addEventListener('keydown', onKey)
    layers.push(ref)
    return () => {
      layers.splice(layers.indexOf(ref), 1)
      if (!layers.length) window.removeEventListener('keydown', onKey)
    }
  }, [enabled])
}
