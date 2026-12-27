import { inflateSync } from 'node:zlib'
import { unzipSync } from 'fflate'
import kjvVerses from '../../shared/moduleText/kjvVerses.json'
import { swordText } from './moduleMarkup'

// A SWORD module is a zip with a settings file in mods.d/ and, for each testament, the text and an
// index of where each verse lies in it. Android's SwordModule.java reads the same files, and
// test/fixtures/imports/sword.json checks both.

export interface ModuleVerse { book: string; chapter: number; verse: number; text: string }

export interface SwordModule {
  title: string
  abbrev: string
  rtl: boolean
  verses: Iterable<ModuleVerse>
}

const CANON = kjvVerses as [book: string, versesInChapter: number[]][]
const NT_START = CANON.findIndex(([book]) => book === 'Matt')

/** The index holds only positions, so the module's numbering decides which verse each one is. */
function versesIn(versification: string, book: string, chapter: number, kjv: number): number {
  // The New Revised Standard numbering splits two verses. The A in KJVA and NRSVA adds the
  // Apocrypha after Malachi, where it moves nothing else.
  if (/^NRSVA?$/i.test(versification)) {
    if (book === '3John') return 15
    if (book === 'Rev' && chapter === 12) return 18
  }
  return kjv
}

/** Modules use UTF-8 or the older Windows-1252, and do not always say which. */
function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

function readSettings(bytes: Uint8Array): Map<string, string> {
  const settings = new Map<string, string>()
  // A backslash at the end of a line continues the value.
  for (const line of decode(bytes).replace(/\\\r?\n/g, ' ').split(/\r?\n/)) {
    const [, section, key, value] = /^\s*(?:\[(.+)\]|([\w.]+)\s*=(.*?))\s*$/.exec(line) ?? []
    if (section && !settings.has('[name]')) settings.set('[name]', section)
    else if (key && !settings.has(key)) settings.set(key, value.trim())
  }
  return settings
}

/** Finds the bytes of one entry. `place` is the same for verses that a translation joins together. */
type Entry = (index: number) => { place: string; bytes: Uint8Array } | null

function readTestament(files: Map<string, Uint8Array>, path: string, driver: string, compression: string): Entry | null {
  const wide = driver.endsWith('4')
  const view = (name: string): DataView | undefined => {
    const bytes = files.get(path + name)
    return bytes && new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  }
  const slice = (bytes: Uint8Array, start: number, size: number): Uint8Array => {
    if (start + size > bytes.length) throw new Error('This SWORD module is damaged or incomplete.')
    return bytes.subarray(start, start + size)
  }
  if (driver.startsWith('raw')) {
    const index = view('.vss')
    const text = files.get(path)
    if (!index || !text) return null
    const length = wide ? 8 : 6
    return (entry) => {
      const at = entry * length
      if (at + length > index.byteLength) return null
      const start = index.getUint32(at, true)
      const size = wide ? index.getUint32(at + 4, true) : index.getUint16(at + 4, true)
      return size ? { place: `${start}:${size}`, bytes: slice(text, start, size) } : null
    }
  }
  // The letter says whether books, chapters or single verses were compressed together.
  const letter = ['b', 'c', 'v'].find((l) => files.has(`${path}.${l}zv`))
  const index = view(`.${letter}zv`)
  const blocks = view(`.${letter}zs`)
  const text = files.get(`${path}.${letter}zz`)
  if (!index || !blocks || !text) return null
  if (compression.toUpperCase() !== 'ZIP') {
    throw new Error(`This SWORD module uses ${compression} compression, which cannot be read here.`)
  }
  const length = wide ? 12 : 10
  let open = -1
  let block = new Uint8Array()
  return (entry) => {
    const at = entry * length
    if (at + length > index.byteLength) return null
    const number = index.getUint32(at, true)
    const start = index.getUint32(at + 4, true)
    const size = wide ? index.getUint32(at + 8, true) : index.getUint16(at + 8, true)
    if (!size) return null
    if (number !== open) {
      if ((number + 1) * 12 > blocks.byteLength) throw new Error('This SWORD module is damaged or incomplete.')
      const packed = slice(text, blocks.getUint32(number * 12, true), blocks.getUint32(number * 12 + 4, true))
      try { block = inflateSync(packed) } catch { throw new Error('This SWORD module is damaged or incomplete.') }
      open = number
    }
    return { place: `${number}:${start}:${size}`, bytes: slice(block, start, size) }
  }
}

export function readSwordModule(zip: Uint8Array): SwordModule {
  let unzipped: Record<string, Uint8Array>
  try {
    unzipped = unzipSync(zip, { filter: ({ name }) => !/(?:^|\/)__MACOSX\/|\/$/.test(name) })
  } catch {
    throw new Error('This zip file is damaged or incomplete.')
  }
  const files = new Map(Object.entries(unzipped).map(([name, bytes]) => [name.replaceAll('\\', '/').toLowerCase(), bytes]))
  const configs = [...files.keys()].filter((name) => /(?:^|\/)mods\.d\/[^/]+\.conf$/.test(name))
  if (configs.length !== 1) {
    throw new Error(configs.length
      ? 'This zip file holds several SWORD modules. Choose a zip file with one.'
      : 'This zip file is not a SWORD module. It should contain a mods.d folder and a modules folder.')
  }
  const settings = readSettings(files.get(configs[0])!)
  const setting = (key: string, fallback = ''): string => settings.get(key) || fallback
  // An empty key means the publisher locked it. A filled one still leaves the text encrypted.
  if (settings.has('CipherKey')) throw new Error('This SWORD module is locked by its publisher, so it cannot be imported.')
  const driver = setting('ModDrv').toLowerCase()
  if (!/^(?:raw|z)text4?$/.test(driver)) throw new Error('This SWORD module is not a Bible. Choose a Bible text module.')
  const versification = setting('Versification', 'KJV')
  if (!/^(?:KJV|NRSV)A?$/i.test(versification)) {
    throw new Error(`This SWORD module uses the ${versification} verse numbering, which cannot be read here yet.`)
  }

  const root = configs[0].slice(0, configs[0].lastIndexOf('mods.d/'))
  const folder = root + setting('DataPath').toLowerCase().replaceAll('\\', '/').replace(/^(?:\.?\/)+/, '').replace(/\/*$/, '/')
  const read = (name: string): Entry | null => readTestament(files, folder + name, driver, setting('CompressType', 'LZSS'))
  const testaments = [{ entry: read('ot'), books: CANON.slice(0, NT_START) }, { entry: read('nt'), books: CANON.slice(NT_START) }]
  if (testaments.every(({ entry }) => !entry)) throw new Error('This SWORD module is damaged or incomplete.')

  const sourceType = setting('SourceType')
  const quoteMarks = setting('OSISqToTick').toLowerCase() !== 'false'
  const verses = function* (): Generator<ModuleVerse> {
    for (const { entry, books } of testaments) {
      if (!entry) continue
      // The first two entries introduce the module and the testament. Every book and every
      // chapter then has one for its own heading.
      let index = 2
      for (const [book, chapters] of books) {
        index++
        for (const [i, kjv] of chapters.entries()) {
          index++
          let previous = ''
          for (let verse = 1; verse <= versesIn(versification, book, i + 1, kjv); verse++) {
            const found = entry(index++)
            // A translation that joins verses points each of them at the same words. Print them once.
            if (!found || found.place === previous) continue
            previous = found.place
            yield { book, chapter: i + 1, verse, text: swordText(decode(found.bytes), sourceType, quoteMarks, `${book} ${i + 1}:${verse}`) }
          }
        }
      }
    }
  }
  const name = setting('[name]')
  const title = setting('Description', name).replace(/\s+/g, ' ')
  return {
    title,
    abbrev: setting('Abbreviation', name || title).slice(0, 8),
    rtl: /^RtoL$/i.test(setting('Direction')),
    verses: verses()
  }
}
