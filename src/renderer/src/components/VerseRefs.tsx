import { useState } from 'react'
import { readingEdition, useAppStore } from '@/store/useAppStore'
import { BOOKS, BOOK_BY_ID } from '@shared/books'
import type { CrossRef } from '@shared/types'
import { mapPassage } from '@shared/passageMapping'

// Canonical position of each book id, used to order grouped verse lists.
const BOOK_RANK: Record<string, number> = Object.fromEntries(BOOKS.map((b, i) => [b.id, i]))

type Reference = string | CrossRef
const startKey = (ref: Reference) => typeof ref === 'string' ? ref : ref.ref
const chipClass = 'text-[11px] px-1.5 py-0.5 rounded border border-line text-accent hover:bg-accent-soft'

/** A single clickable verse-reference chip that jumps the reader to that verse. */
function VerseChip({ refKey, displayEdition, followReader }: { refKey: Reference; displayEdition?: string; followReader?: boolean }): JSX.Element {
  const goToVerse = useAppStore((s) => s.goToVerse)
  const [book, ch, v] = startKey(refKey).split('.')
  const end = typeof refKey === 'string' ? null : refKey.end
  const edition = useAppStore(s => displayEdition ?? (followReader ? readingEdition(s, book) : undefined))
  const canonical = { book, chapter: Number(ch), verse: Number(v) }
  // Cross-references cite KJV coordinates. Keep the range in that system so the
  // reader can resolve each verse independently in editions with moved passages.
  const native = typeof refKey === 'string' && edition && !edition.startsWith('imp_') ? mapPassage(canonical, 'KJV', edition) : null
  const ref = native ?? canonical
  const name = BOOK_BY_ID[ref.book]?.name ?? ref.book
  if (end && (end.book !== book || !end.available)) {
    const last = (BOOK_BY_ID[end.book]?.name ?? end.book) + ' ' + end.chapter + ':' + end.verse
    return <span className="inline-flex flex-wrap items-center gap-1" role="group" aria-label="Cited passage endpoints">
      <button className={chipClass} onClick={() => goToVerse(book, canonical.chapter, canonical.verse, 'KJV')}>{name} {ch}:{v}</button>
      <span>to</span>
      {end.available
        ? <button className={chipClass} onClick={() => goToVerse(end.book, end.chapter, end.verse, 'KJV')}>{last}</button>
        : <span className="text-xs text-muted">{last} (unavailable in KJV)</span>}
    </span>
  }
  return (
    <button
      onClick={() => goToVerse(ref.book, ref.chapter, ref.verse, native ? edition : 'KJV', end ?? undefined)}
      className={chipClass}
    >
      {name} {ref.chapter}:{ref.verse}{end && '–' + (end.chapter === ref.chapter ? end.verse : end.chapter + ':' + end.verse)}{edition && !native ? ' (KJV)' : ''}
    </button>
  )
}

/**
 * Render "Book.ch.v" reference keys as clickable chips.
 * With `groupByBook`, refs are grouped under a per-book heading (ordered canonically) so long
 * lists — e.g. every verse mentioning a person — read at a glance instead of as one flat wall.
 */
export default function VerseRefs({
  refs,
  limit,
  groupByBook,
  displayEdition,
  followReader
}: {
  refs: Reference[]
  limit?: number
  groupByBook?: boolean
  displayEdition?: string
  followReader?: boolean
}): JSX.Element {
  const [page, setPage] = useState<{ refs: Reference[]; count: number } | null>(null)
  const count = page?.refs === refs ? page.count : limit ?? refs.length
  const show = limit ? refs.slice(0, count) : refs
  const more = limit && count < refs.length ? (
    <button className="text-[11px] text-accent underline" onClick={() => setPage({ refs, count: count + limit })}>
      Show more ({refs.length - count} remaining)
    </button>
  ) : null

  if (groupByBook) {
    const groups = new Map<string, Reference[]>()
    for (const r of show) {
      const book = startKey(r).split('.')[0]
      const arr = groups.get(book)
      if (arr) arr.push(r)
      else groups.set(book, [r])
    }
    const ordered = [...groups.entries()].sort(
      (a, b) => (BOOK_RANK[a[0]] ?? 999) - (BOOK_RANK[b[0]] ?? 999)
    )
    const byRef = (a: Reference, b: Reference): number => {
      const [, ac, av] = startKey(a).split('.')
      const [, bc, bv] = startKey(b).split('.')
      return Number(ac) - Number(bc) || Number(av) - Number(bv)
    }
    return (
      <div className="flex flex-col gap-2">
        {ordered.map(([book, items]) => (
          <div key={book}>
            <div className="text-[11px] uppercase tracking-wider text-faint mb-1">
              {BOOK_BY_ID[book]?.name ?? book} · {items.length}
            </div>
            <div className="flex flex-wrap gap-1">
              {items.sort(byRef).map((r, i) => (
                <VerseChip key={i} refKey={r} displayEdition={displayEdition} followReader={followReader} />
              ))}
            </div>
          </div>
        ))}
        {more}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-1">
      {show.map((r, i) => (
        <VerseChip key={i} refKey={r} displayEdition={displayEdition} followReader={followReader} />
      ))}
      {more}
    </div>
  )
}
