// src/data/topics.js
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT NOTES (v3 — full audit, depth pass, AS-Level tier added)
// Sources:
//   Maths      → Corbettmaths topic list (corbettmaths.com/contents); official spec content lists
//   Sciences   → Cognito topic list (cognitoedu.org); official spec content lists; required practicals lists
//   CS         → Official AQA/OCR/Edexcel/Eduqas specifications; CSNewbs / 101Computing subtopic naming
//   English    → Official spec anthology/set-text lists; CGP guides for AO-mapped subtopic naming
//   Humanities/Social Sciences → Official specs; Seneca/Tutor2u/PMT subtopic naming for options
//   Languages  → Official theme/sub-theme lists (all reformed GCSE/A-level MFL specs share a common
//                DfE-prescribed theme structure); Seneca for grammar subtopic naming
//   Others     → Official exam board published specifications (2025–27 teaching cycles)
//
// FIXES APPLIED vs v2:
//   - OCR A-Level "Biology A (Salters-Nuffield)" was WRONG — Salters-Nuffield is an Edexcel brand
//     (9BN0). OCR's context-led equivalent is Biology B (Advancing Biology, H422). The topic content
//     already present matched standard OCR Biology A (H420). Key renamed to plain 'Biology' (and
//     OCR Chemistry A / Physics A likewise to 'Chemistry' / 'Physics') to match subjects.js's
//     board-agnostic naming — see v4 notes below for why. Consider adding 'Biology B (Advancing
//     Biology)' as a separate subject later if the app ever needs to distinguish OCR's two Biology routes.
//   - AQA GCSE/A-Level: every subject audited against the live spec content list and expanded with
//     additional granular subtopics (aiming for Corbettmaths/Cognito-level atomicity) without removing
//     or renaming any existing, correct entries.
//   - Edexcel/OCR/Eduqas-WJEC/CCEA GCSE: expanded from paper-level summaries to full subtopic lists.
//   - Edexcel/OCR/Eduqas-WJEC/CCEA A-Level: these were mostly 1-line-per-paper placeholders — rebuilt
//     as full subtopic lists matching the depth of the AQA A-Level entries.
//   - Exam board specification codes were verified directly via web search where flagged as uncertain
//     (confirming, e.g., AQA's AS/A-level code pairing pattern) and applied consistently elsewhere;
//     treat codes in comments as a strong guide rather than a guarantee — cross-check against the
//     live specification before relying on a code for entries/timetabling.
//
// NEW IN v3:
//   - Added `ASLEVEL` as a fully independent top-level object (same shape as GCSE / ALEVEL), sitting
//     between them. AS-Level is NOT a copy of Year 1 of the A-Level: for AQA/Edexcel/OCR/Eduqas, AS is
//     a decoupled, standalone qualification with its own spec code and a genuinely narrower content
//     list (official specs mark content "A-level only" — that content is excluded here). For CCEA,
//     AS was never decoupled — AS there = Units 1 & 2 of the linear 4-unit A-level, so the ASLEVEL
//     CCEA entries below are the first-half units, independently written out (not a reference/pointer
//     into ALEVEL.CCEA).
//   - GCSE and A-Level entries for the same subject remain (and always were) fully separate objects —
//     GCSE.AQA.Mathematics and ALEVEL.AQA.Mathematics share no data or references. ASLEVEL.AQA.Mathematics
//     is likewise its own independent object. This separation is structural (three separate top-level
//     consts), not just a naming convention, so the three can never be mixed up programmatically.
//   - Helper functions updated to resolve 'AS-Level' / 'ASLEVEL' / 'AS_LEVEL' to the new ASLEVEL object,
//     alongside the existing GCSE / A-Level resolution, with the same alias fallback behaviour.
//
// NEW IN v4 (reconciliation against companion subjects.js):
//   - Systematically diffed every subject key here against GCSE_SUBJECTS / ALEVEL_SUBJECTS in
//     subjects.js. Renamed OCR's 'Biology A' / 'Chemistry A' / 'Physics A' to plain 'Biology' /
//     'Chemistry' / 'Physics' (subjects.js — and real 2026 exam timetables in common usage — use
//     the board-agnostic name; the OCR-specific "A" survives only in the code comment now).
//   - Added five previously-missing A-Level subjects that ALEVEL_SUBJECTS already listed but no
//     board had any content for (confirmed live via 2026 spec/timetable checks, not assumed):
//     AQA Environmental Science (7447 — "currently our fastest-growing science qualification" per
//     AQA, not a legacy/discontinued subject as might be assumed), AQA English Language & Literature
//     (7707), AQA Design and Technology: Product Design (7552 — this is ONE subject with a compound
//     title, not two; see subjects.js note), Edexcel Arabic (9AA0) and Chinese (9CN0), and Eduqas
//     Film Studies. Matching AS-Level entries added where the board offers a standalone AS.
//   - Did NOT add an A-Level 'Engineering' entry: no evidence of a current standalone A-Level
//     Engineering qualification from AQA/Edexcel/OCR/Eduqas/CCEA turned up in live 2026 specs or
//     exam timetables. Flagged in subjects.js rather than silently added here.
//
// A NOTE ON SOURCING SUBTOPIC NAMES:
//   Where an official specification lists content only as dense prose (common in AQA/Edexcel GCSE
//   Humanities and Eduqas/CCEA specs generally), subtopic names below are adapted from how CGP,
//   Cognito, Seneca, Corbettmaths, Tutor2u and Save My Exams break the same prose into revision-list
//   form — reworded where needed to stay inside the exact terminology of the specification.
// ─────────────────────────────────────────────────────────────────────────────

import { GCSE, ASLEVEL, ALEVEL, TOPIC_OPTIONS } from './topicsData'
import { canonicalBoard, DEFAULT_BOARD } from './boards'

// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// These match the function signatures expected throughout the app.
// Updated to resolve three levels: GCSE, AS-Level (new) and A-Level — each backed
// by its own fully independent top-level object, so a lookup for one level can
// never silently return data belonging to another.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Resolves a level string to its backing data object.
 * Recognised aliases:
 *   GCSE      -> 'GCSE'
 *   AS-Level  -> 'AS-Level', 'ASLEVEL', 'AS_LEVEL', 'AS'
 *   A-Level   -> 'A-Level', 'ALEVEL', 'A_LEVEL'
 * A MISSING level (undefined/empty — subjects saved before per-subject qualification existed) is
 * treated as GCSE, as it always has been. A level that is named but has no data here (e.g.
 * 'BTEC-L2', 'BTEC-L3', or a typo) returns null so the lookups return nothing — it must never be
 * quietly answered with GCSE content.
 */
function resolveLevel(level) {
  if (!level) return GCSE
  if (level === 'AS-Level' || level === 'ASLEVEL' || level === 'AS_LEVEL' || level === 'AS') {
    return ASLEVEL
  }
  if (level === 'A-Level' || level === 'ALEVEL' || level === 'A_LEVEL') {
    return ALEVEL
  }
  if (level === 'GCSE') return GCSE
  return null
}

// Board naming lives in ./boards (one alias table for the whole app). This file only owns how ITS
// data is keyed: everything is stored under the board's own name except Eduqas/WJEC, whose
// top-level key here is 'Eduqas/WJEC'. Only a MISSING board falls back to the default board (legacy
// profiles that predate board capture); a board that is named but has no data here — e.g. legacy
// 'Cambridge' — resolves to nothing rather than to AQA's content.
const TOPICS_BOARD_KEYS = { WJEC: 'Eduqas/WJEC' }
function boardDataFor(levelData, board) {
  if (!levelData) return null
  const canon = canonicalBoard(board) || DEFAULT_BOARD
  return levelData[TOPICS_BOARD_KEYS[canon] || canon] || null
}

/**
 * Returns a flat array of { name, paper, subjectId } for use in topic seeding,
 * confidence tracking, and the AI context builder.
 *
 * @param {string} board   - 'AQA', 'Edexcel', 'OCR', 'WJEC' (any Eduqas/WJEC spelling is accepted), 'CCEA'
 * @param {string} subject - e.g. 'Biology', 'Mathematics'
 * @param {string} level   - 'GCSE', 'AS-Level' (or 'ASLEVEL'), or 'A-Level' (or 'ALEVEL')
 */
export function getAllTopicsFlat(board, subject, level) {
  const boardData = boardDataFor(resolveLevel(level), board) || {}
  const subjectData = boardData[subject]

  if (!subjectData?.papers) return []

  const result = []
  for (const [paper, topics] of Object.entries(subjectData.papers)) {
    for (const name of topics) {
      result.push({ name, paper: Number(paper), subjectId: subject })
    }
  }
  return result
}

/**
 * Returns the raw papers object for a subject.
 * { 1: ['topic1', ...], 2: [...] }
 */
export function getTopicsForSubject(board, subject, level) {
  const boardData = boardDataFor(resolveLevel(level), board) || {}
  return boardData[subject]?.papers || {}
}

/**
 * Returns all subject names available for a given board and level.
 */
export function getSubjectsForBoard(board, level) {
  return Object.keys(boardDataFor(resolveLevel(level), board) || {})
}

/**
 * Returns all exam boards available for a given level (useful for populating
 * board-selection UI once AS-Level exists alongside GCSE and A-Level).
 */
export function getBoardsForLevel(level) {
  return Object.keys(resolveLevel(level) || {})
}

export { GCSE, ASLEVEL, ALEVEL, TOPIC_OPTIONS }
export default { GCSE, ASLEVEL, ALEVEL }
