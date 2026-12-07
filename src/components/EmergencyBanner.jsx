// src/components/EmergencyBanner.jsx
// Shows automatically when an exam is within 7 days

import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AlertTriangle, Zap } from 'lucide-react'

import { isExamDone, daysUntilExam } from '../utils/examUtils'

export default function EmergencyBanner() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const nextUrgentExam = useMemo(() => {
    return (profile?.examDates || [])
      .filter(g => !isExamDone(g.examDate) && daysUntilExam(g.examDate) <= 7)
      .sort((a, b) => daysUntilExam(a.examDate) - daysUntilExam(b.examDate))[0]
  }, [profile])

  if (!nextUrgentExam) return null

  const days = daysUntilExam(nextUrgentExam.examDate)
  const isToday = days === 0

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate('/emergency')}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          navigate('/emergency')
        }
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '14px 18px',
        borderRadius: 12,
        background: isToday ? 'rgba(239,68,68,0.15)' : 'rgba(239,68,68,0.08)',
        border: `2px solid ${isToday ? 'rgba(239,68,68,0.6)' : 'rgba(239,68,68,0.3)'}`,
        cursor: 'pointer',
        marginBottom: 16,
        transition: 'background 0.2s',
      }}
    >
      <AlertTriangle size={20} color="#ef4444" style={{ flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem', color: 'var(--danger-text, #ef4444)' }}>
          {isToday
            ? `Your ${nextUrgentExam.subject} exam is TODAY`
            : `${nextUrgentExam.subject} exam in ${days} day${days !== 1 ? 's' : ''}`}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Tap to open Emergency Mode — your revision plan for the last few days
        </p>
      </div>
      <div className="btn btn-primary btn-sm" style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
        <Zap size={12} /> Open
      </div>
    </div>
  )
}
