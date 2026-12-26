// src/components/ShortcutsHelp.jsx
// The keyboard shortcut list for the current page. Opened with ? or from the profile menu ('rf:shortcuts' event).
import './ShortcutsHelp.css'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { currentShortcuts, useShortcuts } from '../hooks/useShortcuts'
import { keyLabels, isMac } from '../utils/shortcutKeys'

function grouped(bindings) {
  const groups = new Map()
  const seen = new Set()
  for (const b of bindings) {
    const id = `${b.keys}|${b.label}`
    if (seen.has(id) || !b.label) continue
    seen.add(id)
    const group = b.group || 'This page'
    groups.set(group, [...(groups.get(group) || []), b])
  }
  return [...groups]
}

export default function ShortcutsHelp() {
  const [list, setList] = useState(null)
  const close = useRef(null)
  const returnTo = useRef(null)
  const open = () => { returnTo.current = document.activeElement; setList(grouped(currentShortcuts())) }
  useShortcuts([{ keys: '?', label: 'Show this list', group: 'Anywhere', run: open }])

  useEffect(() => {
    window.addEventListener('rf:shortcuts', open)
    return () => window.removeEventListener('rf:shortcuts', open)
  }, [])

  useEffect(() => {
    if (!list) return undefined
    close.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); setList(null) }
      if (e.key === 'Tab') { e.preventDefault(); close.current?.focus() } // the close button is the only control
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); returnTo.current?.focus?.() }
  }, [list])

  if (!list) return null
  const mac = isMac()
  return createPortal(
    <div className="modal-overlay" onClick={() => setList(null)}>
      <div className="modal shortcuts" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title" id="shortcuts-title">Keyboard shortcuts</span>
          <button ref={close} type="button" className="btn btn-ghost btn-icon btn-sm shortcuts-close" aria-label="Close" onClick={() => setList(null)}><X size={16} /></button>
        </div>
        {list.map(([group, items]) => (
          <section key={group}>
            <h3 className="shortcuts-group">{group}</h3>
            <ul className="shortcuts-list">
              {items.map((b) => (
                <li key={`${b.keys}|${b.label}`}>
                  <span>{b.label}</span>
                  <span className="shortcuts-keys">{keyLabels(b.keys, mac).map((k, i) => (k === 'then' ? <span key={i}>then</span> : <kbd key={i}>{k}</kbd>))}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>,
    document.body,
  )
}
