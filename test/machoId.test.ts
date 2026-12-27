import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const { programId, setProgramId } = createRequire(import.meta.url)('../build/machoId.cjs') as {
  programId(bundleId: string): Buffer
  setProgramId(executable: string, bundleId: string): void
}

/** A Mac program with a small command before its ID, and code after it. */
function program(commands: [type: number, body: Buffer][], magic = 0xfeedfacf): Buffer {
  const parts = commands.map(([type, body]) => {
    const head = Buffer.alloc(8)
    head.writeUInt32LE(type, 0)
    head.writeUInt32LE(8 + body.length, 4)
    return Buffer.concat([head, body])
  })
  const header = Buffer.alloc(32)
  header.writeUInt32LE(magic, 0)
  header.writeUInt32LE(parts.length, 16)
  header.writeUInt32LE(Buffer.concat(parts).length, 20)
  return Buffer.concat([header, ...parts, Buffer.from('code')])
}

it('gives the Mac app its own ID and changes nothing else', () => {
  const dir = mkdtempSync(join(tmpdir(), 'macho-'))
  const file = join(dir, 'App')
  const shared = Buffer.from('4c4c44db55553144a15d5c7f8c883657', 'hex')
  const mine = programId('com.example.study')
  try {
    writeFileSync(file, program([[0x19, Buffer.alloc(16, 7)], [0x1b, shared], [0x32, Buffer.alloc(8, 9)]]))
    setProgramId(file, 'com.example.study')
    expect(readFileSync(file)).toEqual(program([[0x19, Buffer.alloc(16, 7)], [0x1b, mine], [0x32, Buffer.alloc(8, 9)]]))
    expect(programId('com.example.study')).toEqual(mine)
    expect(programId('com.example.other')).not.toEqual(mine)
    expect(mine.toString('hex')).toMatch(/^.{12}5.{3}[89ab].{15}$/)

    writeFileSync(file, program([[0x19, Buffer.alloc(16)]]))
    expect(() => setProgramId(file, 'com.example.study')).toThrow('no program ID')
    writeFileSync(file, program([[0x1b, shared]], 0xbebafeca))
    expect(() => setProgramId(file, 'com.example.study')).toThrow('single-architecture')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
