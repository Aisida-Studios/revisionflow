// src/components/ExportButton.jsx
// The download button for the Pro PDFs. The gate is a soft one: the PDF is made in the browser, so this decides what the
// screen offers, it is not a security boundary.
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, Loader, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useIsPro, ProBadge } from './ProGate'
import UpgradeNotice from './UpgradeNotice'
import { entitlementMessage } from '../utils/entitlementsCore'

// onExport makes the file and may return its name. feature is a proOnly key: 'exports' or 'parentReport'.
export default function ExportButton({ onExport, feature = 'exports', label = 'PDF', iconOnly = false, className = 'btn btn-secondary btn-sm' }) {
  const { isPro } = useIsPro()
  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const running = useRef(false)
  const trigger = useRef(null)
  const titleId = useId()

  const close = () => { setBlocked(false); trigger.current?.focus() }

  useEffect(() => {
    if (!blocked) return undefined
    const onKey = (e) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [blocked])

  async function handleClick(event) {
    event.stopPropagation()
    if (!isPro) { setBlocked(true); return }
    if (running.current) return // a second tap while the first file is still being made
    running.current = true
    setBusy(true)
    try {
      const name = await onExport()
      toast.success(name ? `Downloaded ${name}` : 'PDF downloaded')
    } catch (err) {
      console.error(err)
      toast.error('The PDF could not be made. Check your connection and try again.')
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  const icon = busy
    ? <Loader size={iconOnly ? 13 : 14} style={{ animation: 'spin 0.7s linear infinite' }} />
    : <Download size={iconOnly ? 13 : 14} />

  return (
    <>
      <button
        type="button" ref={trigger} className={className} onClick={handleClick} disabled={busy} aria-busy={busy}
        aria-label={iconOnly ? label : undefined} title={iconOnly ? `${label}${isPro ? '' : ' (Pro)'}` : undefined}
      >
        {icon}
        {!iconOnly && <> {busy ? 'Preparing…' : label}{!isPro && <> <ProBadge /></>}</>}
      </button>
      {blocked && createPortal(
        <div className="modal-overlay" onClick={(e) => { e.stopPropagation(); close() }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title" id={titleId}>{feature === 'parentReport' ? 'Progress report' : 'PDF download'}</span>
              <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Close" style={{ minWidth: 44, minHeight: 44 }} autoFocus onClick={close}><X size={16} /></button>
            </div>
            <UpgradeNotice message={entitlementMessage('PRO_REQUIRED', feature)} />
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
