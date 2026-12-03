// tools/ownership/check.mjs
// Who owns which file, and a guard against two chats owning (or editing) the same one. Reads ownership.json beside it.
//   node tools/ownership/check.mjs                      check the whole repo: every file has exactly one owner (exit 1 if not), with a count per owner
//   node tools/ownership/check.mjs who <path>           the owner of a path, and the rule that decided it
//   node tools/ownership/check.mjs list <owner>         every file one owner has (A, B, C, topics, classes or frozen)
//   node tools/ownership/check.mjs --as <owner> changed <path> ...   before delivering: exit 1 if any path is not yours
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'ownership.json'), 'utf8'))

const toRegex = (glob) => new RegExp('^' + glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0000/g, '.*') + '$')
const rules = []
for (const [chat, def] of Object.entries(manifest.chats)) for (const p of def.patterns) rules.push({ owner: chat, pattern: p, re: toRegex(p) })
for (const p of manifest.frozen.patterns) rules.push({ owner: 'frozen', pattern: p, re: toRegex(p) })
const ignore = manifest.ignore.map(toRegex)
// Patterns a chat may list before any file matches them (reserved names): not reported as stale.
const reserved = new Set(Object.entries(manifest.chats).flatMap(([chat, def]) => (def.reserved || []).map(p => chat + '|' + p)))

const norm = (p) => p.replace(/\\/g, '/').replace(/^\.\//, '')
export function ownersOf(file) {
  const hits = rules.filter(r => r.re.test(file))
  const owners = [...new Set(hits.map(h => h.owner))]
  return { owners: owners.length ? owners : [manifest.default], rules: hits.map(h => h.pattern), explicitOwners: owners }
}
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name), rel = norm(path.relative(root, full))
    if (ignore.some(re => re.test(rel) || re.test(rel + '/x'))) continue
    if (e.isDirectory()) walk(full, out); else out.push(rel)
  }
  return out
}

const args = process.argv.slice(2)
let as = null
const ai = args.indexOf('--as'); if (ai >= 0) { as = args[ai + 1]; args.splice(ai, 2) }
const cmd = args[0]

if (cmd === 'who') {
  const r = ownersOf(norm(args[1] || ''))
  console.log(r.owners.join(' + '), r.rules.length ? `(rule: ${r.rules.join(', ')})` : `(default: nothing lists it, so ${manifest.default})`)
  process.exit(r.owners.length === 1 ? 0 : 1)
}
if (cmd === 'list') {
  const want = args[1]
  for (const f of walk(root).sort()) if (ownersOf(f).owners[0] === want) console.log(f)
  process.exit(0)
}
if (cmd === 'changed') {
  const paths = args.slice(1).map(norm), bad = []
  for (const p of paths) {
    const r = ownersOf(p)
    if (r.owners.length !== 1) bad.push(`${p}: claimed by ${r.owners.join(' and ')}`)
    else if (as && r.owners[0] !== as) bad.push(`${p}: belongs to ${r.owners[0]}, not ${as}${r.owners[0] === 'frozen' ? ' (nobody edits it)' : ' (send a request instead)'}`)
  }
  if (bad.length) { console.error('NOT YOURS:\n  ' + bad.join('\n  ')); process.exit(1) }
  console.log(`${paths.length} path(s) ok${as ? ' for ' + as : ''}`); process.exit(0)
}

// whole-repo check
const files = walk(root), counts = {}, overlaps = []
for (const f of files) {
  const r = ownersOf(f)
  if (r.owners.length > 1) overlaps.push(`${f}: ${r.owners.join(' and ')} (rules: ${r.rules.join(', ')})`)
  else counts[r.owners[0]] = (counts[r.owners[0]] || 0) + 1
}
const dead = rules.filter(r => !reserved.has(r.owner + '|' + r.pattern) && !files.some(f => r.re.test(f))).map(r => `${r.owner}: ${r.pattern}`)
console.log(`files: ${files.length}  ` + Object.entries(counts).map(([k, v]) => `${k}=${v}`).join('  '))
if (dead.length) console.log('patterns that match no file (stale?):\n  ' + dead.join('\n  '))
if (overlaps.length) { console.error('OVERLAP:\n  ' + overlaps.join('\n  ')); process.exit(1) }
console.log('ok: every file has exactly one owner')
