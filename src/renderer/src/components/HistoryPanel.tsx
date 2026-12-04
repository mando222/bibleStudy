import { useEffect, useRef, useState } from 'react'
import type { Bookmark, HistoryEntry, VerseRef } from '@shared/types'
import { readingEdition, useAppStore } from '@/store/useAppStore'
import { mapChapter, mapPassage } from '@shared/passageMapping'
import { readPosition, readerViewKey } from '@/lib/readingPosition'
import { BOOK_BY_ID } from '@shared/books'
import { ClockIcon, BookmarkIcon } from './icons'

/** A TopBar popover: recent chapters + saved bookmarks, and a way to bookmark the current spot. */
export default function HistoryPanel(): JSX.Element {
  const book = useAppStore((s) => s.book)
  const chapter = useAppStore((s) => s.chapter)
  const activeVerse = useAppStore((s) => s.activeVerse)
  const edition = useAppStore((s) => s.referenceEdition || s.primary)
  const [spot, setSpot] = useState<VerseRef | null>(null)
  const canonical = spot ? mapPassage(spot, spot.translation, 'KJV')
    : activeVerse == null ? mapChapter({ book, chapter }, edition, 'KJV')
      : mapPassage({ book, chapter, verse: activeVerse }, edition, 'KJV')
  const goToVerse = useAppStore((s) => s.goToVerse)
  const [open, setOpen] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [name, setName] = useState('')
  const ref = useRef<HTMLDivElement | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const request = useRef(0)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  const bookName = (id: string): string => BOOK_BY_ID[id]?.name ?? id
  const titleFor = (b: string, c: number, v: number | null, id: string) =>
    `${bookName(b)} ${c}${v != null ? ':' + v : ''}${id === 'LXX' ? ' (LXX)' : ''}`

  const refresh = async (): Promise<void> => {
    const version = ++request.current
    setLoading(true)
    setLoadError('')
    const [recent, saved] = await Promise.allSettled([window.api.listHistory(30), window.api.listBookmarks()])
    if (version !== request.current) return
    if (recent.status === 'fulfilled') setHistory(recent.value)
    if (saved.status === 'fulfilled') setBookmarks(saved.value)
    const missing = []
    if (recent.status === 'rejected') missing.push('history')
    if (saved.status === 'rejected') missing.push('bookmarks')
    if (missing.length) setLoadError('Could not load ' + missing.join(' and ') + '.')
    setLoading(false)
  }

  useEffect(() => {
    if (open) {
      setActionError('')
      void refresh()
      const state = useAppStore.getState()
      const saved = readPosition()
      const column = saved && [...document.querySelectorAll<HTMLElement>('[data-reader-scroll], [data-interlinear-reader]')]
        .find(el => (el.dataset.readerScroll || el.dataset.readerEdition) === saved.translation &&
          el.dataset.readerBook === saved.book && Number(el.dataset.readerChapter) === saved.chapter)
      const current = saved && (!saved.viewKey || saved.viewKey === readerViewKey(state)) && column && Boolean(saved.interlinear) === state.interlinear && (
        state.interlinear ? saved.translation === readingEdition(state) : state.parallels.includes(saved.translation)
      ) ? saved : null
      setSpot(current)
      const ref = current ?? { book, chapter, verse: activeVerse, translation: edition }
      setName(titleFor(ref.book, ref.chapter, ref.verse, ref.translation))
    }
    return () => { request.current++ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Close on outside click.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const changeBookmark = async (action: () => Promise<unknown>, error: string): Promise<void> => {
    if (busy) return
    setBusy(true)
    setActionError('')
    try {
      await action()
      await refresh()
    } catch {
      setActionError(error)
    } finally {
      setBusy(false)
    }
  }
  const addBookmark = (): void => {
    if (!canonical) return
    const nm = name.trim() || titleFor(spot?.book ?? book, spot?.chapter ?? chapter, spot?.verse ?? activeVerse, spot?.translation ?? edition)
    void changeBookmark(() => window.api.addBookmark({ name: nm, ...canonical, verse: 'verse' in canonical ? Number(canonical.verse) : 1 }), 'Could not save the bookmark.')
  }
  const go = (b: string, c: number, v: number | null): void => {
    goToVerse(b, c, v ?? 1)
    setOpen(false)
  }

  return (
    <div className="relative" ref={ref}
      onBlur={event => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          trigger.current?.focus()
        }
      }}>
      <button
        ref={trigger} aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="p-2 rounded-md hover:bg-elevated text-muted"
        title="History & bookmarks"
      >
        <ClockIcon className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-72 max-h-[70vh] overflow-y-auto rounded-lg border border-line bg-panel shadow-2xl z-50 p-2 text-sm">
          <form className="flex gap-1.5 mb-2" onSubmit={event => { event.preventDefault(); addBookmark() }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Bookmark name" placeholder="Bookmark name"
              className="flex-1 min-w-0 bg-elevated border border-line rounded-md px-2 py-1 text-xs text-ink outline-none focus:border-accent"
            />
            <button
              disabled={!canonical || busy}
              title={canonical ? undefined : 'No verified equivalent for this bookmark'}
              type="submit"
              className="px-2 py-1 rounded-md bg-accent text-white text-xs hover:opacity-90 whitespace-nowrap"
            >
              Bookmark
            </button>
          </form>
          {actionError && <p role="alert" className="text-xs px-1 mb-2">{actionError}</p>}
          {loadError && <p role="alert" className="text-xs px-1 mb-2">{loadError}{' '}
            <button onClick={() => void refresh()} className="text-accent underline">Retry</button>
          </p>}
          {!canonical && <p className="text-xs text-muted px-1 mb-2">A shared bookmark needs a verified passage reference in this edition.</p>}

          {bookmarks.length > 0 && (
            <>
              <div className="text-[11px] uppercase tracking-wider text-faint px-1 mb-1">Bookmarks</div>
              <ul className="mb-2">
                {bookmarks.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 group">
                    <button
                      onClick={() => go(b.book, b.chapter, b.verse)}
                      className="flex-1 min-w-0 text-left px-1.5 py-1 rounded hover:bg-elevated flex items-center gap-1.5"
                    >
                      <BookmarkIcon className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span className="truncate text-ink">{b.name}</span>
                      <span className="text-[11px] text-faint whitespace-nowrap">
                        {bookName(b.book)} {b.chapter}
                      </span>
                    </button>
                    <button
                      disabled={busy}
                      aria-label={'Remove bookmark ' + b.name}
                      onClick={() => void changeBookmark(() => window.api.deleteBookmark(b.id), 'Could not remove the bookmark.')}
                      className="text-[11px] text-faint hover:text-red-500 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 px-1"
                      title="Remove bookmark"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="text-[11px] uppercase tracking-wider text-faint px-1 mb-1">Recent</div>
          {history.length ? (
            <ul>
              {history.map((h) => (
                <li key={h.id}>
                  <button
                    onClick={() => go(h.book, h.chapter, h.verse)}
                    className="w-full text-left px-1.5 py-1 rounded hover:bg-elevated text-ink"
                  >
                    {bookName(h.book)} {h.chapter}
                  </button>
                </li>
              ))}
            </ul>
          ) : loading ? <p role="status" className="text-xs text-faint px-1 py-1">Loading…</p> : !loadError &&
            <p className="text-xs text-faint px-1 py-1">Chapters you read will appear here.</p>}
        </div>
      )}
    </div>
  )
}
