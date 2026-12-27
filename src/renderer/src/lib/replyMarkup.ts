export interface Mark {
  start: number
  end: number
  style: 'bold' | 'italic'
}

const INLINE = /\*\*(?=\S)(.+?)(?<=\S)\*\*(?!\*)|(?<![\w*])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\w*])/

/** A bold run that is still arriving reads as bold already, not as stray asterisks. */
function closeBold(line: string): string {
  if ((line.match(/\*\*/g)?.length ?? 0) % 2 === 0) return line
  const written = line.trimEnd()
  return written.endsWith('**') ? written.slice(0, -2) : `${written}**`
}

/**
 * AI models mark emphasis, headings and lists with asterisks and number signs. Return the text a
 * reader should see, and which parts of it are bold or italic.
 */
export function readMarkup(source: string): { text: string; marks: Mark[] } {
  let text = ''
  const marks: Mark[] = []
  const add = (part: string): void => {
    const found = INLINE.exec(part)
    if (!found) {
      text += part
      return
    }
    text += part.slice(0, found.index)
    const start = text.length
    add(found[1] ?? found[2])
    marks.push({ start, end: text.length, style: found[1] == null ? 'italic' : 'bold' })
    add(part.slice(found.index + found[0].length))
  }
  source.split('\n').forEach((line, i, lines) => {
    if (i) text += '\n'
    const start = text.length
    const heading = /^ {0,3}#{1,6}\s+(.*)$/.exec(line)
    const shown = heading ? heading[1] : line.replace(/^(\s*)[*-]\s+(?=\S)/, '$1• ')
    add(i === lines.length - 1 ? closeBold(shown) : shown)
    if (heading) marks.push({ start, end: text.length, style: 'bold' })
  })
  return { text, marks }
}
