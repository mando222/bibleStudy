import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { activeChapter, readPosition } from '@/lib/readingPosition'
import { useAppStore } from '@/store/useAppStore'

type State = ReturnType<typeof useAppStore.getState>
/** A verse and how far below the top of its column it sits. Negative when its first lines have scrolled off. */
export interface ReadingPlace { verse: number; offset: number; height: number }

// Choices that rewrap the text without moving to a different passage.
const layout = (s: State) => [s.parallels, s.textScale, s.strongsVisible, s.restoreSourceWords, s.sourceWordTerms,
  s.sourceFormIds, s.displayDefaults, s.displayOverrides, s.interlinearStack, s.interlinearParses]
const passage = (s: State) => [s.book, s.chapter, s.referenceEdition || s.primary, s.activeVerse, s.readerVisit,
  s.interlinear, s.interlinearEdition]
const differs = (a: unknown[], b: unknown[]) => a.some((value, i) => value !== b[i])
export const passageChanged = (s: State, previous: State) => differs(passage(s), passage(previous))

/** The selected verse while it is still in view, otherwise the first verse showing. */
export function measurePlace(el: HTMLElement): ReadingPlace | null {
  if (el.closest('[hidden]')) {
    const saved = readPosition()
    return saved && saved.book === el.dataset.readerBook && saved.chapter === Number(el.dataset.readerChapter) &&
      saved.translation === (el.dataset.readerScroll ?? el.dataset.readerEdition)
      ? { verse: saved.verse, offset: 0, height: 0 } : null
  }
  const view = el.getBoundingClientRect()
  const rows = [...activeChapter(el).querySelectorAll<HTMLElement>('[data-verse]')]
  const showing = (row: HTMLElement) => {
    const rect = row.getBoundingClientRect()
    return rect.bottom > view.top + 1 && rect.top < view.bottom
  }
  const row = rows.find(item => item.dataset.verse === el.dataset.readerAnchor && showing(item)) ?? rows.find(showing)
  if (!row) return null
  const rect = row.getBoundingClientRect()
  return { verse: Number(row.dataset.verse), offset: rect.top - view.top, height: rect.height }
}

function restorePlace(el: HTMLElement, { verse, offset, height }: ReadingPlace) {
  const row = activeChapter(el).querySelector<HTMLElement>(`[data-verse="${verse}"]`)
  if (!row) return
  const rect = row.getBoundingClientRect()
  // A verse part-way off the top keeps the same fraction hidden, however many lines it now takes.
  const above = offset < 0 && height ? offset * rect.height / height : offset
  el.scrollTop += rect.top - el.getBoundingClientRect().top - above
}

/** Keep the same verse in view when a column narrows, the text grows or word details appear.
 * `joining` places a newly opened column beside the verse already being read. */
export function useReadingPlace(container: RefObject<HTMLDivElement>, ready: boolean, settle: () => void,
  joining: ReadingPlace | null = null) {
  const held = useRef(joining)
  const shape = useAppStore(useShallow(layout))
  const activity = useAppStore(s => s.activity)

  // The store notifies listeners before React redraws, while the old layout can still be measured.
  useLayoutEffect(() => useAppStore.subscribe((s, previous) => {
    if (passageChanged(s, previous)) held.current = null
    else if (!held.current && container.current && differs(layout(s), layout(previous)))
      held.current = measurePlace(container.current)
  }), [container])

  useLayoutEffect(() => {
    const el = container.current
    if (!held.current || !ready || !el || el.closest('[hidden]')) return
    restorePlace(el, held.current)
    held.current = null
    settle()
  }, [container, shape, ready, activity, settle])
}
