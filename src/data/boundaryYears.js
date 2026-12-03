// src/data/boundaryYears.js
// Which exam years REALLY have grade-boundary figures for a board, subject, tier and level (newest first): the years a
// student may choose to grade a paper against. Pure: bundled data only (src/data/overrides.js adds the admin overrides).
//
// It asks getBoundaries() for each year and keeps the years that answer with their own figures (provenance.sourceYear is
// that year, and nothing was substituted). So a year is listed exactly when a later lookup for it returns that year's real
// figures: the lookup can never quietly hand back another year's numbers.
import { getBoundaries, AVAILABLE_YEARS } from './paperDatabase'

export function getBoundaryYears(board, subject, tier, level) {
  if (!board || !subject) return []
  const years = []
  for (const y of AVAILABLE_YEARS) {
    let found = null
    try { found = getBoundaries(board, subject, tier, y, level) } catch (e) { found = null }
    const p = found && found.provenance
    if (p && p.sourceYear === y && !p.fallback) years.push(y)
  }
  return years.sort((a, b) => b - a)
}
