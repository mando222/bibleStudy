import { useId, useState } from 'react'
import { readingFeatures, speakerNotesHelp, type ReadingFeature } from '@shared/readingDisplay'
import { useAppStore } from '@/store/useAppStore'
import PreferenceToggle from './PreferenceToggle'

const everything = Object.keys(readingFeatures) as ReadingFeature[]
/** The interlinear has no page layout of its own, only numbering. */
export const numbering: ReadingFeature[] = ['chapterNumbers', 'verseNumbers']

export interface DisplayEdition { id: string; label: string; numberingOnly?: boolean }

/** Every reading display switch, for all translations or for one of them. */
export default function DisplayChoices({ editions, features = everything }: {
  editions: DisplayEdition[]
  features?: ReadingFeature[]
}): JSX.Element {
  const defaults = useAppStore(s => s.displayDefaults)
  const overrides = useAppStore(s => s.displayOverrides)
  const setDefault = useAppStore(s => s.setDisplayDefault)
  const setOverride = useAppStore(s => s.setDisplayOverride)
  const [which, setWhich] = useState('')
  const chosen = editions.find(e => e.id === which)
  const helpId = useId()
  return <>
    <label className="flex items-center justify-between gap-2 mb-2">Apply to
      <select className="max-w-60 bg-elevated rounded border border-line px-1 py-1" value={chosen?.id ?? ''} onChange={e => setWhich(e.target.value)}>
        <option value="">All translations</option>
        {editions.map(e => <option key={e.id} value={e.id}>{e.label}</option>)}
      </select>
    </label>
    {(chosen?.numberingOnly ? numbering : features).map(f => {
      const label = readingFeatures[f]
      const help = f === 'speakers' ? helpId : undefined
      const own = chosen && overrides[chosen.id]?.[f]
      return <div key={f}>
        <label className="flex items-center justify-between gap-2 py-1"><span>{label}</span>
          {chosen ? <select aria-label={label} aria-describedby={help} className="bg-elevated border border-line rounded px-1"
            value={own == null ? 'default' : own ? 'on' : 'off'}
            onChange={e => setOverride(chosen.id, f, e.target.value === 'default' ? null : e.target.value === 'on')}>
            <option value="default">Use default ({defaults[f] ? 'on' : 'off'})</option><option value="on">On</option><option value="off">Off</option>
          </select> : <PreferenceToggle aria-label={label} aria-describedby={help} className="accent-accent shrink-0" checked={defaults[f]} onChange={e => setDefault(f, e.target.checked)} />}
        </label>
        {help && <p id={help} className="text-muted mb-2 leading-relaxed">{speakerNotesHelp}</p>}
      </div>
    })}
  </>
}
