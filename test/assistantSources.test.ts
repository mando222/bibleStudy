import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answer } from '../src/main/ai/assistant'
import { retrieveGuide } from '../src/main/ai/appGuide'
import { importDocument } from '../src/main/ai/documents'
import { inEdition, readLookup } from '../src/main/ai/lookup'
import { addChunks, searchChunkWords } from '../src/main/ai/vectors'
import { chatTurn } from '../src/main/ai/provider'
import { citationLabel, joinCitations } from '../src/shared/refs'
import type { ChatMessage } from '../src/shared/types'

vi.mock('node:sqlite', () => createRequire(import.meta.url)('node:sqlite'))
vi.mock('electron', () => ({ app: { getAppPath: () => process.cwd() } }))
vi.mock('../src/main/ai/provider', () => ({
  embed: async (texts: string[]) => texts.map(() => [1, 2]),
  chatTurn: vi.fn(async function* () { yield 'answer' })
}))
vi.mock('../src/main/ai/vectors', () => ({
  hasBibleIndex: () => false, searchChunks: () => [], searchChunkWords: vi.fn(() => []), upsertDocument: vi.fn(),
  addChunks: vi.fn(), vectorsStale: () => false, chunksWithoutVectors: () => []
}))

it('imports readable text from a real one-page PDF using the installed parser', async () => {
  const doc = await importDocument('test/fixtures/study-note.pdf')
  expect(doc.chunks).toBe(1)
  expect(addChunks).toHaveBeenCalledWith(doc.id, ['The shepherd study note.'])
})

it('offers help with the AI server without attaching it to Bible questions', () => {
  const titles = (question: string) => retrieveGuide(question).map(hit => hit.text.split('\n')[0])
  expect(titles('How do I change the AI server or its model?')[0]).toBe('AI setup for the assistant')
  for (const question of ['In John 11:35, who wept? Answer in one sentence.', 'Whom did Paul serve?',
    'How does Isaiah 53 connect to Acts 8?', 'What model of leadership does Peter give?', 'Explain the address to the church in Rome.'])
    expect(titles(question), question).not.toContain('AI setup for the assistant')
  expect(titles('In John 11:35, who wept? Answer in one sentence.')).toEqual([])
  expect(titles('What does the Bible say about worry? Cite verses.')).toEqual([])
})

describe.skipIf(!existsSync('resources/bible.sqlite'))('named-passage grounding', () => {
  it('recovers the published wording when a saved selection contains a custom display word', async () => {
    const reply = answer([{ role: 'user', content: 'Explain the selection.' }],
      { translation: 'KJV' }, [{ translation: 'KJV', book: 'Gen', bookName: 'Genesis', chapter: 1,
        verse: 1, text: 'AuditDisplay' }])
    const { value } = await reply.next()
    expect(value?.citations?.[0]).toMatchObject({ text: 'In the beginning God created the heaven and the earth.' })
    for await (const _event of reply) { /* inspect the generated prompt */ }
    expect(vi.mocked(chatTurn).mock.lastCall?.[0].userPrompt).not.toContain('AuditDisplay')
  })
  it('reads the open chapter when a single verse has focus', async () => {
    const reply = answer([{ role: 'user', content: 'Explain this chapter.' }],
      { translation: 'KJV' }, [], 'Open passage: Psalm 23:4 (KJV)')
    const { value } = await reply.next()
    expect(value?.citations?.filter(c => c.book === 'Ps').map(c => c.verse)).toEqual([1, 2, 3, 4, 5, 6])
    await reply.return()
  })

  it('reports a missing passage even if a second reference was found', async () => {
    const reply = answer([{ role: 'user', content: 'Compare John 3:16 and John 3:99.' }], { translation: 'KJV' })
    for await (const _event of reply) { /* consume the answer to inspect the prompt */ }
    expect(vi.mocked(chatTurn).mock.lastCall?.[0].userPrompt).toContain('John 3:99 is unavailable')
  })

  it('retains the bounds of an explicitly selected range', () => {
    expect(citationLabel({ book: 'Ps', bookName: 'Psalms', chapter: 23, verse: 1, endVerse: 4, text: 'selection' }))
      .toBe('Psalms 23:1–4')
  })
  it('places the requested full text first without needing a semantic index', async () => {
    const reply = answer([{ role: 'user', content: 'Explain John 3:16–18.' }], { translation: 'KJV' })
    const { value } = await reply.next()
    expect(value?.citations?.slice(0, 3)).toMatchObject([
      { book: 'John', chapter: 3, verse: 16, translation: 'KJV', text: expect.stringMatching(/^For God so loved the world.*everlasting life\.$/) },
      { verse: 17 }, { verse: 18 }
    ])
    await reply.return()
  })
})

describe('where the model says to look', () => {
  it('reads references and words, joining ranges that overlap', () => {
    const { passages, words } = readLookup(
      '**Passages:** John 11:33-38; John 11:28-33; 1 Peter 5:7, Philippians 4:6-7\n\n**Words:** careful, "take no thought"; none, !')
    expect(passages).toEqual([
      { book: 'John', chapter: 11, firstVerse: 28, lastChapter: 11, lastVerse: 38 },
      { book: '1Pet', chapter: 5, firstVerse: 7, lastChapter: 5, lastVerse: 7 },
      { book: 'Phil', chapter: 4, firstVerse: 6, lastChapter: 4, lastVerse: 7 }
    ])
    expect(words).toEqual(['careful', 'take no thought'])
  })
  it.each(['I am not sure what you mean.', '', 'Passages: Hezekiah 3:16; John 40:1'])('finds nothing in %j', reply =>
    expect(readLookup(reply)).toEqual({ passages: [], words: [] }))
  it('notices when the Bible is not the place to look', () =>
    expect(readLookup('Passages: \nWords:')).toEqual({ passages: [], words: [], notBible: true }))
  it('follows an edition that numbers its verses differently', () => {
    const psalm = { book: 'Ps', chapter: 55, firstVerse: 22, lastChapter: 55, lastVerse: 22 }
    expect(inEdition(psalm, 'BSB')).toEqual(psalm)
    expect(inEdition(psalm, 'LXX')).toMatchObject({ chapter: 54, lastChapter: 54 })
    expect(inEdition({ book: 'Ps', chapter: 23, lastChapter: 23 }, 'LXX')).toEqual({ book: 'Ps', chapter: 22, lastChapter: 22 })
    expect(inEdition({ book: 'Matt', chapter: 6, firstVerse: 25, lastChapter: 6, lastVerse: 34 }, 'LXX')).toBeNull()
  })
})

describe.skipIf(!existsSync('resources/bible.sqlite'))('questions that name no passage', () => {
  const plan = (reply: string) => vi.mocked(chatTurn).mockImplementationOnce(async function* () { yield reply })
  const ask = async (question: string, earlier: ChatMessage[] = [], translation = 'KJV', signal?: AbortSignal) => {
    const reply = answer([...earlier, { role: 'user', content: question }], { translation }, [], 'Open passage: John 1 (KJV)', signal)
    const { value } = await reply.next()
    for await (const _event of reply) { /* let the answer be requested */ }
    return joinCitations(value?.citations ?? []).map(citationLabel)
  }
  const wept: ChatMessage[] = [{ role: 'user', content: 'In John 11:35, who wept?' }, { role: 'assistant', content: 'Jesus wept.' }]
  beforeEach(() => vi.mocked(chatTurn).mockClear())

  it('answers a topic from the passages the model points to, in the reader’s translation', async () => {
    plan('Passages: Matthew 6:25-34; Philippians 4:6-7\nWords: take no thought')
    const sources = await ask('What does the Bible say about worry? Cite verses.')
    expect(sources.slice(0, 2)).toEqual(['Matthew 6:25–34', 'Philippians 4:6–7'])
    const [lookup, reply] = vi.mocked(chatTurn).mock.calls.map(([call]) => call.userPrompt)
    expect(lookup).toContain('Translation: King James Version')
    expect(reply).toContain('(Philippians 4:6) Be careful for nothing;')
  })
  it('tells the model about the conversation so a follow-up keeps its place', async () => {
    plan('Passages: John 11:32-37\nWords:')
    expect((await ask('Why did he weep?', wept))[0]).toBe('John 11:32–37')
    expect(vi.mocked(chatTurn).mock.calls[0][0].userPrompt).toContain('Reader: In John 11:35, who wept?\nAssistant: Jesus wept.')
  })
  it('falls back to the last passage named when the model gives no plan', async () => {
    vi.mocked(chatTurn).mockImplementationOnce(async function* () { throw new Error('busy') })
    expect((await ask('Why did he weep, according to the verses around it?', wept))[0]).toBe('John 11:30–40')
    plan('I can help with that.')
    expect(await ask('What does the Bible say about worry?', wept)).not.toContain('John 11:30–40')
  })
  it('leaves room for Scripture beside long documents', async () => {
    vi.mocked(searchChunkWords).mockReturnValueOnce(Array.from({ length: 5 }, (_, i) => ({ text: `${i}`.repeat(1400), source: 'paper.pdf' })))
    plan('Passages: Psalm 119:1-176; Philippians 4:6-7\nWords:')
    const sources = await ask('How does my paper treat worry?')
    expect(sources[0]).toBe('paper.pdf')
    expect(sources[1]).toMatch(/^Psalms 119:1–\d+$/)
    expect(sources[2]).toBe('Philippians 4:6–7')
  })
  it('leaves chance verses out of help with the app, but never leaves a question with nothing', async () => {
    plan('Passages:\nWords:')
    expect(await ask('How do I turn on Strong’s numbers?')).toEqual(['App guide'])
    plan('Passages:\nWords:')
    expect(await ask('Was Melchizedek a king?')).toContain('Genesis 14:18')
  })
  it('asks only once when the question names its passage', async () => {
    await ask('Explain Psalm 23:1.')
    expect(chatTurn).toHaveBeenCalledTimes(1)
  })
  it('stops while it is still choosing where to look', async () => {
    const stop = new AbortController()
    vi.mocked(chatTurn).mockImplementationOnce(async function* () { stop.abort(); throw new Error('stopped') })
    await expect(ask('What about worry?', [], 'KJV', stop.signal)).rejects.toThrow(/abort/i)
    expect(chatTurn).toHaveBeenCalledTimes(1)
  })
})
