import { BOOK_BY_ID } from '@shared/books'
import { useReadingSequence } from '@/hooks/useChapterStream'
import { useAppStore } from '@/store/useAppStore'

/** Go to the start of the previous or next chapter, following the chosen book order. */
export default function ChapterSteps({ edition, book, chapter, interlinear = false, chapterNumbers = true, className = '' }: {
  edition: string
  book: string
  chapter: number
  interlinear?: boolean
  chapterNumbers?: boolean
  className?: string
}) {
  const goTo = useAppStore(s => s.goTo)
  const sequence = useReadingSequence(edition, interlinear)
  const index = sequence.findIndex(ref => ref.book === book && ref.chapter === chapter)
  if (index < 0) return null
  return <div role="group" aria-label="Chapters" className={'flex items-center gap-1 text-xs ' + className}>
    {([-1, 1] as const).map(direction => {
      const next = sequence[index + direction]
      const action = direction < 0 ? 'Previous chapter' : 'Next chapter'
      const name = next && (BOOK_BY_ID[next.book]?.name ?? next.book) + ' ' + next.chapter
      const label = name && chapterNumbers ? name : action
      return <button key={direction} type="button" disabled={!next}
        aria-label={name && chapterNumbers ? action + ' · ' + name : action} title={action}
        onClick={() => next && goTo(next.book, next.chapter, edition)}
        className="whitespace-nowrap rounded px-1.5 py-1 text-muted hover:bg-elevated hover:text-accent focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-35">
        {direction < 0 ? <><span aria-hidden="true">‹</span> {label}</> : <>{label} <span aria-hidden="true">›</span></>}
      </button>
    })}
  </div>
}
