// src/utils/attemptGrade.js
// Grading ONE past paper against a boundary set - the single place that decides how.
//
// Boundary sets are usually out of the whole subject (e.g. 240 for three 80-mark papers) while a
// paper is worth less (e.g. 80), so the paper's mark is compared by PERCENTAGE (see
// scaleBoundariesToPaper in data/paperDatabase.js). Comparing the raw mark - 75 against marks out of
// 240 - is what used to turn 75/80 into a grade 4.
//
// Where a paper's boundaries come from is recorded on the attempt (boundarySource):
//   'official'  the boundaries of the paper's own exam year
//   'year'      another year's boundaries that the student chose (boundaryYear): always an estimate for this paper
//   'custom'    figures the student typed in (customBoundaries): never presented as official
// A paper with no year of its own (an unofficial one: a mock, a practice paper) can only use 'year' or 'custom'.
// Nothing here ever looks boundaries up with a missing year: data/paperDatabase.js answers a null year with 2025's
// figures and calls them verified, so a lookup year is only ever a real one (see boundaryLookupYear).
import { calculateGradeFromBoundaries } from '../data/paperDatabase'
import { isUnofficial } from './paperLabel'

const CUSTOM_SOURCE = 'Student-entered boundaries'
const CHOSEN_YEAR_SOURCE = 'Boundaries from a year you chose'

export const BOUNDARY_SOURCES = Object.freeze(['official', 'year', 'custom'])

// A real exam year as a number, or null. (A blank, a zero, text and a missing year are all "no year".)
function validYear(y) {
  if (typeof y !== 'number' && typeof y !== 'string') return null
  const n = Number(y)
  return Number.isInteger(n) && n >= 1990 && n <= 2100 ? n : null
}

// The provenance of a grade worked out from another year's boundaries that the student chose.
function chosenYearBase(boundarySet, chosenYear) {
  const chosen = validYear(chosenYear)
  const from = validYear(boundarySet && boundarySet.provenance && boundarySet.provenance.sourceYear)
  const shown = from ?? chosen
  const label = shown
    ? `Graded with ${shown} boundaries you chose.${chosen && from && chosen !== from ? ` (There were no ${chosen} figures.)` : ''} This is an estimate, not an official result for this paper.`
    : 'Graded with boundaries from a year you chose. This is an estimate, not an official result for this paper.'
  return { requestedYear: chosen, sourceYear: from ?? chosen, verified: false, estimated: true, source: CHOSEN_YEAR_SOURCE, label }
}

// -> { grade, gradeProvenance } for a score out of maxMarks.
//   source 'official' (default): the boundary set's own provenance is used.
//   source 'year': the set is another year's, chosen by the student (chosenYear); always labelled an estimate.
//   source 'custom', or custom = true: the set is figures the student typed in; never presented as official.
export function gradePaper({ score, maxMarks, boundarySet, custom = false, year = null, source = 'official', chosenYear = null }) {
  const s = Number(score), max = Number(maxMarks)
  if (!boundarySet || !(max > 0) || !Number.isFinite(s)) return { grade: null, gradeProvenance: null }
  const grade = calculateGradeFromBoundaries(s, boundarySet, max)
  const scaledFrom = boundarySet.maxMarks && Number(boundarySet.maxMarks) !== max ? Number(boundarySet.maxMarks) : null
  const own = custom || source === 'custom'
  const base = own
    ? { requestedYear: Number(year) || null, sourceYear: null, verified: false, estimated: true, source: CUSTOM_SOURCE, label: 'Grade from boundaries you entered' }
    : source === 'year'
      ? chosenYearBase(boundarySet, chosenYear)
      : (boundarySet.provenance || null)
  if (!base) return { grade, gradeProvenance: null }
  return {
    grade,
    gradeProvenance: {
      requestedYear: base.requestedYear ?? null, sourceYear: base.sourceYear ?? null,
      verified: !!base.verified, estimated: !!base.estimated || !!scaledFrom,
      source: base.source,
      label: base.label + (scaledFrom && !own ? ` Converted by percentage from the whole-subject total (${scaledFrom}) to this paper (${max}).` : ''),
      ...(scaledFrom && !own ? { scaledFrom } : {}),
    },
  }
}

// A saved attempt whose grade was produced by the old behaviour (raw mark against whole-subject
// boundaries) and is therefore wrong. Returns { grade } with the corrected grade, or null to leave
// it alone. A grade is only touched when it EXACTLY matches what the old behaviour would have saved
// and differs from the correct one, so grades from custom boundaries or typed by hand are safe.
// Only an attempt graded with the official boundaries of its own year can have been graded that way.
export function staleGradeFix(attempt, boundarySet) {
  if (!attempt || !boundarySet) return null
  if (boundarySourceOf(attempt) !== 'official' || isUnofficial(attempt)) return null
  const max = Number(attempt.maxMarks), score = Number(attempt.score)
  if (!(max > 0) || !Number.isFinite(score) || !boundarySet.maxMarks || Number(boundarySet.maxMarks) === max) return null
  const oldGrade = calculateGradeFromBoundaries(score, boundarySet)            // raw mark, as it used to be saved
  const correct  = calculateGradeFromBoundaries(score, boundarySet, max)
  return attempt.grade === oldGrade && oldGrade !== correct ? { grade: correct } : null
}

// The boundary set an attempt was graded with when it used the student's own boundaries.
export function customBoundarySetFor(attempt) {
  if (!Array.isArray(attempt?.customBoundaries) || !attempt.customBoundaries.length) return null
  return {
    boundaries: attempt.customBoundaries,
    maxMarks: Number(attempt.customBoundariesMax) || Number(attempt.maxMarks),
    grades: attempt.customGrades || undefined,
  }
}

// Where an attempt's boundaries came from. An older attempt has no boundarySource: it used the student's own figures if it
// kept them (or says so in its provenance), and the official boundaries otherwise.
export function boundarySourceOf(attempt) {
  const saved = attempt && attempt.boundarySource
  if (BOUNDARY_SOURCES.includes(saved)) return saved
  if (customBoundarySetFor(attempt)) return 'custom'
  if (attempt && attempt.gradeProvenance && attempt.gradeProvenance.source === CUSTOM_SOURCE) return 'custom'
  return 'official'
}

// The exam year whose boundaries to LOOK UP for an attempt, or null when nothing should be looked up at all:
//   official  the paper's own year (null for an unofficial paper, or one with no usable year)
//   year      the year the student chose (boundaryYear), never the paper's own year
//   custom    nothing: the figures are saved on the attempt
export function boundaryLookupYear(attempt) {
  const source = boundarySourceOf(attempt)
  if (source === 'custom') return null
  if (source === 'year') return validYear(attempt && attempt.boundaryYear)
  if (!attempt || isUnofficial(attempt)) return null
  return validYear(attempt.year)
}

// What to do with an attempt's grade after its score, total or year was edited:
//   { mode: 'keep' }                         leave the grade as it is (nothing to grade it against)
//   { mode: 'custom', set }                  grade it again against the student's own saved figures
//   { mode: 'lookup', year, source }         grade it again against the boundaries of this real year
// An official paper follows its own year, including an edited one. A paper graded with a chosen year keeps that year however
// the paper's own year is edited. A year that is not real never produces a lookup.
export function regradePlan(attempt, updated) {
  const source = boundarySourceOf(attempt)
  if (source === 'custom') {
    const set = customBoundarySetFor(attempt)
    return set ? { mode: 'custom', set } : { mode: 'keep' }
  }
  if (source === 'year') {
    const year = validYear(attempt && attempt.boundaryYear)
    return year ? { mode: 'lookup', year, source: 'year' } : { mode: 'keep' }
  }
  if (!attempt || isUnofficial(attempt)) return { mode: 'keep' }
  const year = validYear(updated && updated.year != null ? updated.year : attempt.year)
  return year ? { mode: 'lookup', year, source: 'official' } : { mode: 'keep' }
}

// The years a student may pick under "another year": the years that really have figures, newest first, without the paper's
// own year when that is already offered as the official choice. Anything that is not a real year is dropped.
export function otherBoundaryYears(yearOptions, officialOwn, ownYear) {
  const own = validYear(ownYear)
  const seen = new Set(), out = []
  for (const y of Array.isArray(yearOptions) ? yearOptions : []) {
    const n = validYear(y)
    if (n === null || seen.has(n)) continue
    seen.add(n)
    if (officialOwn && own !== null && n === own) continue
    out.push(n)
  }
  return out.sort((a, b) => b - a)
}

// Which boundary source is in use, from what is possible and what the student picked -> { source, year }.
// A pick is kept only while it is still possible (official only when the paper has official figures of its own; another
// year only while there are years to pick from, and a year that is no longer offered falls back to the newest). With no pick,
// or none that still works: the official figures if the paper has them, else the newest year that has figures, else the
// student's own.
export function pickBoundarySource({ officialOwn = false, otherYears = [], pickedSource = null, pickedYear = null } = {}) {
  const years = (Array.isArray(otherYears) ? otherYears : []).map(validYear).filter(y => y !== null)
  const newest = years.length ? Math.max(...years) : null
  if (pickedSource === 'custom') return { source: 'custom', year: null }
  if (pickedSource === 'official' && officialOwn) return { source: 'official', year: null }
  if (pickedSource === 'year' && newest !== null) {
    const y = validYear(pickedYear)
    return { source: 'year', year: y !== null && years.includes(y) ? y : newest }
  }
  if (officialOwn) return { source: 'official', year: null }
  if (newest !== null) return { source: 'year', year: newest }
  return { source: 'custom', year: null }
}

// The figures a student typed as their own boundaries (one per grade, highest grade first; '' or null = none), checked before
// any grade is worked out from them -> { ok, hasAny, set, message }.
//   hasAny false  nothing was typed: the paper is saved without a grade (never an automatic "U")
//   ok false      a figure is not a whole number from 0 to the paper's total, or a lower grade needs MORE marks than a
//                 higher one; `message` says which
export function validateOwnBoundaries(figures, maxMarks) {
  const max = Number(maxMarks)
  const set = Array.from(Array.isArray(figures) ? figures : [], v => (v === '' || v == null ? null : Number(v)))
  const typed = set.filter(v => v !== null)
  if (!typed.length) return { ok: true, hasAny: false, set, message: '' }
  if (typed.some(v => !Number.isInteger(v) || v < 0 || (max > 0 && v > max))) {
    return { ok: false, hasAny: true, set, message: `Boundaries must be whole numbers from 0 to ${max > 0 ? max : 'the total marks'}.` }
  }
  for (let i = 1; i < typed.length; i++) {
    if (typed[i] > typed[i - 1]) return { ok: false, hasAny: true, set, message: 'A lower grade cannot need more marks than the grade above it.' }
  }
  return { ok: true, hasAny: true, set, message: '' }
}
