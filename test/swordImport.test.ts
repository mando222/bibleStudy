import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { zipSync } from 'fflate'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import kjvVerses from '../src/shared/moduleText/kjvVerses.json'

const profile = vi.hoisted(() => ({ root: '' }))
vi.mock('node:sqlite', () => createRequire(import.meta.url)('node:sqlite'))
vi.mock('../src/main/studyProfile', () => ({ studyProfile: () => profile }))
import * as user from '../src/main/db/user'

type Sample = [book: string, chapter: number, verse: number, source: string, printed?: string]
interface Module { conf: string[]; latin1?: boolean; verses: Sample[] }
interface Expected extends Module { title: string; abbrev: string; direction: string }
const samples: Record<string, Expected> = JSON.parse(readFileSync('test/fixtures/imports/sword.json', 'utf8'))

const value = (conf: string[], key: string) => conf.find((line) => line.startsWith(key + '='))?.slice(key.length + 1)

/** Where a verse stands in its testament's index: two introductions, then every book, chapter and verse. */
function position(book: string, chapter: number, verse: number, nrsv: boolean): number {
  const canon = kjvVerses as [string, number[]][]
  const start = canon.findIndex(([b]) => b === 'Matt')
  const at = canon.findIndex(([b]) => b === book)
  let index = 2
  for (const [b, chapters] of canon.slice(at < start ? 0 : start)) {
    index++
    for (const [i, kjv] of chapters.entries()) {
      if (b === book && i + 1 === chapter) return index + verse
      index += 1 + kjv + (nrsv && (b === '3John' || (b === 'Rev' && i === 11)) ? 1 : 0)
    }
  }
  throw new Error('No such verse')
}

/** Lay out a module as SWORD does. */
function buildModule({ conf, latin1, verses }: Module, wrap = ''): Record<string, Uint8Array> {
  const driver = value(conf, 'ModDrv')!
  const wide = driver.endsWith('4')
  const path = wrap + value(conf, 'DataPath')!.replace(/^\.\//, '').replace(/\/?$/, '/')
  const encode = (text: string) => Buffer.from(text, latin1 ? 'latin1' : 'utf8')
  const files: Record<string, Uint8Array> = { [`${wrap}mods.d/${value(conf, 'DataPath')!.split('/').filter(Boolean).pop()}.conf`]: encode(conf.join('\n') + '\n') }
  const matt = (kjvVerses as [string, number[]][]).findIndex(([b]) => b === 'Matt')
  for (const testament of ['ot', 'nt']) {
    const own = verses.filter(([book]) => ((kjvVerses as [string, number[]][]).findIndex(([b]) => b === book) < matt) === (testament === 'ot'))
    if (!own.length) continue
    const placed = own.map(([book, chapter, verse, source]) => ({ index: position(book, chapter, verse, /^NRSV/.test(value(conf, 'Versification') ?? '')), source: encode(source), book }))
    const length = driver.startsWith('Raw') ? (wide ? 8 : 6) : wide ? 12 : 10
    const index = Buffer.alloc((Math.max(...placed.map((p) => p.index)) + 1) * length)
    if (driver.startsWith('Raw')) {
      let text = Buffer.from('\n')
      for (const { index: at, source } of placed) {
        index.writeUInt32LE(text.length, at * length)
        if (wide) index.writeUInt32LE(source.length, at * length + 4)
        else index.writeUInt16LE(source.length, at * length + 4)
        text = Buffer.concat([text, source, Buffer.from('\n')])
      }
      Object.assign(files, { [path + testament]: text, [`${path}${testament}.vss`]: index })
      continue
    }
    // One compressed block for each book, as most modules have.
    const books = [...new Set(own.map(([book]) => book))]
    const blocks = Buffer.alloc(books.length * 12)
    let packed = Buffer.alloc(0)
    for (const [number, book] of books.entries()) {
      let block = Buffer.alloc(0)
      for (const { index: at, source } of placed.filter((p) => p.book === book)) {
        // Joined verses point at the same words.
        const joined = block.indexOf(source)
        index.writeUInt32LE(number, at * length)
        index.writeUInt32LE(joined < 0 ? block.length : joined, at * length + 4)
        if (wide) index.writeUInt32LE(source.length, at * length + 8)
        else index.writeUInt16LE(source.length, at * length + 8)
        if (joined < 0) block = Buffer.concat([block, source])
      }
      const compressed = deflateSync(block)
      blocks.writeUInt32LE(packed.length, number * 12)
      blocks.writeUInt32LE(compressed.length, number * 12 + 4)
      blocks.writeUInt32LE(block.length, number * 12 + 8)
      packed = Buffer.concat([packed, compressed])
    }
    Object.assign(files, { [`${path}${testament}.bzv`]: index, [`${path}${testament}.bzs`]: blocks, [`${path}${testament}.bzz`]: packed })
  }
  return files
}

const plain: Module = {
  conf: ['[Tiny]', 'DataPath=./modules/texts/ztext/tiny/', 'ModDrv=zText', 'CompressType=ZIP', 'SourceType=OSIS', 'Encoding=UTF-8', 'Description=Tiny Bible'],
  verses: [['Gen', 1, 1, 'In the beginning.']]
}
const withConf = (...lines: string[]): Module => ({
  ...plain, conf: [...plain.conf.filter((line) => !lines.some((l) => l.split('=')[0] === line.split('=')[0])), ...lines]
})

describe('SWORD modules', () => {
  let temp: string
  beforeAll(() => {
    temp = mkdtempSync(join(tmpdir(), 'obs-sword-'))
    profile.root = join(temp, 'profile')
    mkdirSync(profile.root)
    user.openUserDb()
  })
  afterAll(() => rmSync(temp, { recursive: true, force: true }))
  const zip = (files: Record<string, Uint8Array>): string => {
    const path = join(temp, 'module.zip')
    writeFileSync(path, zipSync(files))
    return path
  }
  const read = (id: string, sample: Sample[]) => sample.map(([book, chapter, verse]) =>
    user.getImportedChapter({ translation: id, book, chapter }).verses.find((v) => v.verse === verse)?.text)

  for (const [name, sample] of Object.entries(samples)) {
    it(`reads every verse of ${name} at its own reference`, () => {
      // Android's importer reads the same file. Set WRITE_FIXTURES=1 to rebuild it after editing sword.json.
      const path = join('test/fixtures/imports', name)
      if (process.env.WRITE_FIXTURES) writeFileSync(path, zipSync(buildModule(sample), { mtime: '2026-01-01' }))
      const imported = user.importModule(path)
      try {
        expect(imported).toMatchObject({ name: sample.title, abbrev: sample.abbrev, direction: sample.direction, verseCount: sample.verses.length })
        expect(read(imported.id, sample.verses)).toEqual(sample.verses.map((v) => v[4]))
      } finally { user.deleteImported(imported.id) }
    })
  }

  it.each([
    ['zText4', 'ZIP'], ['RawText', 'ZIP'], ['RawText4', 'ZIP'], ['zText', 'ZIP']
  ])('reads a %s module inside a folder that was zipped again', (driver, compression) => {
    const verses: Sample[] = [['Gen', 1, 1, 'First.'], ['John', 21, 25, 'Last of John.'], ['Rev', 22, 21, 'Last.']]
    const files = buildModule({ ...withConf(`ModDrv=${driver}`, `CompressType=${compression}`), verses }, 'Tiny/')
    files['__MACOSX/Tiny/mods.d/._tiny.conf'] = Buffer.from('junk')
    const { id } = user.importModule(zip(files))
    try { expect(read(id, verses)).toEqual(['First.', 'Last of John.', 'Last.']) } finally { user.deleteImported(id) }
  })

  it('prints joined verses once', () => {
    const verses: Sample[] = [['John', 3, 1, 'Two verses in one.'], ['John', 3, 2, 'Two verses in one.'], ['John', 3, 3, 'Alone.']]
    const { id, verseCount } = user.importModule(zip(buildModule({ ...plain, verses })))
    try {
      expect(verseCount).toBe(2)
      expect(read(id, verses)).toEqual(['Two verses in one.', undefined, 'Alone.'])
    } finally { user.deleteImported(id) }
  })

  it('adds quotation marks only where the module leaves them to the reader', () => {
    const verses: Sample[] = [['Gen', 1, 1, '<q level="1" sID="a"/>One <q level="2">two</q><q level="1" eID="a"/>']]
    for (const [conf, printed] of [['OSISqToTick=true', '"One \'two\'"'], ['OSISqToTick=false', 'One two']]) {
      const { id } = user.importModule(zip(buildModule({ ...withConf(conf), verses })))
      try { expect(read(id, verses)).toEqual([printed]) } finally { user.deleteImported(id) }
    }
  })

  it('says why a module cannot be imported and keeps nothing of it', () => {
    const before = user.listImported()
    const broken = buildModule(plain)
    broken['modules/texts/ztext/tiny/ot.bzz'] = Buffer.from('not compressed text')
    const cases: [Record<string, Uint8Array>, RegExp][] = [
      [buildModule(withConf('CipherKey=')), /locked by its publisher/],
      [buildModule(withConf('CipherKey=1234abcd5678efgh')), /locked by its publisher/],
      [buildModule(withConf('Versification=Synodal')), /Synodal verse numbering/],
      [buildModule(withConf('CompressType=LZSS')), /LZSS compression/],
      [{ ...buildModule(plain), 'mods.d/other.conf': Buffer.from('[Other]') }, /several SWORD modules/],
      [{ 'mods.d/notes.conf': Buffer.from('[Notes]\nModDrv=zCom\n') }, /not a Bible/],
      [{ 'mods.d/tiny.conf': buildModule(plain)['mods.d/tiny.conf'] }, /damaged or incomplete/],
      [{ 'photo.txt': Buffer.from('hello') }, /not a SWORD module/],
      [broken, /damaged or incomplete/]
    ]
    for (const [files, message] of cases) expect(() => user.importModule(zip(files)), String(message)).toThrow(message)
    // Sizes that promise a ZIP64 record the file does not have. This once left the unzip library searching forever.
    const start = Buffer.from('PK\x03\x04')
    const entry = Buffer.alloc(46 + 1)
    entry.writeUInt32LE(0x02014b50, 0)
    entry.writeUInt32LE(0xffffffff, 20)
    entry.writeUInt16LE(1, 28)
    entry.write('a', 46)
    const end64 = Buffer.alloc(56)
    end64.writeUInt32LE(0x06064b50, 0)
    end64.writeUInt32LE(1, 32)
    end64.writeUInt32LE(start.length, 48)
    const locator = Buffer.alloc(20)
    locator.writeUInt32LE(0x07064b50, 0)
    locator.writeUInt32LE(start.length + entry.length, 8)
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0)
    end.writeUInt16LE(0xffff, 8)
    end.writeUInt32LE(0xffffffff, 16)
    const endless = join(temp, 'endless.zip')
    writeFileSync(endless, Buffer.concat([start, entry, end64, locator, end]))
    expect(() => user.importModule(endless)).toThrow(/zip file is damaged/)
    const path = join(temp, 'cut.zip')
    writeFileSync(path, zipSync(buildModule(plain)).subarray(0, 60))
    expect(() => user.importModule(path)).toThrow(/damaged or incomplete/)
    expect(user.listImported()).toEqual(before)
  })
})
