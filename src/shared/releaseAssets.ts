// Picking the right installer out of a GitHub release. Kept pure (no Electron) so it can be
// unit-tested against the asset names our own release workflow actually produces — the names come
// from electron-builder.yml's artifactName patterns, and GitHub rewrites spaces to dots:
//   Open.Bible.Study-0.1.2-mac-arm64.dmg
//   Open.Bible.Study-0.1.2-setup.exe
//   Open.Bible.Study-0.1.2-x86_64.AppImage
//   Open.Bible.Study-0.1.2-amd64.deb

export interface ReleaseAsset {
  name: string
  browser_download_url: string
  /** "sha256:…", worked out by GitHub when the file was published. */
  digest?: string
}

/** electron-builder, Debian and AppImage all spell the same architecture differently. */
function archAliases(arch: string): string[] {
  return arch === 'arm64' ? ['arm64', 'aarch64'] : ['x64', 'x86_64', 'amd64']
}

/**
 * The asset matching this platform/arch, or null when there isn't one — in which case the caller
 * should send the user to the release page. Returning null is deliberate: handing someone an
 * installer for the wrong architecture is worse than asking them to choose.
 */
export function pickReleaseAsset(
  assets: ReleaseAsset[],
  platform: string,
  arch: string
): ReleaseAsset | null {
  const find = (re: RegExp): ReleaseAsset | null => assets.find((a) => re.test(a.name)) ?? null
  const arches = archAliases(arch)

  if (platform === 'darwin') {
    for (const a of arches) {
      const hit = find(new RegExp(`-mac-${a}\\.dmg$`, 'i'))
      if (hit) return hit
    }
    return null // e.g. an Intel Mac when only an arm64 .dmg was published
  }

  if (platform === 'win32') return find(/-setup\.exe$/i)

  if (platform === 'linux') {
    for (const ext of ['AppImage', 'deb']) {
      for (const a of arches) {
        const hit = find(new RegExp(`[-._]${a}\\.${ext}$`, 'i'))
        if (hit) return hit
      }
    }
  }
  return null // unknown platform — send the user to the release page, don't guess
}

/**
 * Only this project's own releases, and only over https. Anyone can publish files on github.com, so
 * the address must name this repository too.
 *
 * The dots are escaped on purpose: an unescaped `.` matches any character, so `github.com` also
 * matched `githubXcom`. Everything the app opens or fetches passes through here.
 */
export function isReleaseUrl(url: string): boolean {
  return /^https:\/\/github\.com\/mando222\/bibleStudy\/releases\//.test(url) && !/\/\.{1,2}(\/|$)|\\|%2e/i.test(url)
}

/**
 * A filename safe to write into the Downloads folder.
 *
 * The asset name arrives in a network response, so it must never be able to steer where we write —
 * no directory separators, no `..`, no leading dot, nothing but word characters, dots and dashes.
 */
export function safeAssetFilename(name: string): string {
  const base = (name.split(/[\\/]/).pop() ?? '').replace(/[^\w.-]/g, '_').replace(/^[.]+/, '')
  return base || 'update'
}
