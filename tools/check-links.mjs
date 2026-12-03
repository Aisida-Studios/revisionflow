// tools/check-links.mjs
// Checks every external URL written in src/ (and optionally other folders).
// Dependency-free; needs Node 18+. Run it on your own computer (the sandbox cannot reach websites):
//
//   node tools/check-links.mjs                 # check all URLs in src/, write link-report.json and link-report.txt
//   node tools/check-links.mjs --dir src --dir netlify
//   node tools/check-links.mjs --only resourceLinks   # only files whose path contains this text
//   node tools/check-links.mjs --extract-only         # list the URLs found, make no requests
//
// Then paste link-report.txt back to Chat C.
//
// Statuses in the report:
//   OK        loaded, page title looks right
//   REDIRECT  loaded after redirects (final address shown; a redirect to a home page is flagged HOMEPAGE)
//   BAD       4xx / 5xx, network error, timeout, or a "not found" title
//   CHECK     bot-blocked (403, 429, 999) or login page: open by hand
//   SKIP      search-engine URLs and addresses built at run time (contain ${...} or end in a bare "q=")

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, extname } from 'node:path'

const args = process.argv.slice(2)
const dirs = []
let only = ''
let extractOnly = false
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dir') dirs.push(args[++i])
  else if (args[i] === '--only') only = args[++i] || ''
  else if (args[i] === '--extract-only') extractOnly = true
}
if (dirs.length === 0) dirs.push('src')

const EXTS = new Set(['.js', '.jsx', '.mjs', '.cjs', '.json', '.html', '.css'])
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const TIMEOUT_MS = 15000
const PER_HOST_DELAY_MS = 400
const CONCURRENCY = 8

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (EXTS.has(extname(p))) out.push(p)
  }
}

const files = []
for (const d of dirs) walk(d, files)

// url -> [{ file, line }]
const found = new Map()
const urlRe = /https?:\/\/[^\s'"`)<>\\]+/g
for (const f of files) {
  const rel = relative('.', f)
  if (only && !rel.includes(only)) continue
  const lines = readFileSync(f, 'utf8').split('\n')
  lines.forEach((text, idx) => {
    const m = text.match(urlRe)
    if (!m) return
    for (let u of m) {
      u = u.replace(/[.,;]+$/, '')
      if (!found.has(u)) found.set(u, [])
      found.get(u).push({ file: rel, line: idx + 1 })
    }
  })
}

const urls = [...found.keys()].sort()
console.log('Found ' + urls.length + ' distinct URLs in ' + files.length + ' files.')

function skipReason(u) {
  if (u.includes('${')) return 'built at run time'
  if (/^https?:\/\/$/.test(u)) return 'prefix only'
  if (/[?&]q=$/.test(u) || /[?&]search_query=$/.test(u)) return 'search prefix'
  if (/^https?:\/\/(www\.)?google\.[a-z.]+\/search/.test(u)) return 'search engine'
  if (/^https?:\/\/(www\.)?youtube\.com\/results/.test(u)) return 'search page'
  if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u)) return 'local address'
  if (/^https?:\/\/(www\.)?w3\.org\//.test(u)) return 'XML namespace'
  return ''
}

if (extractOnly) {
  for (const u of urls) console.log(u + '   ' + found.get(u).map(o => o.file + ':' + o.line).join(', '))
  process.exit(0)
}

const lastHit = new Map()
async function politeWait(host) {
  const now = Date.now()
  const next = Math.max(now, (lastHit.get(host) || 0) + PER_HOST_DELAY_MS)
  lastHit.set(host, next)
  if (next > now) await new Promise(r => setTimeout(r, next - now))
}

const NOT_FOUND_TITLE = /(page not found|404|not found|no longer available|can.?t be found|error)/i
const LOGIN_HINT = /(sign in|log in|login|create an account)/i

function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  return m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 120) : ''
}

function isHome(finalUrl) {
  try {
    const x = new URL(finalUrl)
    return x.pathname === '/' || x.pathname === ''
  } catch {
    return false
  }
}

async function check(u) {
  const reason = skipReason(u)
  if (reason) return { url: u, status: 'SKIP', note: reason }
  let host = ''
  try { host = new URL(u).host } catch { return { url: u, status: 'BAD', note: 'not a valid URL' } }
  await politeWait(host)
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(u, {
      method: 'GET',
      redirect: 'follow',
      signal: ctl.signal,
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-GB,en;q=0.9' },
    })
    const code = res.status
    const finalUrl = res.url
    const ctype = res.headers.get('content-type') || ''
    let title = ''
    if (ctype.includes('html')) title = titleOf((await res.text()).slice(0, 200000))
    else await res.body?.cancel()
    const redirected = finalUrl !== u
    const base = { url: u, code, finalUrl: redirected ? finalUrl : '', title }
    if ([403, 429, 999].includes(code)) return { ...base, status: 'CHECK', note: 'blocked for scripts; open by hand' }
    if (code >= 400) return { ...base, status: 'BAD', note: 'HTTP ' + code }
    if (title && NOT_FOUND_TITLE.test(title) && !/^\s*$/.test(title) && code !== 200) return { ...base, status: 'BAD', note: 'not-found title' }
    if (title && /^(page not found|404|not found)\b/i.test(title)) return { ...base, status: 'BAD', note: 'not-found title' }
    if (redirected && isHome(finalUrl) && !isHome(u)) return { ...base, status: 'REDIRECT', note: 'HOMEPAGE: the page may have moved' }
    if (title && LOGIN_HINT.test(title) && redirected) return { ...base, status: 'CHECK', note: 'looks like a login page' }
    return { ...base, status: redirected ? 'REDIRECT' : 'OK' }
  } catch (e) {
    const note = e?.name === 'AbortError' ? 'timeout after ' + TIMEOUT_MS / 1000 + 's' : String(e?.cause?.code || e?.message || e)
    return { url: u, status: 'BAD', note }
  } finally {
    clearTimeout(timer)
  }
}

const results = []
let next = 0
async function worker() {
  while (next < urls.length) {
    const i = next++
    const r = await check(urls[i])
    r.where = found.get(urls[i]).slice(0, 4).map(o => o.file + ':' + o.line)
    results[i] = r
    process.stdout.write('\r' + (i + 1) + '/' + urls.length + ' ')
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
process.stdout.write('\n')

const order = { BAD: 0, CHECK: 1, REDIRECT: 2, OK: 3, SKIP: 4 }
results.sort((a, b) => order[a.status] - order[b.status] || a.url.localeCompare(b.url))

const count = s => results.filter(r => r.status === s).length
const lines = []
lines.push('Link report ' + new Date().toISOString())
lines.push('OK ' + count('OK') + ' | REDIRECT ' + count('REDIRECT') + ' | CHECK ' + count('CHECK') + ' | BAD ' + count('BAD') + ' | SKIP ' + count('SKIP'))
lines.push('')
for (const r of results) {
  if (r.status === 'OK' || r.status === 'SKIP') continue
  lines.push('[' + r.status + '] ' + r.url)
  if (r.note && !/^HTTP /.test(r.note)) lines.push('    ' + r.note)
  if (r.code) lines.push('    HTTP ' + r.code)
  if (r.finalUrl) lines.push('    -> ' + r.finalUrl)
  if (r.title) lines.push('    title: ' + r.title)
  lines.push('    in: ' + r.where.join(', '))
}
lines.push('')
lines.push('OK pages (url | title):')
for (const r of results) if (r.status === 'OK') lines.push('  ' + r.url + ' | ' + (r.title || '(no title)'))

writeFileSync('link-report.json', JSON.stringify(results, null, 2))
writeFileSync('link-report.txt', lines.join('\n') + '\n')
console.log('Wrote link-report.txt and link-report.json')
console.log(lines.slice(0, 2).join('\n'))
