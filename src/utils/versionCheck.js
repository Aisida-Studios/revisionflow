// src/utils/versionCheck.js
// The quiet version check. After every deploy the build's files get new names (Vite writes the main module as
// /assets/index-<hash>.js) and the old files are deleted, so an app that was already open (the installed phone app especially)
// asks for names that no longer exist the first time it opens a page it had not loaded. This finds out that a newer build is
// on the server and reloads at a moment when it will not cost the student anything.
//
// This file is the logic and has no browser dependency: every browser fact (the clock, whether the page is visible, what has
// focus, the fetch) is passed in, so tests/utils.test.js runs it with fakes. src/hooks/useVersionCheck.js wires it to the page.

export const VERSION_CHECK_GAP_MS = 10 * 60 * 1000      // never check more often than this
// Pages where work is usually in progress and held only in memory (a study session, a timer, an AI conversation). A newer
// build waits there until the student moves to another page.
export const BUSY_ROUTES = ['/study', '/timer', '/ai']
const BUILD_PATH = /\/assets\/index-[A-Za-z0-9_-]+\.js/

// '/assets/index-<hash>.js' from a script address of any form (a full URL, with a query string...), or null.
export function buildPathOf(src) {
  if (typeof src !== 'string') return null
  const found = src.match(BUILD_PATH)
  return found ? found[0] : null
}

// The main module the page at `html` loads: the first <script type="module" src=".../assets/index-<hash>.js">, whatever the
// order of its attributes. Anything else (other scripts, preloads, the JSON-LD block) is ignored.
export function latestBuildPath(html) {
  if (typeof html !== 'string') return null
  for (const tag of html.match(/<script\b[^>]*>/gi) || []) {
    if (!/\btype\s*=\s*["']module["']/i.test(tag)) continue
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)
    const path = src && buildPathOf(src[1])
    if (path) return path
  }
  return null
}

export const isNewBuild = (running, latest) => !!running && !!latest && running !== latest

// Only while the page is visible and online, and at most once every `gapMs`. lastCheckAt 0 means never checked.
export function shouldCheckNow({ now, lastCheckAt = 0, gapMs = VERSION_CHECK_GAP_MS, visible = true, online = true }) {
  if (!visible || !online) return false
  return !lastCheckAt || now - lastCheckAt >= gapMs
}

// Is the student typing? True for a text-like input, a textarea or an editable region; false for a button, a checkbox, a select.
const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'datetime-local', 'time', 'month', 'week'])
export function isTypingIn(el) {
  if (!el || typeof el !== 'object') return false
  const tag = String(el.tagName || '').toUpperCase()
  if (tag === 'TEXTAREA') return true
  if (tag === 'INPUT') return TEXT_INPUT_TYPES.has(String(el.type || 'text').toLowerCase())
  return el.isContentEditable === true
}

export function isBusyRoute(pathname) {
  const p = String(pathname || '')
  return BUSY_ROUTES.some(route => p === route || p.startsWith(route + '/'))
}

// Whether to reload right now, given a newer build exists. Never while a text box has focus, a dialog is open, or a timer or
// alarm is running (all of that lives only in memory). Otherwise at once, except on a busy page, where it waits for the next
// route change.
export function reloadNow({ newBuild, typing = false, dialogOpen = false, working = false, busyRoute = false, routeChanged = false }) {
  if (!newBuild || typing || dialogOpen || working) return false
  return routeChanged || !busyRoute
}

// The checker. check() is called when the app returns to the foreground; routeChanged() when the route changes.
//   check() -> 'skipped' | 'current' | 'reloading' | 'waiting' | 'failed'
// A build found while something is in progress is remembered ('waiting') and loaded at the next route change that is safe.
export function createVersionChecker({
  running, fetchHtml, reload, now = Date.now,
  isVisible = () => true, isOnline = () => true, isTyping = () => false, dialogOpen = () => false, isWorking = () => false, pathname = () => '/',
}) {
  let lastCheckAt = 0
  let checking = false
  let waiting = false
  let reloading = false

  const tryReload = (routeChanged) => {
    if (!waiting || reloading) return false
    const go = reloadNow({ newBuild: true, typing: isTyping(), dialogOpen: dialogOpen(), working: isWorking(), busyRoute: isBusyRoute(pathname()), routeChanged })
    if (go) { reloading = true; reload() }
    return go
  }

  return {
    get waiting() { return waiting },
    async check() {
      if (!running || checking || reloading) return 'skipped'
      if (!shouldCheckNow({ now: now(), lastCheckAt, visible: isVisible(), online: isOnline() })) return 'skipped'
      checking = true
      lastCheckAt = now()
      try {
        const latest = latestBuildPath(await fetchHtml())
        if (!isNewBuild(running, latest)) return 'current'
        waiting = true
        return tryReload(false) ? 'reloading' : 'waiting'
      } catch (e) {
        return 'failed'                      // offline, or a blip: the next return to the foreground tries again
      } finally {
        checking = false
      }
    },
    routeChanged() { return tryReload(true) },
  }
}
