import { DERIVED, LEARN, ORIGINALS, STUDY_DATA, TRANSLATIONS, type Source } from '@shared/dataCredits'

const groups: { title: string; sources: Source[] }[] = [
  { title: 'Translations', sources: TRANSLATIONS },
  { title: 'Original languages & lexicons', sources: ORIGINALS },
  { title: 'Derived word mappings (inferred, not scholarship)', sources: DERIVED },
  { title: 'Study data (people · places · events)', sources: STUDY_DATA },
  { title: 'Learn (Greek & Hebrew)', sources: LEARN }
]

export default function Licenses(): JSX.Element {
  return (
    <div className="text-sm leading-relaxed">
      <p className="text-muted">
        Open Bible Study is open source. Its code is MIT-licensed. The texts and lexicons that come with it
        keep their own licenses, listed here. Send corrections to CC BY data to the project it comes from.
      </p>
      {groups.map(({ title, sources }) => (
        <Section key={title} title={title}>
          {sources.map((s) => <SourceRow key={s.what} s={s} />)}
        </Section>
      ))}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <div className="mt-5">
      <div className="text-[11px] uppercase tracking-wider text-faint mb-2">{title}</div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function SourceRow({ s }: { s: Source }): JSX.Element {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/60 pb-2">
      <div>
        <button
          onClick={() => window.open(s.url, '_blank')}
          className="text-ink hover:text-accent hover:underline font-medium text-left"
        >
          {s.what}
        </button>
        <span className="text-muted"> — {s.detail}</span>
      </div>
      <span className="max-w-[40%] shrink-0 text-right text-xs text-faint">{s.license}</span>
    </div>
  )
}
