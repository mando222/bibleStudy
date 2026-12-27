import { app, safeStorage } from 'electron'
import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWrite } from '../notebookFiles'

/**
 * The AI server's API key. It lives outside the study profile, so backups never contain it, and it is
 * encrypted by the operating system. It belongs to the one server it was entered for: a changed
 * address, including one restored from a backup, never receives it.
 */
interface SavedKey {
  origin: string
  key: string
}
let current: SavedKey | null | undefined

const keyPath = (): string => join(app.getPath('userData'), 'ai-server-key')

function canEncrypt(): boolean {
  if (!safeStorage.isEncryptionAvailable()) return false
  // Without a system keyring, Linux only disguises the text with a fixed password.
  return process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text'
}

function load(): SavedKey | null {
  if (current !== undefined) return current
  try {
    current = JSON.parse(safeStorage.decryptString(Buffer.from(readFileSync(keyPath(), 'utf8'), 'base64'))) as SavedKey
  } catch {
    current = null // none saved, or the system refused to unlock it
  }
  return current
}

export function apiKeyFor(baseUrl: string): string {
  if (!baseUrl) return ''
  const saved = load()
  return saved && saved.origin === new URL(baseUrl).origin ? saved.key : ''
}

/** Remember the key. Returns false when it could only be kept until the app closes. */
export function saveApiKey(baseUrl: string, key: string): boolean {
  forgetApiKey()
  if (!key) return true
  current = { origin: new URL(baseUrl).origin, key }
  if (!canEncrypt()) return false
  atomicWrite(keyPath(), safeStorage.encryptString(JSON.stringify(current)).toString('base64'))
  return true
}

export function forgetApiKey(): void {
  current = null
  rmSync(keyPath(), { force: true })
}
