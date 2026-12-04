import { BOOKS } from '../src/shared/books'

type Row = (string | number | null)[]
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? []
const openingMarks = /^[“‘"'(]+$/u

/** The publisher may put a closing quotation in pnc, endQ or End text. Keep it only
 * when the occurrence's own English and printed punctuation agree at import time. */
export function publisherClosingPunctuation(tsv: string) {
  const quotes = new Map<string, { english: string; punctuation: string }>()
  let address = ''
  for (const line of tsv.split('\n').slice(1)) {
    const c = line.split('\t')
    if (c.length < 23) continue
    if (c[12].trim()) address = c[12].trim()
    const punctuation = (c[19].trim() + c[20].trim() + c[22].trim()).replace(/<\/span>/gu, '')
    if (!/^’[’”.,;:!?…—]*$/u.test(punctuation)) continue
    const key = [address, c[4], c[c[4] === 'Greek' ? 1 : 0].trim()].join('/')
    if (quotes.has(key)) throw Error('Ambiguous Berean closing punctuation at ' + key)
    quotes.set(key, { english: c[17].trim() + c[18].trim(), punctuation })
  }
  return quotes
}

function uniqueOffset(haystack: string[], needle: string[]) {
  let found = -1
  for (let i = 0; i <= haystack.length - needle.length; i++) {
    if (needle.every((word, j) => word === haystack[i + j])) {
      if (found >= 0) return -1
      found = i
    }
  }
  return found
}

/** Recover intact publisher rows whose opening punctuation is in the separate begQ column.
 * Match the exact English and source fields at their word offset in the same printed verse.
 * If the verse was re-ordered, require the full phrase to occur only once on both sides. */
export function quotedAlignments(tsv: string, loadBook: (book: string) => { tokens: Row[]; alignments: Row[] }) {
  const names = new Map(BOOKS.map(b => [b.name, b.id]))
  names.set('Psalm', 'Ps')
  const recovered = new Map<string, Row[]>()
  let book = '', chapter = 0, verse = 0
  let tokens = new Map<string, Row[]>()
  let occupied = new Set<string>()
  let rows: string[][] = []

  function finishVerse() {
    if (!rows.some(c => openingMarks.test(c[17].trim()))) return
    const printed = tokens.get(chapter + '.' + verse)
    if (!printed) return
    const sourceWords = rows.flatMap(c => words(c[18]))
    const byOffset = new Map<number, Row>()
    const printedWords: string[] = []
    for (const token of printed) {
      byOffset.set(printedWords.length, token)
      printedWords.push(...words(String(token[3])))
    }
    const sameOrder = sourceWords.join(' ') === printedWords.join(' ')
    let offset = 0
    for (const c of rows) {
      const phrase = c[18].trim()
      const opening = c[17].trim()
      const start = offset
      const phraseWords = words(phrase)
      offset += phraseWords.length
      if (!openingMarks.test(opening) || !phraseWords.length || /[\[\]{}]/u.test(phrase)) continue
      if (!sameOrder && uniqueOffset(sourceWords, phraseWords) !== start) continue
      const token = byOffset.get(sameOrder ? start : uniqueOffset(printedWords, phraseWords))
      if (!token) continue
      const [ch, v, pos, surface, , strongs, form, translit, morph] = token
      const greek = c[4] === 'Greek'
      const rowId = c[greek ? 1 : 0].trim()
      const number = c[greek ? 11 : 10].trim()
      if (occupied.has([ch, v, pos].join('.')) || opening + phrase !== surface ||
          !['Hebrew', 'Aramaic', 'Greek'].includes(c[4]) || !/^[1-9]\d*(?:\.\d+)?$/u.test(rowId) ||
          !/^\d+$/u.test(number) || (greek ? 'G' : 'H') + number !== strongs ||
          !form || c[5].trim() !== form || c[6].trim() !== form || !translit || c[7].trim() !== translit ||
          !morph || c[9].trim() !== morph || !/^[\p{L}\p{M}־׀׃’᾽']+$/u.test(String(form))) continue
      // A folded or omitted word may contribute to the English. This verifies the aligned
      // span only, without granting standalone replacement or cross-edition correspondence.
      recovered.get(book)!.push([ch, v, pos, pos, pos, rowId, c[4], surface, form, translit, strongs, morph, 0, 0])
    }
  }

  for (const line of tsv.split('\n').slice(1)) {
    const c = line.split('\t')
    if (c.length < 19) continue
    if (c[12].trim()) {
      finishVerse()
      rows = []
      const address = /^(.*) (\d+):(\d+)$/u.exec(c[12].trim())
      const id = address && names.get(address[1])
      if (!address || !id) throw Error('Unknown Berean address ' + c[12])
      if (book !== id) {
        book = id
        const data = loadBook(id)
        tokens = new Map()
        for (const t of data.tokens) {
          const key = t[0] + '.' + t[1]
          if (!tokens.has(key)) tokens.set(key, [])
          tokens.get(key)!.push(t)
        }
        occupied = new Set(data.alignments.map(a => [a[0], a[1], a[3]].join('.')))
        if (!recovered.has(id)) recovered.set(id, [])
      }
      chapter = Number(address[2])
      verse = Number(address[3])
    }
    rows.push(c)
  }
  finishVerse()
  return recovered
}
