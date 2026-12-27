import { apiKeyFor, forgetApiKey, saveApiKey } from './apiKey'
import { getConfig, setConfig } from './config'
import { oldModelBytes } from './oldModels'
import { chatStream, embedTexts, findServer, listModels, NetworkBlockedError, serverAddress, ServerError, type AiServer } from './server'
import type { AiConfig, AiStatus, ChatMessage } from '../../shared/types'

const NOT_CONNECTED = 'Connect an AI server first. Open the assistant and enter its address.'

function connected(): AiServer | null {
  const { baseUrl } = getConfig()
  return baseUrl ? { baseUrl, apiKey: apiKeyFor(baseUrl) } : null
}

/** Embedding models turn text into numbers for search and can't hold a conversation. */
const isSearchModel = (id: string): boolean => /embed|\bbge\b|\be5\b|\bgte\b|minilm/i.test(id)

function firstChatModel(models: string[]): string {
  return models.find((id) => !isSearchModel(id)) ?? models[0] ?? ''
}

/** Connect to a server, choosing models it offers. An omitted key keeps the one saved for that server. */
export async function connect(address: string, apiKey?: string): Promise<AiStatus> {
  const key = apiKey?.trim() ?? apiKeyFor(serverAddress(address))
  const found = await findServer(address, key).catch((error: unknown) => {
    if (error instanceof NetworkBlockedError) return error
    throw error
  })
  if (found instanceof NetworkBlockedError)
    return { ...current(), state: connected() ? 'unreachable' : 'none', error: found.message, networkBlocked: true }
  const { server, models } = found
  const before = getConfig()
  const kept = (id: string): string => (models.includes(id) ? id : '')
  let embedModel = kept(before.embedModel) || (models.find(isSearchModel) ?? '')
  if (embedModel) embedModel = await embedTexts(server, embedModel, ['test']).then(() => embedModel, () => '')
  const keySaved = saveApiKey(server.baseUrl, key)
  setConfig({ baseUrl: server.baseUrl, chatModel: kept(before.chatModel) || firstChatModel(models), embedModel })
  return { ...(await status()), keySaved }
}

export function disconnect(): void {
  forgetApiKey()
  setConfig({ baseUrl: '', chatModel: '', embedModel: '' })
}

export async function setModels(patch: Partial<Pick<AiConfig, 'chatModel' | 'embedModel'>>): Promise<void> {
  const server = connected()
  if (!server) throw new Error(NOT_CONNECTED)
  if (patch.embedModel) await embedTexts(server, patch.embedModel, ['test'])
  setConfig(patch)
}

/** The latest turns that fit comfortably beside the passages, starting with a question. */
function recentTurns(turns: ChatMessage[], maxChars = 16_000): ChatMessage[] {
  let used = 0
  let start = turns.length
  while (start > 0 && (used += turns[start - 1].content.length) <= maxChars) start--
  while (start < turns.length && turns[start].role !== 'user') start++
  return turns.slice(start)
}

/** Stream one conversation turn. */
export async function* chatTurn(opts: {
  system: string
  priorTurns: ChatMessage[]
  userPrompt: string
  signal?: AbortSignal
}): AsyncGenerator<string> {
  const server = connected()
  if (!server) throw new Error(NOT_CONNECTED)
  const model = getConfig().chatModel || firstChatModel(await listModels(server).catch(() => []))
  if (!model) throw new Error('Choose a model in the assistant’s server settings first.')
  yield* chatStream(
    server,
    model,
    [
      { role: 'system', content: opts.system },
      ...recentTurns(opts.priorTurns),
      { role: 'user', content: opts.userPrompt }
    ],
    opts.signal
  )
}

type EmbedRole = 'document' | 'query'

/** Vectors for search by meaning, or [] when no search model is connected. */
export async function embed(
  texts: string[],
  role: EmbedRole = 'document',
  signal?: AbortSignal
): Promise<number[][]> {
  const server = connected()
  const { embedModel } = getConfig()
  if (!server || !embedModel) return []
  const id = embedModelId()
  // nomic-embed-text expects each text to say whether it is a document or a question.
  const inputs = /nomic/i.test(embedModel) ? texts.map((t) => `search_${role}: ${t}`) : texts
  const vectors = await embedTexts(server, embedModel, inputs, signal)
  if (embedModelId() !== id) throw new Error('The search model changed. Start again.')
  return vectors
}

/**
 * A stable identity for the search model, so the vector store never compares vectors made by
 * different models (silently wrong results). Servers can reuse a name for another model, so the
 * address is part of it. "sd1" marks the document/query prefixes above.
 */
export function embedModelId(): string {
  const { baseUrl, embedModel } = getConfig()
  return `server:${baseUrl}:${embedModel}:sd1`
}

/** What is saved on this computer, without contacting the server. */
function current(): Omit<AiStatus, 'state'> {
  return { config: getConfig(), hasApiKey: !!connected()?.apiKey, keySaved: true, oldModelBytes: oldModelBytes(), models: [] }
}

export async function status(): Promise<AiStatus> {
  const server = connected()
  const found = current()
  if (!server) return { ...found, state: 'none' }
  try {
    found.models = await listModels(server)
  } catch (error) {
    // A server that chats without listing its models was already checked when it was connected.
    if (!(error instanceof ServerError && (error.status === 404 || error.status === 405)))
      return {
        ...found,
        state: 'unreachable',
        error: error instanceof Error ? error.message : String(error),
        networkBlocked: error instanceof NetworkBlockedError
      }
  }
  if (!getConfig().chatModel && found.models.length) setConfig({ chatModel: firstChatModel(found.models) })
  return { ...found, state: 'ready', config: getConfig() }
}
