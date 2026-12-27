import { isIP } from 'node:net'
import type { ChatMessage } from '../../shared/types'

/**
 * Client for any server that speaks the OpenAI-style HTTP API: llama.cpp, LM Studio, Ollama, vLLM
 * and most hosted services. No SDK. Nothing here runs until the reader connects a server.
 */
export interface AiServer {
  baseUrl: string // includes the API path, e.g. http://localhost:11434/v1
  apiKey: string
}

export class ServerError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

/** macOS is keeping the app off the local network, or nothing is at that address. It doesn't say which. */
export class NetworkBlockedError extends Error {}

/** Turn what the reader typed into an address, accepting a bare host or a pasted endpoint. */
export function serverAddress(input: string): string {
  const typed = input.trim()
  if (!typed) throw new Error('Enter the address of your AI server.')
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(typed)
  let url: URL
  try {
    url = new URL(hasScheme ? typed : `http://${typed}`)
  } catch {
    throw new Error('That address isn’t valid. Try something like http://localhost:11434.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:')
    throw new Error('The address must start with http:// or https://.')
  if (url.username || url.password)
    throw new Error('Leave the user name and password out of the address. Use the API key box instead.')
  // A bare public name gets an encrypted connection. Home servers rarely have a certificate.
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (!hasScheme && !isIP(host) && host.includes('.') && !host.endsWith('.local')) url.protocol = 'https:'
  const path = url.pathname
    .replace(/\/+$/, '')
    .replace(/\/(?:chat\/completions|completions|embeddings|models)$/, '')
  return url.origin + path
}

async function failure(res: Response): Promise<ServerError> {
  let detail = ''
  try {
    const body = (await res.text()).slice(0, 4000)
    const json = JSON.parse(body) as { error?: { message?: string } | string; message?: string; detail?: unknown }
    const found = (typeof json.error === 'string' ? json.error : json.error?.message) ?? json.message ?? json.detail
    if (typeof found === 'string') detail = found.slice(0, 300)
  } catch {
    /* not a JSON error — the status is all there is */
  }
  if (res.status === 401 || res.status === 403)
    return new ServerError('The AI server didn’t accept the API key. Check the key and connect again.', res.status)
  return new ServerError(`The AI server returned an error (${res.status})${detail ? `: ${detail}` : '.'}`, res.status)
}

async function request(server: AiServer, path: string, init: RequestInit = {}): Promise<Response> {
  if (server.apiKey && !/^[\x21-\x7e]+$/.test(server.apiKey))
    throw new Error('The API key contains a character that can’t be sent. Paste it again.')
  let res: Response
  try {
    res = await fetch(server.baseUrl + path, {
      ...init,
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(server.apiKey ? { Authorization: `Bearer ${server.apiKey}` } : {})
      }
    })
  } catch (error) {
    // A Stop is reported as itself; a timeout or a refused connection means nobody answered.
    if (init.signal?.aborted && (init.signal.reason as Error)?.name !== 'TimeoutError') throw error
    const unreachable = `Can’t reach the AI server at ${new URL(server.baseUrl).host}.`
    // What macOS answers for a device on the local network until the reader allows the app.
    if (process.platform === 'darwin' && (error as { cause?: { code?: string } }).cause?.code === 'EHOSTUNREACH')
      throw new NetworkBlockedError(
        `${unreachable} If macOS asks to let Open Bible Study find devices on your network, choose Allow, then try again. ` +
          'You can also turn it on in System Settings → Privacy & Security → Local Network. ' +
          'If it’s already on, check that the server is running and that the address is right.'
      )
    throw new Error(`${unreachable} Check that it’s running and that the address is right.`)
  }
  if (!res.ok) throw await failure(res)
  return res
}

const LOST = 'The connection to the AI server was lost before the reply finished.'

/** The reply as JSON, or null when it is something else, such as a web page. */
async function readJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw new Error(LOST)
  }
}

export async function listModels(server: AiServer): Promise<string[]> {
  const res = await request(server, '/models', { signal: AbortSignal.timeout(8000) })
  const body = await readJson<{ data?: { id?: unknown }[] }>(res)
  if (!Array.isArray(body?.data)) throw new ServerError('The server didn’t return a list of models.', 404)
  return body.data.flatMap((m) => (typeof m.id === 'string' ? [m.id] : []))
}

/** Some servers can chat but don't list their models. An empty request tells them apart from a web page. */
async function canChat(server: AiServer): Promise<boolean> {
  try {
    await request(server, '/chat/completions', { method: 'POST', body: '{}', signal: AbortSignal.timeout(8000) })
    return false // a chat server never accepts a request without messages
  } catch (error) {
    if (!(error instanceof ServerError)) throw error
    if (error.status === 401 || error.status === 403) throw error
    return error.status === 400 || error.status === 422
  }
}

/** Find the API under the address the reader typed. Most servers keep it at /v1. */
export async function findServer(address: string, apiKey: string): Promise<{ server: AiServer; models: string[] }> {
  const base = serverAddress(address)
  const versioned = { baseUrl: `${base}/v1`, apiKey }
  const asTyped = { baseUrl: base, apiKey }
  const candidates = new URL(base).pathname === '/' ? [versioned, asTyped] : [asTyped, versioned]
  for (const server of candidates) {
    try {
      return { server, models: await listModels(server) }
    } catch (error) {
      if (!(error instanceof ServerError) || error.status === 401 || error.status === 403) throw error
    }
  }
  for (const server of candidates) if (await canChat(server)) return { server, models: [] }
  throw new Error(
    `Something answered at ${new URL(base).host}, but it isn’t an AI server this app can use. It needs an OpenAI-compatible API.`
  )
}

interface ChatPayload {
  choices?: { delta?: { content?: string | null }; message?: { content?: string | null } }[]
  error?: { message?: string } | string
}

function contentOf(json: string): string {
  let payload: ChatPayload
  try {
    payload = JSON.parse(json) as ChatPayload
  } catch {
    return '' // keep-alive or malformed line
  }
  if (payload.error) {
    const detail = typeof payload.error === 'string' ? payload.error : payload.error.message
    throw new ServerError(`The AI server stopped with an error${detail ? `: ${detail}` : '.'}`, 500)
  }
  const choice = payload.choices?.[0]
  return choice?.delta?.content ?? choice?.message?.content ?? ''
}

async function* replyParts(res: Response, signal?: AbortSignal): AsyncGenerator<string> {
  if (res.headers.get('content-type')?.includes('application/json')) {
    yield contentOf(await res.text())
    return
  }
  const decoder = new TextDecoder()
  let rest = ''
  try {
    for await (const bytes of res.body as unknown as AsyncIterable<Uint8Array>) {
      const lines = (rest + decoder.decode(bytes, { stream: true })).split('\n')
      rest = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const data = line.slice(5).trim()
        if (data === '[DONE]') return
        yield contentOf(data)
      }
    }
    if (rest.startsWith('data:')) yield contentOf(rest.slice(5).trim())
  } catch (error) {
    if (signal?.aborted || error instanceof ServerError) throw error
    throw new Error(LOST)
  }
}

/** Some models write their reasoning into the reply between <think> tags. Show only the answer. */
export async function* withoutThinking(parts: AsyncIterable<string>): AsyncGenerator<string> {
  const [open, close] = ['<think>', '</think>']
  let state: 'start' | 'thinking' | 'gap' | 'answer' = 'start'
  let held = ''
  for await (const part of parts) {
    if (state === 'answer') {
      if (part) yield part
      continue
    }
    held += part
    if (state === 'start') {
      const text = held.trimStart()
      if (text.startsWith(open)) state = 'thinking'
      else if (open.startsWith(text)) continue // not enough text yet to tell
      else state = 'gap'
    }
    if (state === 'thinking') {
      const end = held.indexOf(close)
      if (end < 0) continue
      held = held.slice(end + close.length)
      state = 'gap'
    }
    const answer = held.trimStart()
    if (!answer) continue
    state = 'answer'
    yield answer
  }
  if (state === 'start' && held.trim()) yield held.trimStart()
}

/** Stream one chat reply. */
export async function* chatStream(
  server: AiServer,
  model: string,
  messages: ChatMessage[],
  signal?: AbortSignal
): AsyncGenerator<string> {
  const ask = (options: object): Promise<Response> =>
    request(server, '/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ model, messages, stream: true, ...options }),
      signal
    })
  let res: Response
  try {
    // A low temperature keeps study answers close to the passages they cite.
    res = await ask({ temperature: 0.2 })
  } catch (error) {
    // Some models accept only their own temperature.
    if (!(error instanceof ServerError && error.status === 400 && /temperature/i.test(error.message))) throw error
    res = await ask({})
  }
  let replied = false
  for await (const text of withoutThinking(replyParts(res, signal))) {
    replied = true
    yield text
  }
  if (!replied) throw new Error('The AI server finished without a reply. Try again or choose another model.')
}

/** Embed one or more texts, returning one vector per input in the same order. */
export async function embedTexts(
  server: AiServer,
  model: string,
  input: string[],
  signal?: AbortSignal
): Promise<number[][]> {
  const timeout = AbortSignal.timeout(60_000)
  const res = await request(server, '/embeddings', {
    method: 'POST',
    body: JSON.stringify({ model, input }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout
  })
  const body = await readJson<{ data?: { index?: number; embedding?: unknown }[] }>(res)
  const vectors: number[][] = []
  body?.data?.forEach((row, i) => {
    if (Array.isArray(row.embedding) && row.embedding.length && row.embedding.every(Number.isFinite))
      vectors[row.index ?? i] = row.embedding as number[]
  })
  if (vectors.length !== input.length || input.some((_, i) => vectors[i]?.length !== vectors[0].length))
    throw new Error('The AI server didn’t return usable search data for that model.')
  return vectors
}
