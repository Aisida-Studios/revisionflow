// src/utils/pdfFlashcards.js
// A flashcard set as a printable PDF: each card is framed and as tall as its text; a card longer than a page carries on.
import { createFlow, loadPdfKit, longDate, fileSlug, mm, COLOURS } from './pdfTheme'
import { formatMathSymbols, stripMarkers } from './richText'

const PAD = 4
// Cards are shown on screen with the shared formatter, so the printed card reads the same: maths converted, ** and ` removed.
const plain = (text) => stripMarkers(formatMathSymbols(String(text ?? '')))

export function buildFlashcardsPdf(doc, autoTable, { set, now = new Date() }) {
  const cards = (Array.isArray(set?.cards) ? set.cards : []).filter((c) => String(c?.q ?? '').trim() || String(c?.a ?? '').trim())
  const flow = createFlow(doc, autoTable)
  const { margin: M, width, bottom } = flow
  const inner = width - PAD * 2
  const where = [set?.subject, set?.topic].filter(Boolean).join(', ')
  flow.brand(set?.title || 'Flashcard set', `${where ? where + '. ' : ''}${cards.length} card${cards.length === 1 ? '' : 's'}, printed ${longDate(now)}.`)

  cards.forEach((card, i) => {
    // every line of the card with the height it needs, so a long card can carry on over the page
    const rows = []
    const add = (text, size, weight, colour) => {
      flow.style(size, weight, colour)
      for (const line of flow.wrap(text, inner)) rows.push({ line, size, weight, colour, h: mm(size) * 1.42 })
    }
    add(`Card ${i + 1}`, 8, 'normal', COLOURS.muted)
    add(plain(card?.q), 11, 'bold', COLOURS.ink)
    rows.push({ rule: true, h: 4 })
    add(plain(card?.a), 10, 'normal', COLOURS.ink)
    const total = rows.reduce((sum, r) => sum + r.h, PAD * 2)
    // keep a card that fits on one page in one piece; a longer one only needs room to start properly
    flow.room(total <= bottom - M ? total : PAD * 2 + rows.slice(0, 4).reduce((sum, r) => sum + r.h, 0))

    let top = flow.y
    let y = top + PAD
    const frame = (end) => { doc.setDrawColor(...COLOURS.line); doc.roundedRect(M, top, width, end - top, 2, 2, 'S') }
    for (const row of rows) {
      if (y + row.h > bottom - PAD) {
        frame(y + PAD)
        flow.newPage()
        top = flow.y
        flow.style(8, 'normal', COLOURS.muted)
        doc.text(`Card ${i + 1}, continued`, M + PAD, top + PAD + mm(8))
        y = top + PAD + 5
      }
      if (row.rule) flow.fill(COLOURS.line, M + PAD, y + 1.8, inner, 0.3)
      else {
        flow.style(row.size, row.weight, row.colour)
        doc.text(row.line, M + PAD, y + mm(row.size))
      }
      y += row.h
    }
    frame(y + PAD)
    flow.y = y + PAD + 5
  })

  if (!cards.length) flow.paragraph('This set has no cards yet.', { colour: COLOURS.muted })
  flow.finish(set?.aiGenerated ? 'AI-written cards can contain mistakes: check them against your notes.' : 'Made with RevisionFlow.')
  return `flashcards-${fileSlug(set?.title, 'set')}.pdf`
}

export async function generateFlashcardsPDF(set) {
  const { doc, autoTable } = await loadPdfKit()
  const name = buildFlashcardsPdf(doc, autoTable, { set })
  doc.save(name)
  return name
}
