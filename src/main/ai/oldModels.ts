import { app } from 'electron'
import { existsSync, readdirSync, rmdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Up to 0.7.0 the assistant downloaded these models. Nothing uses them now, and they are large.
const FILES = [
  'Llama-3.2-1B-Instruct-Q4_K_M.gguf',
  'Llama-3.2-3B-Instruct-Q4_K_M.gguf',
  'Qwen2.5-7B-Instruct-Q4_K_M.gguf',
  'nomic-embed-text-v1.5.Q4_K_M.gguf'
].flatMap((file) => [file, `${file}.part`])

const folder = (): string => join(app.getPath('userData'), 'models')
const present = (): string[] => FILES.map((file) => join(folder(), file)).filter((path) => existsSync(path))

export function oldModelBytes(): number {
  return present().reduce((total, path) => total + statSync(path).size, 0)
}

/** Delete only the files the app downloaded itself, leaving anything else in the folder. */
export function removeOldModels(): void {
  for (const path of present()) rmSync(path)
  if (existsSync(folder()) && !readdirSync(folder()).length) rmdirSync(folder())
}
