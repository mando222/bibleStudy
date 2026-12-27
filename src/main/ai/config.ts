import { studyProfile } from '../studyProfile'
import { atomicWrite } from '../notebookFiles'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import type { AiConfig } from '../../shared/types'

function configPath(): string {
  return join(studyProfile().root, 'ai-config.json')
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

/** Read saved settings, including those written when the app still ran its own model. */
export function readConfig(saved: Record<string, unknown>): AiConfig {
  const config = { baseUrl: text(saved.baseUrl), chatModel: text(saved.chatModel), embedModel: text(saved.embedModel) }
  if (!('provider' in saved)) return config
  // Up to 0.7.0 a chat model was only recorded for readers whose assistant ran on Ollama. Keep that
  // connection. Everyone else used the built-in model and has no server yet.
  const usedOllama = saved.provider === 'ollama' || (saved.provider === 'auto' && config.chatModel !== '')
  return usedOllama && config.baseUrl
    ? { ...config, baseUrl: `${config.baseUrl.replace(/\/+$/, '')}/v1` }
    : { baseUrl: '', chatModel: '', embedModel: '' }
}

let cache: AiConfig | null = null

export function getConfig(): AiConfig {
  if (cache) return cache
  try {
    cache = readConfig(JSON.parse(readFileSync(configPath(), 'utf8')) as Record<string, unknown>)
  } catch {
    cache = readConfig({})
  }
  return cache
}

export function setConfig(patch: Partial<AiConfig>): AiConfig {
  const next = { ...getConfig(), ...patch }
  atomicWrite(configPath(), JSON.stringify(next, null, 2))
  cache = next
  return next
}
