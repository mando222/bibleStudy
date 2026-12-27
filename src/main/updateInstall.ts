import { app } from 'electron'
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, createReadStream, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { chmod, rename, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
import { downloadToFile } from './download'
import { isNewerVersion } from '../shared/semver'
import { safeAssetFilename, type ReleaseAsset } from '../shared/releaseAssets'
import type { UpdateProgress } from '../shared/types'

/**
 * Replacing this copy of the app with a newer one, only ever after the reader asks.
 *
 * The usual updaters don't fit: macOS's own refuses an app without an Apple certificate, which this
 * project doesn't have. So the app downloads the same installer a reader would, checks it against
 * the SHA-256 GitHub publishes for that release, gets it ready while the reader keeps reading, and
 * swaps the copies once the app has closed. Where that can't work, it saves the installer instead.
 */

export type InstallKind = 'mac' | 'windows' | 'appimage'
interface Copy {
  kind: InstallKind
  /** The .app, the .AppImage, or the installed Windows folder. */
  path: string
}

const run = promisify(execFile)

function writable(...paths: string[]): boolean {
  try {
    for (const path of paths) accessSync(path, constants.W_OK)
    return true
  } catch {
    return false
  }
}

/** This copy, if it can replace itself. A .deb, a build folder or a copy inside a .dmg can't. */
export function replaceableCopy(): Copy | null {
  if (!app.isPackaged) return null
  if (process.platform === 'darwin') {
    const path = resolve(process.execPath, '../../..')
    // macOS runs a download that was never moved to Applications from a hidden read-only copy.
    const real = path.endsWith('.app') && !path.includes('/AppTranslocation/')
    return real && writable(path, dirname(path)) ? { kind: 'mac', path } : null
  }
  if (process.platform === 'win32') {
    const path = dirname(process.execPath)
    // Only the installer leaves an uninstaller, and only it can find this folder again.
    return readdirSync(path).some((name) => /^Uninstall .+\.exe$/i.test(name)) ? { kind: 'windows', path } : null
  }
  const path = process.env.APPIMAGE
  return path && existsSync(path) && writable(path, dirname(path)) ? { kind: 'appimage', path } : null
}

const home = (): string => join(app.getPath('userData'), 'pending-update')
const folder = (version: string): string => join(home(), safeAssetFilename(version))
const attempt = (version: string): string => join(folder(version), 'tried')

/** An update that was tried and didn't take shouldn't be offered the same way again. */
export const installFailed = (version: string): boolean => existsSync(attempt(version))

/** Drop updates that are now installed, and the files of one that failed. */
export function tidyUpdates(current: string): void {
  if (!existsSync(home())) return
  for (const version of readdirSync(home())) {
    const failed = isNewerVersion(version, current) && installFailed(version)
    if (!failed && isNewerVersion(version, current)) continue
    rmSync(folder(version), { recursive: true, force: true })
    if (failed) markAttempt(version)
  }
}

function markAttempt(version: string): void {
  mkdirSync(folder(version), { recursive: true })
  writeFileSync(attempt(version), '')
}

async function sha256(path: string): Promise<string> {
  const hash = createHash('sha256')
  await pipeline(createReadStream(path), hash)
  return hash.digest('hex')
}

/** Copy the app out of its disk image and make sure it is intact, is this app, and is that version. */
async function openDiskImage(dmg: string, version: string, target: string, current: string): Promise<void> {
  const mount = join(dirname(dmg), 'mount')
  const partial = `${target}.partial`
  mkdirSync(mount, { recursive: true })
  await run('/usr/bin/hdiutil', ['attach', dmg, '-nobrowse', '-readonly', '-noautoopen', '-mountpoint', mount])
  try {
    const name = readdirSync(mount).find((entry) => entry.endsWith('.app'))
    if (!name) throw new Error('The download doesn’t contain the app.')
    await rm(partial, { recursive: true, force: true })
    await run('/usr/bin/ditto', [join(mount, name), partial])
  } finally {
    await run('/usr/bin/hdiutil', ['detach', mount, '-force']).catch(() => undefined)
  }
  const info = async (bundle: string, key: string): Promise<string> =>
    (await run('/usr/bin/plutil', ['-extract', key, 'raw', join(bundle, 'Contents/Info.plist')])).stdout.trim()
  await run('/usr/bin/codesign', ['--verify', '--strict', partial])
  if ((await info(partial, 'CFBundleIdentifier')) !== (await info(current, 'CFBundleIdentifier')) ||
      (await info(partial, 'CFBundleShortVersionString')) !== version)
    throw new Error('The download isn’t the expected version of the app.')
  await rename(partial, target)
  await rm(dmg, { force: true })
}

/**
 * Download a release and get it ready to swap in. Resolves with the file or app to install. One
 * that is already here, from an earlier session, isn't downloaded again.
 */
export async function prepareUpdate(
  copy: Copy,
  version: string,
  asset: ReleaseAsset,
  onProgress: (p: UpdateProgress) => void,
  signal: AbortSignal
): Promise<string> {
  const expected = /^sha256:([0-9a-f]{64})$/i.exec(asset.digest ?? '')?.[1].toLowerCase()
  if (!expected) throw new Error('GitHub didn’t publish a checksum for this download.')
  const dir = folder(version)
  const ready = join(dir, copy.kind === 'mac' ? 'Open Bible Study.app' : safeAssetFilename(asset.name))
  if (existsSync(ready) && (copy.kind === 'mac' || (await sha256(ready)) === expected)) return ready

  const file = join(dir, `unchecked-${safeAssetFilename(asset.name)}`)
  const got = await downloadToFile(asset.browser_download_url, file, onProgress, signal)
  if (!got.ok) throw new Error(got.error)
  try {
    if ((await sha256(file)) !== expected)
      throw new Error('The download was damaged on the way, so it wasn’t used. Try again.')
    if (copy.kind === 'mac') await openDiskImage(file, version, ready, copy.path)
    else {
      if (copy.kind === 'appimage') await chmod(file, 0o755)
      await rename(file, ready)
    }
    signal.throwIfAborted()
    return ready
  } catch (error) {
    await rm(file, { force: true })
    throw signal.aborted ? new Error('Download cancelled.') : error
  }
}

/**
 * Wait for the app to close, swap the new copy in, and open it. If the swap fails, the old copy goes
 * back and opens instead. The old copy waits in the update's own folder, which the next launch clears.
 */
export const SWAP = `
pid=$1; new=$2; app=$3; old=$4; shift 4
tries=0
while kill -0 "$pid" 2>/dev/null; do
  tries=$((tries + 1))
  [ "$tries" -gt 300 ] && exit 1
  sleep 0.2
done
[ -e "$app" ] && rm -rf "$old"
if mv "$app" "$old"; then
  mv "$new" "$app" || { rm -rf "$app"; mv "$old" "$app"; }
fi
"$@" "$app" >/dev/null 2>&1 &
`

/** Start the swap. It does its work once this process has gone, so close the app right after. */
export async function startInstall(copy: Copy, version: string, ready: string): Promise<void> {
  const [command, args]: [string, string[]] =
    copy.kind === 'windows'
      ? [ready, ['--updated', '/S', '--force-run']]
      : ['/bin/sh', ['-c', SWAP, 'sh', String(process.pid), ready, copy.path, join(folder(version), 'previous'),
          ...(copy.kind === 'mac' ? ['/usr/bin/open'] : ['/usr/bin/env'])]]
  // The new AppImage must not inherit the paths of the one that is closing.
  const { APPDIR: _dir, APPIMAGE: _image, ARGV0: _name, OWD: _cwd, ...env } = process.env
  const child = spawn(command, args, { detached: true, stdio: 'ignore', cwd: app.getPath('userData'), env })
  await new Promise<void>((started, failed) => {
    child.once('spawn', started)
    child.once('error', failed)
  })
  child.unref()
  markAttempt(version)
}
