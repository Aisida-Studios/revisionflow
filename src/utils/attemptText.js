// src/utils/attemptText.js
// Text helpers for a logged paper attempt that sit beside src/utils/paperLabel.js. paperLabel.js names a paper (paperTitle,
// paperShort, paperYearText, paperGroupKey, isUnofficial); these cover the rest: the name a student gives an unofficial paper,
// the Paper column of a table, the All / Official / Unofficial filter, and the wording used inside an AI prompt.
// Pure functions: the only import is paperLabel.js.
import { isUnofficial, paperShort, paperTitle } from './paperLabel'

export const PAPER_NAME_MAX = 60   // the longest name an unofficial paper can be given

// A paper name as the student typed it, made safe to store and to print: one line, single spaces, no control characters, at
// most PAPER_NAME_MAX characters (cut on whole characters, never through an emoji). '' when there is nothing usable.
export function cleanPaperName(name) {
  if (typeof name !== 'string') return ''
  // eslint-disable-next-line no-control-regex
  const flat = name.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
  const chars = Array.from(flat)
  return chars.length > PAPER_NAME_MAX ? chars.slice(0, PAPER_NAME_MAX).join('').trimEnd() : flat
}

// The Paper column of a table: "P2" for an official paper, the (shortened) name for an unofficial one, '' when unknown.
export function paperNumberText(a) {
  if (!a) return ''
  if (isUnofficial(a)) return paperShort(a)
  return a.paper != null && a.paper !== '' ? 'P' + a.paper : ''
}

// For the All / Official / Unofficial filter. Any other value means "all".
export function paperKindMatches(a, kind) {
  if (!kind || kind === 'all') return true
  if (!a) return false
  const unofficial = isUnofficial(a)
  if (kind === 'unofficial') return unofficial
  if (kind === 'official') return !unofficial
  return true
}

// How a paper is named inside an AI prompt: like paperTitle, but the student's own wording is flattened to one line and cut
// to PAPER_NAME_MAX characters, so a name can never add lines of its own to a prompt.
export function paperPromptText(a) {
  if (!a) return ''
  if (isUnofficial(a)) {
    const name = cleanPaperName(a.paperName)
    return name ? name + ' (unofficial)' : 'Unofficial paper'
  }
  return paperTitle(a)
}
