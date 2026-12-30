// src/utils/pdfTheme.js
// One look for every PDF the app makes (flashcards, revision timetable, progress report), and the text clean-up they all need.
// The builders are handed a jsPDF document and jspdf-autotable's autoTable function, so they can be tested with stand-ins.
// Only loadPdfKit() touches the two libraries, and only when a PDF is actually asked for, so they stay out of the main bundle.

export const PAGE = Object.freeze({ width: 210, height: 297, margin: 14, footer: 18 })
export const COLOURS = Object.freeze({
  accent: [20, 83, 45], soft: [232, 243, 236], ink: [24, 32, 28], muted: [96, 108, 100],
  line: [214, 224, 218], good: [22, 110, 58], warn: [160, 92, 0], bad: [170, 28, 28],
})
export const SITE = 'www.revisionflow.co.uk'
export const mm = (points) => points * 0.3528

export async function loadPdfKit() {
  const [pdf, tables] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const JsPDF = pdf.jsPDF || pdf.default
  const autoTable = typeof tables.default === 'function' ? tables.default : tables.autoTable
  return { doc: new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }), autoTable }
}

// ── Text the built-in PDF fonts can draw ────────────────────────────────────────────────────────────────────────────
// Helvetica in a PDF only has the Windows-1252 characters; anything else prints as rubbish. So before drawing, Greek
// letters are written by name, maths signs in plain form, and superscripts and subscripts with ^ and _.
const CP1252_EXTRA = '\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178'
const printable = (ch) => {
  const c = ch.codePointAt(0)
  return (c >= 32 && c <= 126) || (c >= 161 && c <= 255 && c !== 173) || CP1252_EXTRA.includes(ch)
}

// "from=to" pairs separated by spaces; | stands for a space inside a replacement.
const REPLACE = new Map((
  `α=alpha β=beta γ=gamma δ=delta ε=epsilon ϵ=epsilon ζ=zeta η=eta θ=theta ϑ=theta ι=iota κ=kappa λ=lambda μ=µ ν=nu ξ=xi π=pi ρ=rho σ=sigma ς=sigma τ=tau υ=upsilon φ=phi ϕ=phi χ=chi ψ=psi ω=omega ` +
  `Γ=Gamma Δ=Delta ∆=Delta Θ=Theta Λ=Lambda Ξ=Xi Π=Pi Σ=Sigma Φ=Phi Ψ=Psi Ω=ohm \u2126=ohm ∑=Sigma ∏=Pi ` +
  `≤=<= ≥=>= ≠=!= ≈=~= ≃=~= ∼=~ ≡=identical|to ≅=congruent|to ∝=proportional|to ∞=infinity √=sqrt ∛=cube|root ∫=integral ∂=d ∇=del ` +
  `→=-> ⟶=-> ←=<- ⟵=<- ↔=<-> ⇒==> ⇐=<== ⇔=<=> ⇌=<=> ↑=up ↓=down ` +
  `−=- ‐=- ‑=- ‒=– ―=— ∕=/ ⁄=/ ∗=* ⋅=· ∙=· ′=' ″=" ∶=: ` +
  `∠=angle ⊥=perpendicular|to ∥=parallel|to ∈=in ∉=not|in ∪=union ∩=intersection ⊂=subset|of ∴=therefore ∵=because ` +
  `⅓=1/3 ⅔=2/3 ⅕=1/5 ⅖=2/5 ⅗=3/5 ⅘=4/5 ⅙=1/6 ⅚=5/6 ⅐=1/7 ⅛=1/8 ⅜=3/8 ⅝=5/8 ⅞=7/8 ⅑=1/9 ⅒=1/10 ` +
  `ł=l Ł=L đ=d Đ=D ħ=h ı=i ŋ=n Ŋ=N ŧ=t Ŧ=T ✓=yes ✔=yes ✗=no ✘=no ★=* ☆=*`
).split(' ').map((pair) => { const i = pair.indexOf('='); return [pair.slice(0, i), pair.slice(i + 1).replace(/\|/g, ' ')] }))

const SUPER = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', '⁼': '=', '⁽': '(', '⁾': ')', 'ⁿ': 'n', 'ⁱ': 'i' }
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₓ': 'x', 'ₕ': 'h', 'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₚ': 'p', 'ₛ': 's', 'ₜ': 't' }
const SUPER_RUN = new RegExp('[' + Object.keys(SUPER).join('') + ']+', 'g')
const SUB_RUN = new RegExp('[' + Object.keys(SUB).join('') + ']+', 'g')
const INVISIBLE = /[\u00AD\u034F\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF\u20E3]/
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u{E0000}-\u{E007F}]/u

export function pdfText(value) {
  if (value === null || value === undefined) return ''
  const source = String(value).normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ')
    .replace(SUPER_RUN, (run) => (/^[¹²³]+$/.test(run) ? run : '^' + Array.from(run, (c) => SUPER[c]).join('')))
    .replace(SUB_RUN, (run) => '_' + Array.from(run, (c) => SUB[c]).join(''))
  const chars = Array.from(source)
  let out = ''
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const word = REPLACE.get(ch)
    if (word !== undefined) {
      if (/^[A-Za-z]{2}/.test(word)) {
        // keep names apart from the letters around them: "sinθ" is "sin theta", "2πr" is "2pi r", but "kΩ" stays "kohm"
        if (word !== 'ohm' && /[A-Za-z\u00C0-\u00FF]$/.test(out)) out += ' '
        out += word
        if (/[A-Za-z0-9\u0370-\u03FF]/.test(chars[i + 1] || '')) out += ' '
      } else out += word
      continue
    }
    if (ch === '\n' || printable(ch)) { out += ch; continue }
    if (/\s/.test(ch)) { out += ' '; continue }
    if (INVISIBLE.test(ch) || EMOJI.test(ch)) continue
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (base && Array.from(base).every(printable)) out += base
    else if (!/[\u0000-\u001f\u007f-\u009f\u0300-\u036f]/.test(ch)) out += '?'
  }
  return out.replace(/ {2,}/g, ' ').replace(/ +\n/g, '\n').trim()
}

export const fileSlug = (text, fallback) => pdfText(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '') || fallback

// ── Dates (local, spelled out, no library) ──────────────────────────────────────────────────────────────────────────
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const longDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
export const mediumDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`
export const shortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
export const dayDate = (d) => `${DAYS[d.getDay()]} ${shortDate(d)}`

// ── A top-to-bottom page: headings, text, figures and tables that break onto new pages by themselves ────────────────
export function createFlow(doc, autoTable) {
  const { width: W, height: H, margin: M, footer } = PAGE
  const width = W - M * 2
  const bottom = H - footer
  let y = M

  const style = (size, weight = 'normal', colour = COLOURS.ink) => {
    doc.setFont('helvetica', weight)
    doc.setFontSize(size)
    doc.setTextColor(...colour)
  }
  // Set the style first: line breaks depend on the font size.
  const wrap = (text, max = width) => { const t = pdfText(text); return t ? doc.splitTextToSize(t, max) : [] }
  const fill = (colour, x, top, w, h) => { doc.setFillColor(...colour); doc.rect(x, top, w, h, 'F') }
  const newPage = () => { doc.addPage(); y = M }
  const room = (need) => { if (y + need > bottom && y > M) { newPage(); return true } return false }

  function brand(title, subtitle) {
    style(10, 'bold', COLOURS.accent)
    doc.text('RevisionFlow', M, y + 3.5)
    y += 12.5
    style(18, 'bold')
    for (const line of wrap(title)) { doc.text(line, M, y); y += 7.5 }
    style(9.5, 'normal', COLOURS.muted)
    for (const line of wrap(subtitle)) { doc.text(line, M, y); y += 4.8 }
    y += 1
    fill(COLOURS.accent, M, y, width, 0.6)
    y += 7
  }

  // keepWith: how much of what follows should fit under the heading before it is allowed to start on this page
  function heading(text, keepWith = 30) {
    room(keepWith)
    style(12.5, 'bold')
    for (const line of wrap(text)) { doc.text(line, M, y + 4); y += 5.8 }
    y += 2
  }

  function paragraph(text, { size = 9.5, colour = COLOURS.ink, weight = 'normal', gap = 4 } = {}) {
    style(size, weight, colour)
    const h = mm(size) * 1.4
    for (const line of wrap(text)) {
      if (room(h)) style(size, weight, colour)
      doc.text(line, M, y + mm(size))
      y += h
    }
    y += gap
  }

  // Up to four figures side by side, each with a short label under it.
  function facts(items) {
    room(18)
    const column = width / items.length
    items.forEach((item, i) => {
      const x = M + column * i
      if (i) fill(COLOURS.line, x, y, 0.3, 13)
      const left = i ? x + 4 : x
      style(15, 'bold')
      const value = pdfText(item.value)
      if (doc.getTextWidth(value) > column - 6) style(11, 'bold')
      doc.text(value, left, y + 6)
      style(8, 'normal', COLOURS.muted)
      doc.text(pdfText(item.label), left, y + 11.5)
    })
    y += 19
  }

  function table({ head, body, columnStyles = {}, didParseCell }) {
    room(24)
    const clean = (cell) => pdfText(cell)
    autoTable(doc, {
      startY: y,
      head: [head.map(clean)],
      body: body.map((row) => row.map(clean)),
      theme: 'grid',
      showHead: 'everyPage',
      margin: { left: M, right: M, top: M, bottom: footer },
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.2, textColor: COLOURS.ink, lineColor: COLOURS.line, lineWidth: 0.2, overflow: 'linebreak', valign: 'top' },
      headStyles: { fillColor: COLOURS.soft, textColor: COLOURS.ink, fontStyle: 'bold', lineColor: COLOURS.line, lineWidth: 0.2 },
      columnStyles,
      ...(didParseCell ? { didParseCell } : {}),
    })
    y = doc.lastAutoTable.finalY + 8
  }

  // The footer goes on every page once everything else is in place, so "Page X of Y" is right.
  function finish(note) {
    const pages = doc.getNumberOfPages()
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p)
      fill(COLOURS.line, M, H - 13, width, 0.3)
      style(7.5, 'normal', COLOURS.muted)
      wrap(note, width - 45).slice(0, 2).forEach((line, i) => doc.text(line, M, H - 8.5 + i * 3.4))
      doc.text(`Page ${p} of ${pages}`, W - M, H - 8.5, { align: 'right' })
      doc.text(SITE, W - M, H - 5.1, { align: 'right' })
    }
  }

  return {
    width, margin: M, bottom,
    get y() { return y },
    set y(value) { y = value },
    style, wrap, fill, newPage, room, brand, heading, paragraph, facts, table, finish,
  }
}
