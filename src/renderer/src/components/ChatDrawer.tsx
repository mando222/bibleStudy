import StudyDrawer from './StudyDrawer'
import { useEffect, useRef, useState } from 'react'
import type { AiDoc, AiIndexStatus, AiStatus, ChatCitation } from '@shared/types'
import { useAppStore, type ChatMsg as Msg } from '@/store/useAppStore'
import { mapPassage, mapChapter } from '@shared/passageMapping'
import { BOOK_BY_ID } from '@shared/books'
import { citationLabel, joinCitations } from '@shared/refs'
import { SparkleIcon, SendIcon, FileIcon, SettingsIcon } from './icons'
import AiServerSettings from './AiServerSettings'
import NetworkPermission from './NetworkPermission'
import LinkedScripture from './LinkedScripture'

const withError = (reply: string, error: string): string => `${reply ? `${reply}\n\n` : ''}⚠️ ${error}`

export default function ChatDrawer(): JSX.Element {
  const open = useAppStore((s) => s.assistantOpen)
  const setOpen = useAppStore((s) => s.setAssistantOpen)
  const primary = useAppStore((s) => s.primary)
  const goToVerse = useAppStore((s) => s.goToVerse)
  const openSearchHit = useAppStore((s) => s.openSearchHit)
  const openCitation = (c: ChatCitation): void => {
    if (c.source) return
    if (c.translation) openSearchHit({ ...c, snippet: c.text })
    else goToVerse(c.book, c.chapter, c.verse)
  }
  const pendingContext = useAppStore((s) => s.pendingContext)
  const clearPendingContext = useAppStore((s) => s.clearPendingContext)
  const savedChat = useAppStore((s) => s.chatMessages)
  const persistChat = useAppStore((s) => s.setChatMessages)
  // Live "what am I looking at" context, so the assistant can resolve "this verse" / "here".
  const activity = useAppStore((s) => s.activity)
  const book = useAppStore((s) => s.book)
  const chapter = useAppStore((s) => s.chapter)
  const activeVerse = useAppStore((s) => s.activeVerse)
  const activePlace = useAppStore((s) => s.activePlace)
  const activePerson = useAppStore((s) => s.activePerson)
  const activeEvent = useAppStore((s) => s.activeEvent)

  const referenceEdition = useAppStore(s => s.referenceEdition || s.primary)
  const buildActiveContext = (): string | undefined => {
    const parts: string[] = []
    const ref = activeVerse != null
      ? mapPassage({ book, chapter, verse: activeVerse }, referenceEdition, primary)
      : mapChapter({ book, chapter }, referenceEdition, primary)
    if (ref) {
      const bookName = BOOK_BY_ID[ref.book]?.name ?? ref.book
      parts.push(`Open passage: ${bookName} ${ref.chapter}${'verse' in ref ? ':' + ref.verse : ''} (${primary})`)
    }
    if (activity === 'maps' && activePlace) parts.push(`Selected place: ${activePlace.name}`)
    if (activity === 'genealogies' && activePerson)
      parts.push(`Selected person: ${activePerson.name}`)
    if (activity === 'timelines' && activeEvent) parts.push(`Selected event: ${activeEvent.name}`)
    return parts.join('. ') || undefined
  }

  const [status, setStatus] = useState<AiStatus | null>(null)
  const [messages, setMessages] = useState<Msg[]>(() => savedChat)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  // A stable id per conversation so the main process can cancel its reply.
  const [convId, setConvId] = useState(() => `c_${Date.now().toString(36)}`)
  const clearAfterStop = useRef(false)
  const resetConversation = (): void => {
    setConvId(`c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`)
    setMessages([])
  }
  const stop = (): void => void window.ai?.stop(convId)
  const newConversation = (): void => {
    if (busy) {
      clearAfterStop.current = true
      stop()
    } else resetConversation()
  }
  const finishTurn = (): void => {
    if (clearAfterStop.current) {
      clearAfterStop.current = false
      resetConversation()
    }
    setBusy(false)
  }
  const [ground, setGround] = useState(true)
  const [showDocs, setShowDocs] = useState(false)
  const [docs, setDocs] = useState<AiDoc[]>([])
  const [docBusy, setDocBusy] = useState(false)
  const [docErr, setDocErr] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const loadDocs = (): void => {
    window.ai
      ?.listDocuments()
      .then(setDocs)
      .catch(() => undefined)
  }
  const importDoc = async (): Promise<void> => {
    setDocErr(null)
    setDocBusy(true)
    try {
      const d = await window.ai.importDocument()
      if (d) loadDocs()
    } catch (e) {
      setDocErr(e instanceof Error ? e.message : String(e))
    } finally {
      setDocBusy(false)
    }
  }
  const toggleDoc = async (id: string, active: boolean): Promise<void> => {
    await window.ai.setDocumentActive(id, active)
    loadDocs()
  }
  const removeDoc = async (id: string): Promise<void> => {
    await window.ai.deleteDocument(id)
    loadDocs()
  }
  const activeDocs = docs.filter((d) => d.active).length

  const [idx, setIdx] = useState<AiIndexStatus | null>(null)
  const [idxErr, setIdxErr] = useState<string | null>(null)
  useEffect(() => {
    setIdxErr(null)
    window.ai
      ?.indexStatus(primary)
      .then(setIdx)
      .catch(() => undefined)
    const unsub = window.ai?.onIndexProgress(setIdx)
    return unsub
  }, [primary])
  const indexDone = !!idx && idx.bibleTotal > 0 && idx.bibleIndexed >= idx.bibleTotal && !idx.stale
  const indexPct = idx && idx.bibleTotal ? Math.round((100 * idx.bibleIndexed) / idx.bibleTotal) : 0
  // buildBibleIndex rejects when the embedding model isn't ready — show that rather than
  // leaving the user with a bar that silently stops.
  const buildIndex = async (): Promise<void> => {
    setIdxErr(null)
    try {
      await window.ai?.buildBibleIndex(primary)
    } catch (e) {
      setIdxErr(e instanceof Error ? e.message : String(e))
    } finally {
      window.ai
        ?.indexStatus(primary)
        .then(setIdx)
        .catch(() => undefined)
    }
  }

  const showServer = useAppStore((s) => s.aiServerOpen)
  const setShowServer = useAppStore((s) => s.setAiServerOpen)
  const refreshStatus = async (): Promise<void> => {
    await window.ai
      ?.status()
      .then(changeStatus)
      .catch(() => setStatus(null))
  }
  // Contact the server only when the reader opens the assistant, never at launch. Settings can
  // change the server too, so look again when they close.
  const settingsOpen = useAppStore((s) => s.settingsOpen)
  useEffect(() => {
    if (open && !settingsOpen) void refreshStatus()
  }, [open, settingsOpen])
  const changeStatus = (next: AiStatus): void => {
    setStatus(next)
    if (next.state !== 'none' && !next.config.chatModel) setShowServer(true) // still needs a model
    window.ai
      ?.indexStatus(primary)
      .then(setIdx)
      .catch(() => undefined)
  }

  useEffect(() => {
    loadDocs()
    const unsub = window.ai?.onToken((ev) => {
      if (clearAfterStop.current) return
      setMessages((prev) => {
        if (!prev.length) return prev
        const copy = [...prev]
        const last = { ...copy[copy.length - 1] }
        if (last.role !== 'assistant') return prev
        if (ev.citations) last.citations = ev.citations
        if (ev.token) last.content += ev.token
        if (ev.error) last.content = withError(last.content, ev.error)
        copy[copy.length - 1] = last
        return copy
      })
    })
    return unsub
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages])

  // Persist the transcript once a turn settles (not on every streamed token).
  useEffect(() => {
    if (!busy) persistChat(messages)
  }, [busy, messages, persistChat])

  // Re-run the last question, replacing its answer.
  const regenerate = async (): Promise<void> => {
    if (busy || !window.ai) return
    let idx = messages.length - 1
    while (idx >= 0 && messages[idx].role !== 'user') idx--
    if (idx < 0) return
    const context = messages[idx].questionContext ?? {
      grounding: ground ? { translation: primary } : null, selection: [], active: buildActiveContext()
    }
    const history = messages.slice(0, idx + 1).map((m) => ({ role: m.role, content: m.content }))
    setMessages([...messages.slice(0, idx + 1), { role: 'assistant', content: '' }])
    setBusy(true)
    try {
      await window.ai.chat(
        convId,
        history,
        context.grounding,
        context.selection,
        context.active
      )
    } catch (e) {
      setMessages((prev) => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role === 'assistant') last.content = withError(last.content, e instanceof Error ? e.message : String(e))
        return copy
      })
    } finally { finishTurn() }
  }

  const send = async (): Promise<void> => {
    const q = input.trim()
    if (!q || busy || !window.ai) return
    setInput('')
    const history = [...messages.map((m) => ({ role: m.role, content: m.content })), {
      role: 'user' as const,
      content: q
    }]
    const selection: ChatCitation[] = pendingContext ? [{ ...pendingContext, translation: pendingContext.translation ?? primary }] : []
    const context = {
      grounding: ground ? { translation: pendingContext?.translation ?? primary } : null,
      selection,
      active: buildActiveContext()
    }
    setMessages((prev) => [...prev, { role: 'user', content: q, questionContext: context }, { role: 'assistant', content: '' }])
    setBusy(true)
    clearPendingContext()
    try {
      await window.ai.chat(convId, history, context.grounding, selection, context.active)
    } catch (e) {
      setMessages((prev) => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role === 'assistant') last.content = withError(last.content, e instanceof Error ? e.message : String(e))
        return copy
      })
    } finally { finishTurn() }
  }

  return (
    <StudyDrawer name="Assistant" open={open} onClose={() => setOpen(false)}>
      <div className="h-12 shrink-0 border-b border-line px-3 flex items-center gap-2">
        <SparkleIcon className="w-5 h-5 text-accent" />
        <span className="font-semibold text-sm text-ink">Assistant</span>
        <div className="flex-1" />
        <button
          onClick={() => setShowDocs((v) => !v)}
          className={`flex items-center gap-1 text-xs px-1.5 py-1 rounded-md ${
            showDocs ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-elevated'
          }`}
          title="Documents used as context"
        >
          <FileIcon className="w-3.5 h-3.5" />
          {activeDocs > 0 && <span className="tabular-nums">{activeDocs}</span>}
        </button>
        <button
          onClick={() => setShowServer(!showServer)}
          aria-label="AI server settings"
          aria-expanded={showServer}
          title="AI server settings"
          className={`px-1.5 py-1 rounded-md ${showServer ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-elevated'}`}
        >
          <SettingsIcon className="w-3.5 h-3.5" />
        </button>
        {messages.length > 0 && (
          <button onClick={newConversation} className="text-xs text-muted hover:text-accent px-2">
            Clear
          </button>
        )}
        <button aria-label="Close assistant" onClick={() => setOpen(false)} className="w-7 h-7 rounded-md text-muted hover:bg-elevated">
          ✕
        </button>
      </div>

      {showServer && status && status.state !== 'none' && (
        <div className="shrink-0 max-h-[60%] overflow-y-auto border-b border-line bg-elevated/40 p-3">
          <AiServerSettings status={status} onStatus={changeStatus} />
        </div>
      )}
      {status?.state === 'unreachable' && (
        <div className="shrink-0 border-b border-line px-3 py-2">
          {status.networkBlocked ? <NetworkPermission retry={refreshStatus} /> : (
            <p role="status" className="text-xs text-muted">
              {status.error}{' '}
              <button className="text-accent hover:underline" onClick={() => void refreshStatus()}>Try again</button>
            </p>
          )}
        </div>
      )}

      {showDocs && status && status.state !== 'none' && (
        <div className="border-b border-line p-3 bg-elevated/40">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-wider text-faint">
              Documents · used as context
            </span>
            <button
              onClick={() => void importDoc()}
              disabled={docBusy}
              className="text-xs text-accent hover:underline disabled:opacity-50"
            >
              {docBusy ? 'Adding…' : '+ Add document…'}
            </button>
          </div>
          {docErr && <div className="text-xs text-red-500 mb-1">{docErr}</div>}
          {docs.length === 0 ? (
            <p className="text-xs text-muted leading-relaxed">
              Add your notes or a position paper (PDF, txt, md). Parts of checked documents that match
              your question are sent to your AI server with it.
            </p>
          ) : (
            <ul className="space-y-1 max-h-40 overflow-y-auto">
              {docs.map((d) => (
                <li key={d.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={d.active}
                    onChange={(e) => void toggleDoc(d.id, e.target.checked)}
                  />
                  <span className="flex-1 truncate text-ink" title={d.name}>
                    {d.name}
                  </span>
                  <span className="text-[11px] text-faint tabular-nums" title="chunks">
                    {d.chunks}
                  </span>
                  <button
                    onClick={() => void removeDoc(d.id)}
                    className="text-xs text-muted hover:text-red-500"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 pt-2 border-t border-line">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-faint">
                Semantic search · {primary}
              </span>
              {!status.config.embedModel ? null : indexDone ? (
                <span className="text-xs text-accent">On ✓</span>
              ) : idx?.building ? (
                <span className="text-xs text-muted tabular-nums">Building… {indexPct}%</span>
              ) : (
                <button onClick={() => void buildIndex()} className="text-xs text-accent hover:underline">
                  {idx?.stale ? 'Rebuild index' : 'Build index'}
                </button>
              )}
            </div>
            {idx?.building && (
              <div className="mt-1.5 h-1 rounded bg-line overflow-hidden">
                <div className="h-full bg-accent transition-all" style={{ width: `${indexPct}%` }} />
              </div>
            )}
            {(idxErr || idx?.error) && (
              <div className="mt-1.5 text-[11px] text-red-500 leading-snug">{idxErr ?? idx?.error}</div>
            )}
            <p className="text-[11px] text-muted mt-1 leading-relaxed">
              {status.config.embedModel
                ? 'Find verses by meaning, not just keywords. Your AI server reads this translation once to build the index.'
                : 'To find verses by meaning, choose a search model in AI server settings.'}
            </p>
          </div>
        </div>
      )}

      {status?.state === 'none' ? (
        <div className="flex-1 overflow-y-auto p-6">
          <SparkleIcon className="w-9 h-9 text-faint mb-3" />
          <h2 className="font-medium text-ink">Connect an AI server</h2>
          <p className="mt-1 mb-4 text-sm leading-relaxed text-muted">
            Ask study questions and get answers that cite the text you&rsquo;re reading. The assistant uses an AI
            server you choose: one on your own computer or network, such as Ollama, LM Studio or llama.cpp, or an
            online service with an OpenAI-compatible API.
          </p>
          <AiServerSettings status={status} onStatus={changeStatus} />
        </div>
      ) : (
        <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.length === 0 ? (
              <div className="mt-8 text-center text-muted text-sm px-4 leading-relaxed">
                <SparkleIcon className="w-8 h-8 mx-auto text-faint mb-3" />
                Ask about a passage, a word, or where a theme appears. Answers are grounded in the{' '}
                <span className="text-accent">{primary}</span> and cite the verses they use.
                {status?.config.chatModel && (
                  <span className="mt-3 block text-xs text-faint break-words">
                    {status.config.chatModel} · {new URL(status.config.baseUrl).host}
                  </span>
                )}
              </div>
            ) : (
              messages.map((m, i) => (
                <Bubble
                  key={i}
                  m={m}
                  openCitation={openCitation}
                  onRegenerate={
                    m.role === 'assistant' && i === messages.length - 1 && !busy
                      ? regenerate
                      : undefined
                  }
                />
              ))
            )}
            {busy && <div className="text-xs text-faint px-1">Thinking…</div>}
          </div>

          <div className="border-t border-line p-2.5">
            {pendingContext && (
              <div className="mb-2 flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent-soft/40 px-2 py-1 text-xs">
                <SparkleIcon className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="text-accent font-medium shrink-0">About</span>
                <span className="text-muted truncate">
                  {pendingContext.bookName} {pendingContext.chapter}:{pendingContext.verse}
                  {pendingContext.endVerse ? `–${pendingContext.endVerse}` : ''}
                </span>
                <button
                  onClick={clearPendingContext}
                  title="Remove context"
                  className="ml-auto text-muted hover:text-accent shrink-0"
                >
                  ✕
                </button>
              </div>
            )}
            <label className="flex items-center gap-1.5 text-xs text-muted mb-2 select-none">
              <input type="checkbox" checked={ground} onChange={(e) => setGround(e.target.checked)} />
              Ground answers in Scripture ({primary})
            </label>
            <div className="flex gap-2 items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void send()
                  }
                }}
                placeholder="Ask a question…"
                rows={2}
                className="flex-1 resize-none rounded-md border border-line bg-elevated p-2 text-sm text-ink outline-none focus:border-accent"
              />
              {busy ? (
                <button
                  onClick={stop}
                  title="Stop generating"
                  className="h-9 px-3 shrink-0 rounded-md border border-line text-xs font-medium text-muted hover:text-accent hover:border-accent flex items-center"
                >
                  Stop
                </button>
              ) : (
                <button
                  onClick={() => void send()}
                  disabled={!input.trim()}
                  className="h-9 w-9 shrink-0 rounded-md bg-accent text-white flex items-center justify-center disabled:opacity-40"
                >
                  <SendIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </StudyDrawer>
  )
}

function Bubble({
  m,
  openCitation,
  onRegenerate
}: {
  m: Msg
  openCitation: (c: ChatCitation) => void
  onRegenerate?: () => void
}): JSX.Element {
  if (m.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-accent-soft text-ink px-3 py-2 text-sm whitespace-pre-wrap">
          {m.content}
        </div>
      </div>
    )
  }
  return (
    <div className="flex justify-start">
      <div className="max-w-[92%]">
        <div className="rounded-2xl rounded-bl-sm bg-elevated text-ink px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed">
          {m.content ? <LinkedScripture text={m.content} citations={m.citations} /> : '…'}
        </div>
        {m.citations && m.citations.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {joinCitations(m.citations).slice(0, 8).map((c, i) => (
              <button
                key={i}
                onClick={() => openCitation(c)}
                title={c.text}
                className="text-[11px] px-1.5 py-0.5 rounded-md border border-line text-accent hover:bg-accent-soft"
              >
                {citationLabel(c)}
              </button>
            ))}
          </div>
        )}
        {m.content && (
          <div className="flex gap-3 mt-1 px-1 text-[11px] text-faint">
            <button
              onClick={() => void navigator.clipboard?.writeText(m.content)}
              className="hover:text-accent"
            >
              Copy
            </button>
            {onRegenerate && (
              <button onClick={onRegenerate} className="hover:text-accent">
                Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
