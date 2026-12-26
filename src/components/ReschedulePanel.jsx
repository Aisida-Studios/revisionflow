// src/components/ReschedulePanel.jsx
// Shown on the Calendar when sessions were missed: preview where they could go, then move them (Pro). Moving one session
// by hand stays free. The Pro gate here is a soft one, since a student may always edit their own sessions.
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useIsPro, ProBadge } from './ProGate'
import UpgradeNotice from './UpgradeNotice'
import { entitlementMessage } from '../utils/entitlementsCore'
import { updateSession } from '../utils/firestore'
import { missedSessions, planReschedule } from '../utils/reschedule'
import { parseLocalDate } from '../utils/localDate'

const day = (value) => parseLocalDate(value).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const many = (n) => `${n} session${n === 1 ? '' : 's'}`
const tall = { minHeight: 44 }

export default function ReschedulePanel({ uid, profile, sessions, onMoved }) {
  const { isPro } = useIsPro()
  const [plan, setPlan] = useState(null)
  const [blocked, setBlocked] = useState(false)
  const [saving, setSaving] = useState(false)
  const missed = missedSessions(sessions)
  if (!missed.length) return null

  const preview = () => {
    if (!isPro) { setBlocked(true); return }
    setPlan(planReschedule({ sessions, availability: profile?.availability, examDates: profile?.examDates }))
  }

  async function apply() {
    setSaving(true)
    const done = []
    try {
      for (const move of plan.moves) {
        await updateSession(uid, move.id, move.to)
        done.push(move)
      }
      toast.success(`Moved ${many(done.length)}.`)
      setPlan(null)
    } catch (err) {
      console.error(err)
      toast.error(`Moved ${done.length} of ${plan.moves.length}. Please try again for the rest.`)
      setPlan(null)
    } finally {
      if (done.length) onMoved(done)
      setSaving(false)
    }
  }

  return (
    <section className="card" style={{ marginBottom: 14, minWidth: 0 }} aria-live="polite">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ fontWeight: 600 }}>{`You missed ${many(missed.length)} in the last two weeks.`}</span>
        {!plan && <button type="button" className="btn btn-secondary btn-sm" style={tall} onClick={preview}>Find new times{!isPro && <> <ProBadge /></>}</button>}
      </div>
      {blocked && <div style={{ marginTop: 10 }}><UpgradeNotice message={entitlementMessage('PRO_REQUIRED', 'timetableReschedule')} /></div>}
      {plan && (
        <>
          <ul style={{ margin: '12px 0', paddingLeft: 18, fontSize: '0.85rem', lineHeight: 1.7, overflowWrap: 'anywhere' }}>
            {plan.moves.map((m) => (
              <li key={m.id}>{`${m.session.title || m.session.subject}: ${day(m.session.date)} to ${day(m.to.date)} at ${m.to.start}`}</li>
            ))}
          </ul>
          {plan.unplaced.length > 0 && <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 10px' }}>{`${many(plan.unplaced.length)} did not fit in your study hours over the next two weeks, so ${plan.unplaced.length === 1 ? 'it stays' : 'they stay'} where ${plan.unplaced.length === 1 ? 'it is' : 'they are'}.`}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {plan.moves.length > 0 && <button type="button" className="btn btn-primary btn-sm" style={tall} onClick={apply} disabled={saving}>{saving ? 'Moving…' : `Move ${many(plan.moves.length)}`}</button>}
            <button type="button" className="btn btn-ghost btn-sm" style={tall} onClick={() => setPlan(null)} disabled={saving}>Cancel</button>
          </div>
        </>
      )}
    </section>
  )
}
