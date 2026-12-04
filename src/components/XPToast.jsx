// src/components/XPToast.jsx
// Listens for 'xp-awarded' and 'streak-freeze-used' custom events dispatched by
// firestore.js and shows floating popups that animate upward and fade out.

import React, { useState, useEffect, useCallback } from 'react'
import { Zap, Snowflake } from 'lucide-react'

let _nextId = 1

export default function XPToast() {
  const [toasts, setToasts] = useState([])

  const addXpToast = useCallback((e) => {
    const { amount, reason } = e.detail || {}
    if (!amount || amount <= 0) return
    const id = _nextId++
    setToasts(prev => [...prev, { id, kind: 'xp', amount, reason }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 2200)
  }, [])

  const addFreezeToast = useCallback((e) => {
    const { streak } = e.detail || {}
    const id = _nextId++
    setToasts(prev => [...prev, { id, kind: 'freeze', streak }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3200) // a touch longer — it's a full sentence, not just "+20 XP"
  }, [])

  useEffect(() => {
    window.addEventListener('xp-awarded', addXpToast)
    window.addEventListener('streak-freeze-used', addFreezeToast)
    return () => {
      window.removeEventListener('xp-awarded', addXpToast)
      window.removeEventListener('streak-freeze-used', addFreezeToast)
    }
  }, [addXpToast, addFreezeToast])

  if (toasts.length === 0) return null

  return (
    <div className="above-mobile-nav" style={{
      position: 'fixed',
      '--fixed-bottom-offset': '80px',
      right: 24,
      maxWidth: 'calc(100vw - 48px)',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column-reverse',
      gap: 8,
      pointerEvents: 'none',
    }}>
      {toasts.map((t, i) => (
        <div
          key={t.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 7,
            padding: '9px 16px',
            borderRadius: 999,
            background: t.kind === 'freeze'
              ? 'linear-gradient(135deg, #0891b2, #06b6d4)'
              : 'var(--brand-gradient)',
            color: '#fff',
            fontWeight: 800,
            fontSize: '1rem',
            boxShadow: t.kind === 'freeze'
              ? '0 4px 20px rgba(8,145,178,0.5)'
              : '0 4px 20px rgba(34,197,94,0.5)',
            animation: 'xpFloatUp 2.2s ease forwards',
            userSelect: 'none',
          }}
        >
          {t.kind === 'freeze' ? (
            <>
              <Snowflake size={16} color="#fff" />
              <span style={{ whiteSpace: 'nowrap' }}>Streak freeze used</span>
              <span style={{ fontWeight: 400, fontSize: '0.82rem', opacity: 0.85 }}>
                · your {t.streak}-day streak is safe
              </span>
            </>
          ) : (
            <>
              <Zap size={16} color="#fff" fill="#fff" />
              <span style={{ whiteSpace: 'nowrap' }}>+{t.amount} XP</span>
              {t.reason && (
                <span style={{ fontWeight: 400, fontSize: '0.82rem', opacity: 0.85 }}>
                  · {t.reason}
                </span>
              )}
            </>
          )}
        </div>
      ))}
      <style>{`
        @keyframes xpFloatUp {
          0%   { opacity: 0;   transform: translateY(0px) scale(0.85); }
          15%  { opacity: 1;   transform: translateY(-8px) scale(1); }
          70%  { opacity: 1;   transform: translateY(-24px) scale(1); }
          100% { opacity: 0;   transform: translateY(-48px) scale(0.95); }
        }
      `}</style>
    </div>
  )
}
