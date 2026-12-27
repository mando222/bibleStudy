import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage } from '../src/shared/types'

const place = vi.hoisted(() => ({ home: '', canEncrypt: true }))
vi.mock('node:sqlite', () => createRequire(import.meta.url)('node:sqlite'))
vi.mock('electron', () => ({
  app: { getPath: () => place.home, getAppPath: () => process.cwd() },
  safeStorage: {
    isEncryptionAvailable: () => place.canEncrypt,
    getSelectedStorageBackend: () => 'gnome_libsecret',
    encryptString: (text: string) => Buffer.from(text).map(byte => byte ^ 0x5a),
    decryptString: (bytes: Buffer) => Buffer.from(bytes.map(byte => byte ^ 0x5a)).toString()
  }
}))
vi.mock('../src/main/db/bible', () => ({
  allVerses: () => [
    { book: 'Ps', chapter: 23, verse: 1, text: 'The LORD is my shepherd' },
    { book: 'John', chapter: 11, verse: 35, text: 'Jesus wept' }
  ],
  verseCount: () => 2
}))

interface Call { path: string; key?: string; body: { model?: string; messages?: ChatMessage[]; input?: string[]; temperature?: number } }
type Reply = (call: Call, res: ServerResponse) => void
const closers: (() => void)[] = []
const json = (res: ServerResponse, body: unknown, status = 200): void => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}
const sse = (res: ServerResponse, ...parts: string[]): void => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream' })
  for (const content of parts) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`)
  res.end('data: [DONE]\n\n')
}
/** Vectors whose direction depends on the subject and whose length depends on the model. */
const vector = (model: string, text: string): number[] =>
  [/shepherd/i.test(text) ? 1 : 0, /wept|cried/i.test(text) ? 1 : 0, ...Array(model === 'embed-large' ? 3 : 1).fill(0.1)]

async function aiServer(reply: Reply = () => undefined, models = ['study-chat', 'embed-small', 'embed-large']) {
  const calls: Call[] = []
  const server = createServer((req: IncomingMessage, res) => {
    const bytes: Buffer[] = []
    req.on('data', (part: Buffer) => bytes.push(part))
    req.on('end', () => {
      const text = Buffer.concat(bytes).toString()
      const call: Call = { path: req.url!, key: req.headers.authorization, body: text ? JSON.parse(text) : {} }
      calls.push(call)
      reply(call, res)
      if (res.writableEnded || res.headersSent) return
      if (call.path === '/v1/models') json(res, { data: models.map(id => ({ id })) })
      else if (call.path === '/v1/embeddings')
        json(res, { data: call.body.input!.map((t, index) => ({ index, embedding: vector(call.body.model!, t) })).reverse() })
      else if (call.path === '/v1/chat/completions' && call.body.messages) sse(res, 'An answer.')
      else json(res, { error: { message: 'not found' } }, 404)
    })
  })
  await new Promise<void>(ok => server.listen(0, '127.0.0.1', ok))
  const close = () => { server.closeAllConnections(); server.close() }
  closers.push(close)
  return { address: `127.0.0.1:${(server.address() as { port: number }).port}`, calls, close }
}
// Each case starts a fresh app: nothing cached, an empty profile folder.
const load = async () => ({
  ...(await import('../src/main/ai/provider')), ...(await import('../src/main/ai/server')),
  ...(await import('../src/main/ai/config')), ...(await import('../src/main/ai/documents')),
  ...(await import('../src/main/ai/vectors')), ...(await import('../src/main/ai/bibleIndex')),
  ...(await import('../src/main/ai/oldModels')), ...(await import('../src/main/ai/apiKey'))
})
const ask = async (ai: Awaited<ReturnType<typeof load>>, priorTurns: ChatMessage[] = [], signal?: AbortSignal) => {
  let text = ''
  for await (const part of ai.chatTurn({ system: 'Be careful.', priorTurns, userPrompt: 'Who wept?', signal })) text += part
  return text
}

beforeEach(() => {
  vi.resetModules()
  place.home = mkdtempSync(join(tmpdir(), 'obs-ai-server-'))
  place.canEncrypt = true
})
afterEach(async () => {
  closers.splice(0).forEach(close => close())
  ;(await import('../src/main/ai/vectors')).aiDb().close()
  rmSync(place.home, { recursive: true, force: true })
})

describe('server address', () => {
  it.each([
    ['localhost:11434', 'http://localhost:11434'],
    [' 192.168.1.20:8080/ ', 'http://192.168.1.20:8080'],
    ['[::1]:8080', 'http://[::1]:8080'],
    ['study-box.local:1234/v1', 'http://study-box.local:1234/v1'],
    ['api.example.com', 'https://api.example.com'],
    ['http://api.example.com', 'http://api.example.com'],
    ['https://api.example.com/api/v1/chat/completions?x=1#top', 'https://api.example.com/api/v1']
  ])('reads %s as %s', async (typed, expected) => expect((await load()).serverAddress(typed)).toBe(expected))
  it.each(['', 'http://', 'ftp://example.com', 'https://me:secret@example.com'])('refuses %j', async typed => {
    const { serverAddress } = await load()
    expect(() => serverAddress(typed)).toThrow()
  })
})

describe('connecting', () => {
  it('finds the API and suitable models, and keeps the key encrypted and out of the study profile', async () => {
    const server = await aiServer((call, res) => { if (call.key !== 'Bearer right-key') json(res, { error: 'no' }, 401) })
    const ai = await load()
    await expect(ai.connect(server.address, 'wrong-key')).rejects.toThrow('didn’t accept the API key')
    expect(ai.getConfig().baseUrl).toBe('')
    const status = await ai.connect(server.address, ' right-key ')
    expect(status).toMatchObject({ state: 'ready', hasApiKey: true, keySaved: true,
      config: { baseUrl: `http://${server.address}/v1`, chatModel: 'study-chat', embedModel: 'embed-small' } })
    expect(JSON.stringify(status)).not.toContain('right-key')
    for (const file of readdirSync(place.home)) expect(readFileSync(join(place.home, file), 'latin1')).not.toContain('right-key')
    vi.resetModules()
    expect(await ask(await load())).toBe('An answer.') // after a restart
  })
  it('never offers a saved key to a different server', async () => {
    const [first, second] = [await aiServer(), await aiServer()]
    const ai = await load()
    await ai.connect(first.address, 'private-key')
    await ai.connect(second.address)
    ai.setConfig({ baseUrl: `http://${second.address}/v1` }) // as a restored backup would
    await ask(ai)
    expect(second.calls.length).toBeGreaterThan(2)
    expect(second.calls.every(call => call.key === undefined)).toBe(true)
  })
  it('keeps a key only for the session when it can’t be stored safely', async () => {
    place.canEncrypt = false
    const server = await aiServer()
    const ai = await load()
    expect((await ai.connect(server.address, 'private-key')).keySaved).toBe(false)
    await ask(ai)
    expect(server.calls.at(-1)!.key).toBe('Bearer private-key')
    expect(readdirSync(place.home)).toEqual(['ai-config.json'])
  })
  it('explains an address with nothing behind it, and one that isn’t an AI server', async () => {
    const page = await aiServer((_call, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<p>Router</p>') })
    const ai = await load()
    await expect(ai.connect(page.address)).rejects.toThrow('isn’t an AI server')
    page.close()
    await expect(ai.connect(page.address)).rejects.toThrow(`Can’t reach the AI server at ${page.address}`)
    expect((await ai.status()).state).toBe('none')
  })
  it('points to the network permission when macOS holds the connection back', async () => {
    const ai = await load()
    const blocked = Object.assign(new TypeError('fetch failed'), { cause: { code: 'EHOSTUNREACH' } })
    vi.stubGlobal('fetch', vi.fn(async () => { throw blocked }))
    const platform = Object.getOwnPropertyDescriptor(process, 'platform')!
    try {
      Object.defineProperty(process, 'platform', { ...platform, value: 'darwin' })
      expect(await ai.connect('ai.test:8080')).toMatchObject({ state: 'none', networkBlocked: true, config: { baseUrl: '' } })
      expect(readdirSync(place.home)).toEqual([])
      vi.unstubAllGlobals()
      const server = await aiServer()
      await ai.connect(server.address)
      vi.stubGlobal('fetch', vi.fn(async () => { throw blocked }))
      expect(await ai.status()).toMatchObject({ state: 'unreachable', networkBlocked: true })
      await expect(ask(ai)).rejects.toThrow('Privacy & Security → Local Network')
      Object.defineProperty(process, 'platform', { ...platform, value: 'win32' })
      await expect(ai.connect('ai.test:8080')).rejects.toThrow('Check that it’s running and that the address is right.')
      expect((await ai.status()).networkBlocked).toBe(false)
    } finally {
      Object.defineProperty(process, 'platform', platform)
      vi.unstubAllGlobals()
    }
  })
  it('accepts a server that chats without listing models', async () => {
    const server = await aiServer((call, res) => {
      if (call.path.endsWith('/models')) json(res, {}, 404)
      else if (call.path === '/v1/chat/completions' && !call.body.messages) json(res, { error: 'messages required' }, 400)
    })
    const ai = await load()
    expect(await ai.connect(server.address)).toMatchObject({ state: 'ready', models: [], config: { chatModel: '' } })
    await expect(ask(ai)).rejects.toThrow('Choose a model')
    await ai.setModels({ chatModel: 'typed-model' })
    expect(await ask(ai)).toBe('An answer.')
    expect(server.calls.at(-1)!.body.model).toBe('typed-model')
  })
  it('keeps an earlier Ollama connection and starts everyone else unconnected', async () => {
    const { readConfig } = await load()
    const old = { baseUrl: 'http://localhost:11434', chatModel: '', embedModel: 'nomic-embed-text', provider: 'auto', chatTier: 'fast' }
    const none = { baseUrl: '', chatModel: '', embedModel: '' }
    expect(readConfig(old)).toEqual(none)
    expect(readConfig({ ...old, provider: 'bundled', chatModel: 'llama3.1' })).toEqual(none)
    expect(readConfig({ ...old, chatModel: 'llama3.1' }))
      .toEqual({ baseUrl: 'http://localhost:11434/v1', chatModel: 'llama3.1', embedModel: 'nomic-embed-text' })
  })
  it('removes only the models the app downloaded', async () => {
    const models = join(place.home, 'models')
    mkdirSync(models)
    for (const file of ['Llama-3.2-1B-Instruct-Q4_K_M.gguf', 'Qwen2.5-7B-Instruct-Q4_K_M.gguf.part', 'my-own-model.gguf'])
      writeFileSync(join(models, file), 'data')
    const ai = await load()
    expect((await ai.status()).oldModelBytes).toBe(8)
    ai.removeOldModels()
    expect(readdirSync(models)).toEqual(['my-own-model.gguf'])
  })
})

describe('replies', () => {
  const connected = async (reply: Reply) => {
    const server = await aiServer((call, res) => { if (call.path === '/v1/chat/completions') reply(call, res) })
    const ai = await load()
    await ai.connect(server.address)
    return { ai, server }
  }
  it('joins text split anywhere, including inside a letter', async () => {
    const { ai } = await connected((_call, res) => {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' })
      const bytes = Buffer.from(`: ping\r\n\r\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'ἐδάκρυσεν ὁ Ἰησοῦς' } }] })}\r\n\r\ndata: [DONE]\r\n\r\n`)
      let at = 0
      const next = (): void => { if (at >= bytes.length) { res.end(); return } res.write(bytes.subarray(at, at += 7)); setImmediate(next) }
      next()
    })
    expect(await ask(ai)).toBe('ἐδάκρυσεν ὁ Ἰησοῦς')
  })
  it('hides a model’s written reasoning', async () => {
    const { ai } = await connected((_call, res) => sse(res, '\n<th', 'ink>Who? John', ' 11.</thi', 'nk>\n', '\nJesus', ' wept.'))
    expect(await ask(ai)).toBe('Jesus wept.')
  })
  it('keeps text that only looks like the start of a tag', async () => {
    const { ai } = await connected((_call, res) => sse(res, '<th'))
    expect(await ask(ai)).toBe('<th')
  })
  it('reads a reply sent in one piece', async () => {
    const { ai } = await connected((_call, res) => json(res, { choices: [{ message: { content: 'Jesus wept.' } }] }))
    expect(await ask(ai)).toBe('Jesus wept.')
  })
  it('retries without a temperature for models that set their own', async () => {
    const { ai, server } = await connected((call, res) => {
      if (call.body.temperature !== undefined) json(res, { error: { message: 'Unsupported value: temperature' } }, 400)
    })
    expect(await ask(ai)).toBe('An answer.')
    expect(server.calls.filter(call => call.path === '/v1/chat/completions').map(call => call.body.temperature)).toEqual([0.2, undefined])
  })
  it('reports errors sent mid-reply, dropped connections and empty replies', async () => {
    let step = 0
    const { ai } = await connected((_call, res) => {
      step++
      if (step === 3) return sse(res)
      res.writeHead(200, { 'Content-Type': 'text/event-stream' })
      if (step === 1) res.end('data: {"error":{"message":"out of memory"}}\n\n')
      else { res.write('data: {"choices":[{"delta":{"content":"Je"}}]}\n\n'); setTimeout(() => res.destroy(), 50) }
    })
    await expect(ask(ai)).rejects.toThrow('out of memory')
    await expect(ask(ai)).rejects.toThrow('connection to the AI server was lost')
    await expect(ask(ai)).rejects.toThrow('without a reply')
  })
  it('stops a reply when asked', async () => {
    const { ai } = await connected((_call, res) => {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' })
      res.write('data: {"choices":[{"delta":{"content":"Je"}}]}\n\n')
    })
    const stop = new AbortController()
    setTimeout(() => stop.abort(), 100)
    await expect(ask(ai, [], stop.signal)).rejects.toMatchObject({ name: 'AbortError' })
  })
  it('sends the latest turns that fit, beginning with a question', async () => {
    const { ai, server } = await connected(() => undefined)
    const turns = Array.from({ length: 12 }, (_, i): ChatMessage =>
      ({ role: i % 2 ? 'assistant' : 'user', content: `${i} ${'x'.repeat(2500)}` }))
    await ask(ai, turns)
    const sent = server.calls.at(-1)!.body.messages!
    expect(sent.map(m => m.role).slice(0, 2)).toEqual(['system', 'user'])
    expect(sent.at(-2)!.content.startsWith('11 ')).toBe(true)
    expect(sent.length).toBe(8)
  })
})

describe('search', () => {
  const note = (name: string, text: string): string => {
    const path = join(place.home, name)
    writeFileSync(path, text)
    return path
  }
  it('uses added documents by their words when the server has no search model', async () => {
    const server = await aiServer(undefined, ['study-chat'])
    const ai = await load()
    expect((await ai.connect(server.address)).config.embedModel).toBe('')
    const doc = await ai.importDocument(note('lazarus.txt', 'At the tomb of Lazarus the crowd saw Him weep.'))
    expect(ai.retrieveDocs(['tomb', 'lazarus', 'crowd'])).toEqual([{ text: 'At the tomb of Lazarus the crowd saw Him weep.', source: 'lazarus.txt' }])
    expect(ai.retrieveDocs(['shepherd', 'psalm', 'lazarus'])).toEqual([])
    ai.setDocumentActive(doc.id, false)
    expect(ai.retrieveDocs(['lazarus'])).toEqual([])
    await expect(ai.buildBibleIndex('KJV', () => undefined)).rejects.toThrow('Choose a search model')
  })
  it('never mixes two search models, and moves documents to the new one', async () => {
    const server = await aiServer()
    const ai = await load()
    await ai.connect(server.address)
    await ai.importDocument(note('care.txt', 'A shepherd guards the flock.'))
    await ai.buildBibleIndex('KJV', () => undefined)
    const search = async (question: string) => {
      const [v] = await ai.embed([question], 'query')
      return { verses: ai.searchBible('KJV', v, 1).map(hit => hit.text), docs: ai.retrieveDocs([], v) }
    }
    const both = { verses: ['The LORD is my shepherd'], docs: [{ text: 'A shepherd guards the flock.', source: 'care.txt' }] }
    expect(await search('Who is my shepherd?')).toEqual(both)

    await ai.setModels({ embedModel: 'embed-large' })
    await ai.embedDocuments()
    expect(ai.indexStatus('KJV')).toMatchObject({ bibleIndexed: 2, stale: true }) // kept until a rebuild is chosen
    expect(await search('Who is my shepherd?')).toEqual({ verses: [], docs: [] })

    await ai.buildBibleIndex('KJV', () => undefined)
    expect(ai.indexStatus('KJV')).toMatchObject({ bibleIndexed: 2, stale: false })
    expect(await search('Who is my shepherd?')).toEqual(both)
  })
  it('says the connection was lost when the server goes away while indexing', async () => {
    let drop = false
    const server = await aiServer((call, res) => {
      if (!drop || call.path !== '/v1/embeddings') return
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.write('{"data":[')
      setTimeout(() => res.destroy(), 20)
    })
    const ai = await load()
    await ai.connect(server.address)
    drop = true
    await expect(ai.buildBibleIndex('KJV', () => undefined)).rejects.toThrow('connection to the AI server was lost')
  })
  it('keeps the old index when the new model fails, and refuses a model that can’t search', async () => {
    let broken = false
    const server = await aiServer((call, res) => {
      if (call.path === '/v1/embeddings' && (broken || call.body.model === 'study-chat')) json(res, { error: { message: 'no embeddings' } }, 500)
    })
    const ai = await load()
    await ai.connect(server.address)
    await ai.buildBibleIndex('KJV', () => undefined)
    await expect(ai.setModels({ embedModel: 'study-chat' })).rejects.toThrow('no embeddings')
    expect(ai.getConfig().embedModel).toBe('embed-small')
    await ai.setModels({ embedModel: 'embed-large' })
    broken = true
    await expect(ai.buildBibleIndex('KJV', () => undefined)).rejects.toThrow('no embeddings')
    expect(ai.indexedCount('KJV')).toBe(2)
    expect(existsSync(join(place.home, 'ai.sqlite'))).toBe(true)
  })
})
