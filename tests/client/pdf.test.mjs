// tests/client/pdf.test.mjs
// The three PDFs (flashcards, revision timetable, progress report). jsPDF is replaced by a strict stand-in: it fails on any
// method not listed, on text the built-in PDF fonts cannot draw, and on positions that are not numbers or are off the page.
// This checks content and placement, not appearance: only opening a real PDF shows that.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

process.env.TZ = 'Europe/London'
const root = fileURLToPath(new URL('../../', import.meta.url))

const stubPdfLibraries = {
  name: 'stub-pdf-libraries',
  setup(b) {
    b.onResolve({ filter: /^jspdf(-autotable)?$/ }, (a) => ({ path: a.path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({
      loader: 'js',
      contents: a.path === 'jspdf'
        ? 'export class jsPDF { constructor() { return globalThis.__newDoc() } }'
        : 'export default (doc, options) => globalThis.__autoTable(doc, options)',
    }))
  },
}
const bundle = await build({
  stdin: {
    resolveDir: root,
    loader: 'js',
    contents: `
      export { pdfText, COLOURS } from './src/utils/pdfTheme.js'
      export { buildFlashcardsPdf, generateFlashcardsPDF } from './src/utils/pdfFlashcards.js'
      export { buildTimetablePdf, generateTimetablePDF, sessionWhen } from './src/utils/pdfTimetable.js'
      export { buildProgressReportPdf, generateProgressReport, liveStreak } from './src/utils/pdfReport.js'
      export { hiddenTopicNames } from './src/utils/courseOptionsCore.js'
      export { TOPIC_OPTIONS } from './src/data/topics.js'`,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', plugins: [stubPdfLibraries], logLevel: 'silent',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))

// Every byte of Windows-1252, the only characters Helvetica in a PDF can show.
const decoder = new TextDecoder('windows-1252')
const PRINTABLE = new Set(['\n', ...Array.from({ length: 224 }, (_, i) => 32 + i)
  .filter((b) => ![127, 129, 141, 143, 144, 157].includes(b)).map((b) => decoder.decode(new Uint8Array([b])))])
const drawable = (s) => Array.from(s).every((c) => PRINTABLE.has(c))
const finite = (...numbers) => numbers.forEach((n) => assert.ok(Number.isFinite(n), `not a number: ${n}`))
const rgb = (c) => { assert.equal(c.length, 3); c.forEach((v) => assert.ok(Number.isInteger(v) && v >= 0 && v <= 255)) }

function fakeDoc() {
  const state = { size: 16, page: 1, pages: 1, texts: [], frames: [], tables: [], saved: null }
  const methods = {
    state,
    lastAutoTable: null,
    setFont: (family, weight) => { assert.equal(family, 'helvetica'); assert.ok(['normal', 'bold'].includes(weight)) },
    setFontSize: (size) => { finite(size); state.size = size },
    setTextColor: (...c) => rgb(c),
    setDrawColor: (...c) => rgb(c),
    setFillColor: (...c) => rgb(c),
    rect: (x, y, w, h, style) => { finite(x, y, w, h); assert.equal(style, 'F'); assert.ok(y >= 0 && y + h <= 297) },
    roundedRect: (x, y, w, h, rx, ry, style) => {
      finite(x, y, w, h, rx, ry); assert.equal(style, 'S'); assert.ok(h > 0, 'empty frame')
      state.frames.push({ top: y, bottom: y + h, page: state.page })
    },
    text: (value, x, y) => {
      assert.equal(typeof value, 'string')
      assert.ok(drawable(value), `the font cannot draw: ${value}`)
      finite(x, y); assert.ok(x >= 0 && x <= 210 && y >= 0 && y <= 297, `off the page: ${value}`)
      state.texts.push({ value, y, page: state.page })
    },
    splitTextToSize: (value, width) => {
      assert.equal(typeof value, 'string'); finite(width)
      const perLine = Math.max(1, Math.floor(width / (state.size * 0.3528 * 0.5)))
      return value.split('\n').flatMap((line) => line.match(new RegExp(`.{1,${perLine}}`, 'g')) || [''])
    },
    getTextWidth: (value) => value.length * state.size * 0.3528 * 0.5,
    addPage: () => { state.pages += 1; state.page = state.pages },
    setPage: (n) => { assert.ok(n >= 1 && n <= state.pages); state.page = n },
    getNumberOfPages: () => state.pages,
    save: (name) => { state.saved = name },
  }
  return new Proxy(methods, {
    get(target, key) {
      if (key === 'then') return undefined
      if (!(key in target)) throw new Error(`jsPDF method not expected: ${String(key)}`)
      return target[key]
    },
  })
}

function fakeAutoTable(doc, o) {
  assert.ok(Number.isFinite(o.startY) && o.startY >= 14)
  assert.equal(o.theme, 'grid'); assert.equal(o.showHead, 'everyPage')
  const columns = o.head[0].length
  const fixed = Object.values(o.columnStyles).reduce((sum, c) => sum + (c.cellWidth || 0), 0)
  assert.ok(fixed <= 182, `columns are ${fixed} mm on a 182 mm page`)
  Object.keys(o.columnStyles).forEach((key) => assert.ok(Number(key) < columns, `style for a missing column ${key}`))
  o.head[0].forEach((cell) => assert.ok(typeof cell === 'string' && drawable(cell)))
  const rows = o.body.map((row, r) => {
    assert.equal(row.length, columns, `row ${r} of [${o.head[0]}] has ${row.length} cells`)
    const styles = row.map((cell, c) => {
      assert.ok(typeof cell === 'string' && drawable(cell), `cell cannot be drawn: ${cell}`)
      const data = { section: 'body', row: { index: r }, column: { index: c }, cell: { raw: cell, styles: {} } }
      o.didParseCell?.(data)
      return data.cell.styles
    })
    return { cells: row, styles }
  })
  o.head[0].forEach((cell, c) => o.didParseCell?.({ section: 'head', row: { index: 0 }, column: { index: c }, cell: { raw: cell, styles: {} } }))
  doc.state.tables.push({ head: o.head[0], rows })
  let y = o.startY + 8 + o.body.length * 7
  while (y > 297 - o.margin.bottom) { doc.addPage(); y -= 297 - o.margin.bottom - o.margin.top }
  doc.lastAutoTable = { finalY: y }
}

const NOW = new Date(2026, 11, 22, 9, 0)
const run = (builder, data) => {
  const doc = fakeDoc()
  const name = builder(doc, fakeAutoTable, { now: NOW, ...data })
  const s = doc.state
  const cells = s.tables.flatMap((t) => t.rows.flatMap((r) => r.cells))
  const words = [...s.texts.map((t) => t.value), ...cells].join(' ')
  assert.ok(!/undefined|\bnull\b|NaN|\[object/.test(words), 'a missing value was printed')
  // content stays above the footer band; the footer is inside it
  s.texts.forEach((t) => assert.ok(t.y <= 279.01 || t.y >= 285, `text in the footer gap: ${t.value}`))
  for (let p = 1; p <= s.pages; p++) assert.ok(s.texts.some((t) => t.page === p && t.value === `Page ${p} of ${s.pages}`), `no page number on page ${p}`)
  return { name, state: s, words, cells }
}
const table = (state, ...head) => state.tables.filter((t) => t.head.join('|') === head.join('|'))

describe('text the PDF fonts can draw', () => {
  test('Greek letters, maths signs, superscripts and subscripts are written out', () => {
    assert.equal(m.pdfText('πr² and Δv = fλ, sinθ, 5Ω, 4.7kΩ'), 'pi r² and Delta v = f lambda, sin theta, 5ohm, 4.7kohm')
    assert.equal(m.pdfText('x⁴ + 10⁻³ + H₂O + Ca²⁺ + x²'), 'x^4 + 10^-3 + H_2O + Ca^2+ + x²')
    assert.equal(m.pdfText('≤ ≥ ≠ → ⇌ ⇒ √2 ⅓ ½ × ÷ ± °'), '<= >= != -> <=> => sqrt 2 1/3 ½ × ÷ ± °')
    assert.equal(m.pdfText('y∝x, μs'), 'y proportional to x, µs')
  })
  test('emoji and invisible characters go, accents the font lacks are simplified, anything else is a question mark', () => {
    assert.equal(m.pdfText('Cells 🧬 are\u200b small\u00a0units 👍🏽'), 'Cells are small units')
    assert.equal(m.pdfText('Zoë Łukasz Čapek'), 'Zoë Lukasz Capek')
    assert.equal(m.pdfText('中'), '?')
    assert.equal(m.pdfText('© ® ™ • “quoted” – —'), '© ® ™ • “quoted” – —')
    assert.equal(m.pdfText(null) + m.pdfText(undefined) + m.pdfText(42), '42')
  })
  test('every character from space to U+2FFF comes out drawable', () => {
    for (let c = 32; c <= 0x2fff; c++) {
      const out = m.pdfText(`a${String.fromCodePoint(c)}b`)
      assert.ok(drawable(out), `U+${c.toString(16)} gave ${out}`)
    }
  })
})

describe('flashcards', () => {
  const set = {
    title: 'Cells & enzymes 🧬', subject: 'Biology', topic: 'Cells', aiGenerated: true,
    cards: [
      { q: 'What is the role of α-amylase?', a: 'Breaks starch → maltose' },
      { q: 'Long one', a: Array.from({ length: 120 }, (_, i) => `Line ${i + 1} of a long answer`).join('\n') },
      { q: '', a: ' ' }, null,
    ],
  }
  test('a card longer than a page carries on, nothing is lost and every frame stays on the page', () => {
    const { name, state, words } = run(m.buildFlashcardsPdf, { set })
    assert.equal(name, 'flashcards-cells-enzymes.pdf')
    assert.ok(state.pages >= 3)
    assert.match(words, /2 cards, printed 22 December 2026/)
    assert.match(words, /Card 2, continued/)
    for (let i = 1; i <= 120; i++) assert.equal(state.texts.filter((t) => t.value === `Line ${i} of a long answer`).length, 1)
    state.frames.forEach((f) => assert.ok(f.top >= 13.9 && f.bottom <= 279.01, `frame ${f.top} to ${f.bottom}`))
    assert.match(words, /AI-written cards can contain mistakes/)
  })
  test('cards print the way they look on screen, without formatting marks', () => {
    const card = { q: '**Kinetic energy** `formula`', a: '$\\frac{1}{2}mv^2$' }
    const { words } = run(m.buildFlashcardsPdf, { set: { title: 'KE', cards: [card] } })
    assert.match(words, /Kinetic energy formula/)
    assert.ok(!/\*\*|`|\$|\\frac|\^2/.test(words), words)
  })
  test('the AI note is only for AI-written sets', () => {
    const { words } = run(m.buildFlashcardsPdf, { set: { title: 'Mine', cards: [{ q: 'Q', a: 'A' }] } })
    assert.ok(!words.includes('AI-written'))
    assert.match(words, /Made with RevisionFlow/)
  })
})

describe('revision timetable', () => {
  const sessions = [
    ...[16, 17, 18, 19, 20].map((hour, i) => ({ date: '2026-12-22', start: `${hour}:00`, title: `Session ${i + 1}`, duration: 30, type: 'revision' })),
    { date: '2026-12-21', start: '10:00', title: 'Done already', completed: true, duration: 30, actualDuration: 42 },
    { date: '2026-12-22', start: '08:00', title: 'A task', isTask: true },
    { date: '2027-01-06', start: '09:00', subject: 'Mathematics', topic: 'Vectors', duration: 45 },
    { date: '2027-02-01', start: '09:00', title: 'Later one', duration: 45 },
  ]
  const examDates = [
    { subject: 'Physics', board: 'AQA', paper: 2, examDate: '2027-05-20', qualification: 'GCSE' },
    { subject: 'Biology', board: 'AQA', paper: 1, paperName: 'Cell biology', examDate: '2026-12-25', qualification: 'GCSE', tier: 'Higher', targetGrade: '7' },
    { subject: 'Past one', paper: 1, examDate: '2026-12-01' },
    { subject: 'Broken', paper: 1, examDate: 'soon' },
  ]
  test('every session is listed, not only the first three of a day', () => {
    const { name, state, words } = run(m.buildTimetablePdf, { profile: { displayName: 'Sam' }, sessions, examDates })
    assert.equal(name, 'revision-timetable-2026-12-22.pdf')
    const rows = table(state, 'Day', 'Start', 'Session', 'Type', 'Minutes').flatMap((t) => t.rows.map((r) => r.cells))
    for (let i = 1; i <= 5; i++) assert.ok(rows.some((r) => r[2] === `Session ${i}`), `session ${i} is missing`)
    assert.deepEqual(rows[0], ['Mon 21 Dec', '10:00', 'Done already (done)', '', '42'])
    assert.ok(rows.some((r) => r[2] === 'Mathematics — Vectors'))
    assert.ok(!words.includes('A task') && !words.includes('Later one'))
    assert.match(words, /Week of 21 Dec to 27 Dec 2026/)
    assert.match(words, /1 more session is planned after 17 Jan 2027\./)
    assert.match(words, /Nothing planned this week\./)
  })
  test('coming exams only, soonest first, with a red count when a week or less away', () => {
    const profile = { subjects: [{ name: 'Physics', board: 'AQA', qualification: 'GCSE', tier: 'Higher', targetGrade: '8' }] }
    const { state, words } = run(m.buildTimetablePdf, { profile, sessions: [], examDates })
    const [exams] = table(state, 'Subject', 'Paper', 'Date', 'In', 'Target')
    assert.deepEqual(exams.rows.map((r) => r.cells[0]), ['Biology (AQA)', 'Physics (AQA)'])
    assert.deepEqual(exams.rows[0].cells.slice(1), ['Paper 1, Cell biology', '25 Dec 2026', '3 days', '7'])
    assert.deepEqual(exams.rows[0].styles[3].textColor, m.COLOURS.bad)
    assert.deepEqual(exams.rows[1].styles[3].textColor, m.COLOURS.good)
    assert.equal(exams.rows[1].cells[4], '8', 'no target on the exam date: the subject’s own target')
    assert.ok(!words.includes('Past one') && !words.includes('Broken'))
  })
  test('a session saved only as a timestamp keeps its local day', () => {
    const startTime = new Date(2026, 6, 10, 0, 30).toISOString() // 23:30 the day before in UTC
    assert.deepEqual(m.sessionWhen({ startTime }), { date: '2026-07-10', start: '00:30' })
  })
})

describe('progress report', () => {
  const gcse = { qualification: 'GCSE', tier: 'Higher' }
  const maths = { subject: 'Mathematics', board: 'Edexcel', ...gcse }
  const data = {
    profile: {
      displayName: 'Sam Okoye', qualification: 'GCSE', streak: 7, lastActivityDate: new Date(2026, 11, 10).toDateString(),
      startingGrades: { Mathematics: '5' },
      subjects: [
        { name: 'Mathematics', board: 'Edexcel', ...gcse, currentGrade: '6', targetGrade: '8' },
        { name: 'Biology', board: 'AQA', ...gcse },
      ],
    },
    paperAttempts: [
      { ...maths, paper: '1', year: 2024, score: 60, maxMarks: 80, percentage: 75, grade: '7', attemptDate: '2026-12-01', boundarySource: 'official' },
      { ...maths, paper: '2', year: 2024, score: 64, maxMarks: 80, percentage: 80, grade: '8', attemptDate: '2026-12-10', boundarySource: 'custom' },
      { subject: 'Mathematics', board: 'Edexcel', qualification: 'A-Level', paper: '1', year: 2024, percentage: 10, grade: 'U', attemptDate: '2026-12-15' },
    ],
    topics: [
      { subjectId: 'Mathematics', board: 'Edexcel', ...gcse, name: 'Surds', confidence: 1 },
      { subjectId: 'Mathematics', board: 'Edexcel', ...gcse, name: 'Vectors', confidence: 0 },
      { subjectId: 'Biology', board: 'AQA', ...gcse, name: 'Cell structure', confidence: 4 },
      { subjectId: 'Mathematics', board: 'Edexcel', qualification: 'A-Level', name: 'A-level only topic', confidence: 1 },
    ],
    mistakes: [
      { ...maths, resolved: false },
      { subject: 'Mathematics', resolved: true },
      { subject: 'Biology', archived: true },
      { subject: 'French', resolved: false },
    ],
    examDates: [{ subject: 'Biology', board: 'AQA', paper: 1, examDate: '2027-05-11', qualification: 'GCSE' }],
    sessions: [
      { date: '2026-12-18', completed: true, duration: 30, actualDuration: 50, ...maths },
      { date: '2026-11-01', completed: true, duration: 30, ...maths },
      { date: '2026-12-19', completed: false, duration: 30, ...maths },
      { date: '2026-12-20', completed: true, duration: 40, isTask: true },
    ],
    quizResults: [],
  }

  test('the student’s entries, logged work and labelled estimates, for the current courses only', () => {
    const { name, state, words } = run(m.buildProgressReportPdf, data)
    assert.equal(name, 'RevisionFlow_Report_Sam_Okoye_2026-12-22.pdf')
    const [subjects] = table(state, 'Subject', 'Started', 'Now', 'Target', 'Estimate from work')
    assert.deepEqual(subjects.rows[0].cells.slice(0, 4), ['Mathematics\nGCSE Edexcel Higher', '5', '6', '8'])
    assert.match(subjects.rows[0].cells[4], /^Grade \d/)
    assert.deepEqual(subjects.rows[1].cells.slice(1, 4), ['Not given', 'Not given', 'Not set'])
    const [summary] = table(state, 'Subject', 'Papers', 'Average', 'Best', 'Latest grade')
    assert.deepEqual(summary.rows.map((r) => r.cells), [['Mathematics', '2', '78%', '80%', '8 *']])
    const [recent] = table(state, 'Date', 'Subject', 'Paper', 'Score', '%', 'Grade')
    assert.deepEqual(recent.rows.map((r) => r.cells[5]), ['8 *', '7'])
    const [confidence] = table(state, 'Subject', 'Not rated', '1', '2', '3', '4', '5')
    assert.deepEqual(confidence.rows.map((r) => r.cells), [['Mathematics', '1', '1', '0', '0', '0', '0'], ['Biology', '0', '0', '0', '0', '1', '0']])
    const [log] = table(state, 'Subject', 'Logged', 'Still open', 'Resolved')
    assert.deepEqual(log.rows.map((r) => r.cells), [['Mathematics', '2', '1', '1']])
    assert.match(words, /2 of 3 topics rated/)
    assert.match(words, /140 days to the next exam/)
    assert.match(words, /1 session completed 50 min time studied 1 day with a session 0 day streak now/)
    assert.match(words, /Grades shown are estimates from logged work, not official results\./)
    assert.ok(!words.includes('A-level only topic') && !words.includes('French'))
    assert.ok(!/\bXP\b|\bLevel \d/.test(words), 'no game scores in a report for a parent or teacher')
  })

  test('a course option the student does not take is left out', () => {
    let found = null
    search: for (const [qualification, boards] of Object.entries(m.TOPIC_OPTIONS)) {
      for (const [board, subjects] of Object.entries(boards)) {
        for (const [name, entry] of Object.entries(subjects)) {
          for (const slot of entry.slots || []) {
            const subject = { name, board, qualification, options: { [slot.id]: (slot.options || []).slice(0, slot.pick || 1).map((o) => o.id) } }
            const hidden = m.hiddenTopicNames(subject, { subjects: [subject] })
            const topic = (slot.options || []).flatMap((o) => o.topics || []).find((t) => hidden.has(t.trim().toLowerCase()))
            if (topic) { found = { subject, topic }; break search }
          }
        }
      }
    }
    assert.ok(found, 'no course option found to test with')
    const { subject, topic } = found
    const doc = { subjectId: subject.name, board: subject.board, qualification: subject.qualification, confidence: 1 }
    const { words } = run(m.buildProgressReportPdf, { profile: { subjects: [subject] }, topics: [{ ...doc, name: topic }, { ...doc, name: 'A shared topic' }] })
    assert.ok(words.includes('A shared topic') && !words.includes(topic), `hidden topic printed: ${topic}`)
    assert.match(words, /1 of 1 topics rated/)
  })

  test('an empty account still gives a readable report, without a study section it has no data for', () => {
    const { words } = run(m.buildProgressReportPdf, { profile: {} })
    assert.match(words, /No subjects are set up yet\./)
    assert.match(words, /No past papers logged/)
    assert.ok(!words.includes('last four weeks'))
  })

  test('a streak with more than two quiet days has ended', () => {
    const last = (day) => ({ streak: 7, lastActivityDate: new Date(2026, 11, day).toDateString() })
    assert.equal(m.liveStreak(last(22), NOW), 7)
    assert.equal(m.liveStreak(last(20), NOW), 7)
    assert.equal(m.liveStreak(last(19), NOW), 0)
  })
})

describe('the download functions', () => {
  test('each one loads the libraries, builds and saves under the name it returns', async () => {
    let doc
    globalThis.__newDoc = () => (doc = fakeDoc())
    globalThis.__autoTable = fakeAutoTable
    for (const make of [
      () => m.generateFlashcardsPDF({ title: 'T', cards: [{ q: 'Q', a: 'A' }] }),
      () => m.generateTimetablePDF({}, [], []),
      () => m.generateProgressReport({}, [], [], [], []),
    ]) {
      const name = await make()
      assert.match(name, /\.pdf$/)
      assert.equal(doc.state.saved, name)
    }
  })
})
