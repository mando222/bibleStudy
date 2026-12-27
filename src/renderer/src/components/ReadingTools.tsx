import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { editionDisplay, readingFeatures, speakerNotesHelp, type ReadingFeature } from '@shared/readingDisplay'
import { getStudyStructures, type StudyRange } from '@shared/passageStudy'
import { useAppStore } from '@/store/useAppStore'
import ChapterSteps from './ChapterSteps'
import DisplayChoices, { numbering } from './DisplayChoices'
import PreferenceToggle from './PreferenceToggle'
import TextSize from './TextSize'

const action = 'rounded px-1.5 py-1 text-xs text-muted hover:text-accent hover:bg-elevated focus-visible:outline-accent'

/** What a reader switches for a particular passage. The rest is in Settings. */
const passageFeatures: ReadingFeature[] = ['literary', 'speakers', 'structured', 'headings']

function DisplayMenu({ children }: { children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const holder = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!holder.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  return <div ref={holder} className="relative">
    <button ref={trigger} className={action} aria-expanded={open} onClick={() => setOpen(!open)}>Reading display ▾</button>
    {open && <div className="absolute top-full left-0 z-40 w-64 rounded-md border border-line bg-panel shadow-xl p-3 text-xs text-ink" role="group" aria-label="Reading display preferences">
      {children(() => setOpen(false))}
    </div>}
  </div>
}

function ReadingDisplay({ editionIds }: { editionIds: string[] }) {
  const defaults = useAppStore(s => s.displayDefaults)
  const overrides = useAppStore(s => s.displayOverrides)
  const setDefault = useAppStore(s => s.setDisplayDefault)
  const openSettings = useAppStore(s => s.setSettingsOpen)
  const helpId = useId()
  return <DisplayMenu>{close => <>
    <TextSize className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-line" />
    {passageFeatures.map(f => {
      const separate = editionIds.filter(id => overrides[id]?.[f] != null)
      return <div key={f}>
        <label className="flex items-center justify-between gap-2 py-1"><span>{readingFeatures[f]}</span>
          <PreferenceToggle aria-label={readingFeatures[f]} aria-describedby={f === 'speakers' ? helpId : undefined}
            className="accent-accent shrink-0" checked={defaults[f]} onChange={e => setDefault(f, e.target.checked)} />
        </label>
        {f === 'speakers' && <p id={helpId} className="text-muted mb-2 leading-relaxed">{speakerNotesHelp}</p>}
        {separate.map(id => <p key={id} className="text-muted mb-1">{id} is kept {overrides[id][f] ? 'on' : 'off'} in Settings.</p>)}
      </div>
    })}
    <button type="button" className="mt-2 w-full border-t border-line pt-2 text-left text-accent hover:underline"
      onClick={() => { close(); openSettings(true) }}>More display settings…</button>
  </>}</DisplayMenu>
}

/** The phone keeps its numbering switches here. On desktop they are in Settings. */
export function InterlinearDisplay({ edition }: { edition: string }) {
  if (import.meta.env.VITE_STUDY_MOBILE !== 'true') return <TextSize className="flex items-center gap-2 text-xs text-muted" />
  return <DisplayMenu>{() => <DisplayChoices editions={[{ id: edition, label: edition }]} features={numbering} />}</DisplayMenu>
}

export function ReadingTools({ range }: { range: StudyRange }) {
  const parallels = useAppStore(s => s.parallels)
  const inspect = useAppStore(s => s.inspectStudy)
  const chapterNumbers = useAppStore(s => editionDisplay(s.displayDefaults, s.displayOverrides, range.edition).chapterNumbers)
  return <div className="flex flex-wrap items-center gap-x-1 px-2 border-b border-line bg-panel">
    <ReadingDisplay editionIds={parallels} />
    <button className={action} onClick={() => inspect({ mode: 'context', range })}>Context</button>
    {parallels.length >= 2 && <button className={action} onClick={() => inspect({ mode: 'compare', range })}>Compare layout</button>}
    <ChapterSteps className="ml-auto" edition={range.edition} book={range.book} chapter={range.chapter} chapterNumbers={chapterNumbers} />
  </div>
}

export function StructuredPassages({ edition, book, chapter, verses }: { edition: string; book: string; chapter: number; verses: number[] }) {
  const go = useAppStore(s => s.goToVerse)
  const outlines = getStudyStructures(edition, book, chapter)
  const available = new Set(verses)
  return <>{outlines.map(outline => {
    const rows = outline.rows.filter(row => available.has(row.firstVerse) && available.has(row.lastVerse))
    if (!rows.length) return null
    return <details key={outline.title} data-passage-outline="" className="my-2 rounded border border-line px-2 py-1 text-xs text-muted">
      <summary className="cursor-pointer text-ink">{outline.title}</summary>
      <p className="my-1">{outline.source}</p>
      <ul>{rows.map(row => <li key={row.firstVerse + row.label} className="py-0.5"><button className="text-accent hover:underline text-left" onClick={() => go(book, chapter, row.firstVerse, edition)}>{row.label} · {chapter}:{row.firstVerse}{row.lastVerse !== row.firstVerse && `–${row.lastVerse}`}</button></li>)}</ul>
    </details>
  })}</>
}
