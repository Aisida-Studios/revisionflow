// src/hooks/useVersionCheck.js
// Wires the quiet version check (src/utils/versionCheck.js) to the page: a check when the app returns to the foreground (at most
// every 10 minutes), and a look at what is waiting whenever the route changes. Must be used inside the router and the timer
// provider (see VersionWatcher in App.jsx). On the dev server there is no hashed build to compare, so it does nothing.
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useTimer } from '../context/TimerContext'
import { buildPathOf, createVersionChecker, isTypingIn } from '../utils/versionCheck'

// A page that is still behind after it has just reloaded must never reload again in a loop: one reload a minute at most per tab.
// (sessionStorage, which goes with the tab; nothing of the student's is kept in it.)
const RELOAD_GUARD_KEY = 'rf-version-reload'
function reloadOncePerMinute() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0) < 60 * 1000) return
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()))
  } catch (e) { /* storage blocked: reload anyway, the ten-minute gap still applies */ }
  window.location.reload()
}

export default function useVersionCheck() {
  const { pathname } = useLocation()
  const timer = useTimer()
  // A running timer or an armed alarm is held only in memory, so a reload would lose it.
  const working = useRef(false)
  working.current = !!(timer && (timer.cdRunning || timer.swRunning || (timer.alarmTarget && !timer.alarmFired)))
  const checker = useRef(null)

  useEffect(() => {
    const script = document.querySelector('script[type="module"][src*="/assets/index-"]')
    const running = buildPathOf(script && script.getAttribute('src'))
    if (!running) return undefined
    const instance = createVersionChecker({
      running,
      fetchHtml: async () => {
        const res = await fetch('/index.html', { cache: 'no-store', credentials: 'same-origin' })
        return res.ok ? res.text() : null
      },
      isVisible: () => document.visibilityState === 'visible',
      isOnline: () => navigator.onLine !== false,
      isTyping: () => isTypingIn(document.activeElement),
      dialogOpen: () => !!document.querySelector('.modal-overlay, [role="dialog"], [aria-modal="true"]'),
      isWorking: () => working.current,
      pathname: () => window.location.pathname,
      reload: reloadOncePerMinute,
    })
    checker.current = instance
    const onVisible = () => { if (document.visibilityState === 'visible') instance.check() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { document.removeEventListener('visibilitychange', onVisible); checker.current = null }
  }, [])

  useEffect(() => { if (checker.current) checker.current.routeChanged() }, [pathname])
}
