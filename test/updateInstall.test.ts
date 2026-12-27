import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFailed, prepareUpdate, replaceableCopy, startInstall, SWAP, tidyUpdates } from '../src/main/updateInstall'

const place = vi.hoisted(() => ({ home: '', isPackaged: true }))
vi.mock('electron', () => ({ app: { getPath: () => place.home, get isPackaged() { return place.isPackaged } } }))

const BODY = Buffer.from('#!/bin/sh\necho new\n')
const digest = `sha256:${createHash('sha256').update(BODY).digest('hex')}`
const pending = (...parts: string[]) => join(place.home, 'pending-update', ...parts)
const pretend = (values: Record<string, unknown>) => vi.stubGlobal('process',
  Object.create(process, Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]))))
let server: Server
let requests = 0
let asset: { name: string; browser_download_url: string; digest?: string }

beforeEach(async () => {
  place.home = mkdtempSync(join(tmpdir(), 'obs update-'))
  place.isPackaged = true
  requests = 0
  server = createServer((_req, res) => { requests++; res.end(BODY) })
  await new Promise<void>(ok => server.listen(0, '127.0.0.1', ok))
  asset = { name: 'App-0.8.0-x86_64.AppImage', digest,
    browser_download_url: `http://127.0.0.1:${(server.address() as { port: number }).port}/app` }
})
afterEach(() => {
  server.close()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  rmSync(place.home, { recursive: true, force: true })
})

describe('getting an update ready', () => {
  const copy = { kind: 'appimage' as const, path: '/apps/App.AppImage' }
  const prepare = (signal = new AbortController().signal) => prepareUpdate(copy, '0.8.0', asset, () => undefined, signal)

  it('keeps a file that matches the published checksum, and does not download it twice', async () => {
    const ready = await prepare()
    expect(readFileSync(ready)).toEqual(BODY)
    if (process.platform !== 'win32') expect(statSync(ready).mode & 0o111).toBe(0o111)
    expect(await prepare()).toBe(ready)
    expect(requests).toBe(1)
    writeFileSync(ready, 'changed since')
    expect(readFileSync(await prepare())).toEqual(BODY)
    expect(requests).toBe(2)
  })
  it('refuses a file that does not match, or that has no checksum', async () => {
    asset.digest = `sha256:${'0'.repeat(64)}`
    await expect(prepare()).rejects.toThrow('damaged on the way')
    expect(readdirSync(pending('0.8.0'))).toEqual([])
    delete asset.digest
    await expect(prepare()).rejects.toThrow('checksum')
  })
  it('reports a cancelled download as cancelled', async () => {
    const stop = new AbortController()
    stop.abort()
    await expect(prepare(stop.signal)).rejects.toThrow('Download cancelled.')
  })
})

describe('which copies can replace themselves', () => {
  const as = (platform: string, execPath: string) => pretend({ platform, execPath })
  it('allows a Mac app in a folder that can be changed, but not a build, a hidden copy or a disk image', () => {
    const at = (...parts: string[]) => {
      const bundle = join(place.home, ...parts, 'Open Bible Study.app')
      mkdirSync(join(bundle, 'Contents/MacOS'), { recursive: true })
      as('darwin', join(bundle, 'Contents/MacOS/Open Bible Study'))
      return bundle
    }
    expect(at('Applications') && replaceableCopy()).toEqual({ kind: 'mac', path: join(place.home, 'Applications/Open Bible Study.app') })
    expect(at('AppTranslocation', 'x', 'd') && replaceableCopy()).toBeNull()
    as('darwin', '/Volumes/Missing/Open Bible Study.app/Contents/MacOS/Open Bible Study')
    expect(replaceableCopy()).toBeNull()
    at('Applications')
    place.isPackaged = false
    expect(replaceableCopy()).toBeNull()
  })
  it('needs the installer’s own folder on Windows and an AppImage on Linux', () => {
    as('win32', join(place.home, 'Open Bible Study.exe'))
    expect(replaceableCopy()).toBeNull()
    writeFileSync(join(place.home, 'Uninstall Open Bible Study.exe'), '')
    expect(replaceableCopy()).toEqual({ kind: 'windows', path: place.home })
    as('linux', '/tmp/.mount_x/open-bible-study')
    vi.stubEnv('APPIMAGE', '')
    expect(replaceableCopy()).toBeNull()
    const image = join(place.home, 'Study.AppImage')
    writeFileSync(image, '')
    vi.stubEnv('APPIMAGE', image)
    expect(replaceableCopy()).toEqual({ kind: 'appimage', path: image })
  })
})

it('clears installed updates and remembers one that did not take', () => {
  for (const version of ['0.7.0', '0.8.0', '0.9.0', '0.10.0']) {
    mkdirSync(pending(version), { recursive: true })
    writeFileSync(pending(version, 'app'), 'large')
  }
  writeFileSync(pending('0.9.0', 'tried'), '')
  tidyUpdates('0.8.0')
  expect(readdirSync(pending()).sort()).toEqual(['0.10.0', '0.9.0'])
  expect(readdirSync(pending('0.9.0'))).toEqual(['tried'])
  expect([installFailed('0.9.0'), installFailed('0.10.0')]).toEqual([true, false])
})

describe.skipIf(process.platform === 'win32')('swapping the copies', () => {
  const file = (name: string, says?: string) => {
    const path = join(place.home, name)
    if (says) writeFileSync(path, `#!/bin/sh\necho ${says} > "${join(place.home, 'opened')}"\n`, { mode: 0o755 })
    return path
  }
  const opened = async () => {
    await vi.waitFor(() => expect(existsSync(join(place.home, 'opened'))).toBe(true), 5000)
    return readFileSync(join(place.home, 'opened'), 'utf8').trim()
  }
  it('waits for the app to close, then opens the new copy in the same place', async () => {
    const [app, ready] = [file('My App', 'old'), file('ready', 'new')]
    const running = spawn('sleep', ['30'])
    const swap = spawn('/bin/sh', ['-c', SWAP, 'sh', String(running.pid), ready, app, file('previous'), '/usr/bin/env'])
    await new Promise(done => setTimeout(done, 500))
    expect(readFileSync(app, 'utf8')).toContain('echo old')
    running.kill()
    expect(await opened()).toBe('new')
    expect(readFileSync(app, 'utf8')).toContain('echo new')
    expect(readFileSync(file('previous'), 'utf8')).toContain('echo old')
    swap.kill()
  })
  it('puts the old copy back and opens it when the new one cannot be moved in', async () => {
    const app = file('My App', 'old')
    spawnSync('/bin/sh', ['-c', SWAP, 'sh', '999999', file('missing'), app, file('previous'), '/usr/bin/env'])
    expect(await opened()).toBe('old')
    expect(readFileSync(app, 'utf8')).toContain('echo old')
  })
  it('notes the attempt before the app closes', async () => {
    pretend({ pid: 999999 }) // an app that has already closed
    await startInstall({ kind: 'appimage', path: file('My App', 'old') }, '0.8.0', file('ready', 'new'))
    expect(installFailed('0.8.0')).toBe(true)
    expect(await opened()).toBe('new')
  })
})
