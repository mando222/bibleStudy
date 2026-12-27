import htmlEntities from '../../shared/moduleText/htmlEntities.json'

// Android's ModuleMarkup.java follows the same rules. The files in test/fixtures/imports check both.

// The same HTML5 named references (Python html.entities.html5) are bundled for Android.
function decodeEntity(entity: string, name: string, reference: string): string {
  if (Object.hasOwn(htmlEntities, name)) return htmlEntities[name as keyof typeof htmlEntities]
  const numeric = /^#(?:[xX]([0-9a-fA-F]+)|(\d+))$/.exec(name)
  if (numeric) {
    const cp = Number.parseInt(numeric[1] ?? numeric[2], numeric[1] ? 16 : 10)
    if ((cp === 9 || cp === 10 || cp === 13 || cp >= 32) && cp <= 0x10ffff &&
        !(cp >= 0x7f && cp <= 0x9f) && !(cp >= 0xd800 && cp <= 0xdfff)) return String.fromCodePoint(cp)
  }
  throw new Error(`Cannot read the character reference ${entity} at ${reference}.`)
}

// Windows-1252 differs from Unicode only in this range (curly quotes, dashes, the euro sign).
const cp1252 = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8dŽ\x8f\x90‘’“”•–—˜™š›œ\x9džŸ'
const rtfWords: Record<string, string> = {
  par: ' ', line: ' ', tab: ' ', sect: ' ', page: ' ', cell: ' ', row: ' ',
  emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•'
}
const rtfNotText = new Set(['footnote', 'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict'])

/** e-Sword .bblx modules store Rich Text. Keep the printed words and drop the formatting codes. */
function rtfText(s: string): string {
  if (!/\\(?:[a-z]|'[0-9a-f]{2}|[\\{}~*_-])/i.test(s)) return s
  let out = ''
  let depth = 0
  let hidden = Infinity // group depth of a footnote or font table, whose content is not verse text
  let fallback = 1 // characters printed after \uN for readers without Unicode
  let skip = 0
  const add = (text: string): void => {
    const kept = [...text].slice(skip)
    skip = Math.max(0, skip - [...text].length)
    if (depth < hidden) out += kept.join('')
  }
  for (const [, hex, unicode, word, value, symbol, brace, text] of s.matchAll(
    /\\'([0-9a-fA-F]{2})|\\u(-?\d+) ?|\\([a-z]+)(-?\d+)? ?|\\([^a-z])|([{}])|([^\\{}]+)/g
  )) {
    if (hex) {
      const code = Number.parseInt(hex, 16)
      add(code >= 0x80 && code <= 0x9f ? cp1252[code - 0x80] : String.fromCharCode(code))
    } else if (unicode) {
      skip = 0
      add(String.fromCharCode(Number(unicode) & 0xffff))
      skip = fallback
    } else if (word) {
      if (word === 'uc') fallback = Math.max(0, Number(value ?? 1))
      else if (rtfNotText.has(word) && depth) hidden = Math.min(hidden, depth)
      else if (rtfWords[word]) add(rtfWords[word])
    } else if (symbol) {
      if (symbol === '*' && depth) hidden = Math.min(hidden, depth)
      else if (/[\\{}]/.test(symbol)) add(symbol)
      else if (symbol === '_') add('-')
      else if (/[~\s]/.test(symbol)) add(' ')
    } else if (brace) {
      skip = 0
      if (brace === '{') depth++
      else if (depth) {
        if (depth <= hidden) hidden = Infinity
        depth--
      }
    } else add(text)
  }
  return out
}

/** The printed verse from a MySword or e-Sword module. */
export function moduleText(s: string, reference: string): string {
  return printedText(rtfText(s), reference)
}

function printedText(s: string, reference: string): string {
  return s
    // MySword/theWord paired tags close in a different letter case. Translators' notes (RF…Rf) and
    // section titles (TS…Ts) are printed around the verse, not part of it.
    .replace(/<RF(?:\s[^>]*)?>[\s\S]*?<Rf>/g, '')
    .replace(/<TS\d?(?:\s[^>]*)?>[\s\S]*?<Ts>/g, ' ')
    .replace(/<(?:C[ILM]|P[FI]\d*)>/g, ' ')
    // MySword/e-Sword tags whose CONTENT is metadata, not verse text
    // (<S>strong</S>, <m>morph</m>, <n>note</n>, <f>footnote</f>).
    .replace(/<(S|m|n|f)>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:br|p|div)\b[^>]*>/gi, ' ')
    .replace(/<\/?[a-zA-Z][\w:-]*(?:\s[^<>]*)?\s*\/?>/g, '')
    .replace(/&(#\w*|[a-zA-Z][a-zA-Z0-9]*);/g, (entity, name: string) => decodeEntity(entity, name, reference))
    .replace(/\s+/g, ' ')
    .trim()
}

const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)?.slice(1).find((value) => value !== undefined)

/** LORD’s, as printed Bibles set it. Character references are decoded later, so they stay as they are. */
const capitals = (text: string): string =>
  text.replace(/&[^;\s]*;|[^&]+/g, (part) => part[0] === '&' ? part : part.toUpperCase()).replace(/([’';])S\b/g, '$1s')

/** The printed verse from OSIS or ThML, the markup that SWORD modules use. */
function xmlText(s: string, quoteMarks: boolean): string {
  let out = ''
  let hidden = '' // the note, heading or cross-reference being skipped, which is not verse text
  let depth = 0
  let divineName = false
  const quotes: string[] = []
  for (const [, closing, tagName, attributes, empty, text] of s.matchAll(
    /<(\/?)([A-Za-z][\w:-]*)((?:\s(?:[^<>"']|"[^"]*"|'[^']*')*)?)(\/?)>|([^<]+|<)/g
  )) {
    if (text !== undefined) {
      // OSIS writes the divine name as "Lord" and leaves the capitals to the reader.
      if (!hidden) out += divineName ? capitals(text) : text
      continue
    }
    const name = tagName.toLowerCase()
    const isEmpty = !!empty || attributes.endsWith('/')
    if (hidden) {
      if (name === hidden && !isEmpty) depth += closing ? -1 : 1
      if (!depth) hidden = ''
    } else if (!closing && !isEmpty && (
      /^(?:note|scripref|figure|h[1-6])$/.test(name) ||
      // A Psalm's own title belongs to the text. Editors' headings do not, nor do the Hebrew letters
      // above the parts of Psalm 119 or the notes on where each letter was written.
      (name === 'title' && (attribute(attributes, 'canonical') !== 'true' || attribute(attributes, 'type') === 'acrostic')) ||
      (name === 'div' && (attribute(attributes, 'type') === 'colophon' || /sechead|title/i.test(attribute(attributes, 'class') ?? '')))
    )) {
      hidden = name
      depth = 1
      // A heading stands apart from the verse. A note sits inside a sentence.
      if (/^(?:title|div|h\d)$/.test(name)) out += ' '
    } else if (name === 'divinename') divineName = !closing && !isEmpty
    else if (name === 'q' && closing) out += quotes.pop() ?? ''
    else if (name === 'q' && (!isEmpty || /\s[se]ID\s*=/.test(attributes))) {
      const mark = attribute(attributes, 'marker') ??
        (quoteMarks ? (Number(attribute(attributes, 'level') ?? 1) % 2 ? '"' : "'") : '')
      if (!isEmpty) quotes.push(mark)
      out += mark
    } else if (name === 'milestone') {
      const type = attribute(attributes, 'type') ?? ''
      out += type === 'cQuote' ? attribute(attributes, 'marker') ?? '' : /^(?:line|x-p)$/.test(type) ? ' ' : ''
    } else if (/^(?:title|div|p|br|l|lg|lb|list|item|table|row|cell|head)$/.test(name)) out += ' '
  }
  return out
}

/** The printed verse from a SWORD module, whose configuration names its markup. */
export function swordText(s: string, sourceType: string, quoteMarks: boolean, reference: string): string {
  return printedText(/^(?:OSIS|ThML|TEI)$/i.test(sourceType) ? xmlText(s, quoteMarks) : s, reference)
}
