import { useEffect, useId, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from 'react'
import { BOOK_BY_ID } from '@shared/books'
import { chooseColumn, readingFeatures, speakerNotesHelp, type ReadingFeature } from '@shared/readingDisplay'
import { mapPassage } from '@shared/passageMapping'
import { IMPORT_NOTICE, studyDataCredits } from '@shared/dataCredits'
import { readingEdition, useAppStore } from '@/store/useAppStore'
import { studyStorageKey } from '@/lib/studyPreferences'
import ThemeSelect from '@/components/ThemeSelect'
import { HIGHLIGHT_COLORS, highlightVar } from '@/lib/highlights'
import type { ReaderVerseAction } from '@/components/ReaderActions'
import type { Bookmark, HistoryEntry, Note } from '@shared/types'
import { phoneTextSizes, verseDraftKey } from './phonePreferences'
import { hasRecoveryBackup, exportRecoveryBackup } from './personalApi'
import { Study } from './study'
import { ChevronRight } from '@/components/icons'
import DeleteVerseNote from '@/components/DeleteVerseNote'
import NoteDraftReview from '@/components/NoteDraftReview'
import PreferenceToggle from '@/components/PreferenceToggle'
import { draftNeedsReview, readNoteDraft, type NoteDraft } from '@/lib/noteDraft'

export type Icon = ComponentType<SVGProps<SVGSVGElement>>
export const bookName = (book: string) => BOOK_BY_ID[book]?.name ?? book
export function Tool({
  label,
  detail,
  icon: Icon,
  onClick
}: {
  label: string
  detail?: string
  icon: Icon
  onClick: () => void
}) {
  return (
    <button className="tool-row" onClick={onClick}>
      <span className="tool-mark">
        <Icon aria-hidden="true" />
      </span>
      <span className="tool-text">
        <strong>{label}</strong>
        {detail && <small>{detail}</small>}
      </span>
      <ChevronRight className="end-chevron" aria-hidden="true" />
    </button>
  )
}
export function PhoneSheet({
  title,
  close,
  back,
  children,
  header = true,
  roomy = false
}: {
  title: string
  close: () => void
  back?: () => void
  children: ReactNode
  header?: boolean
  roomy?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      className={'phone-sheet' + (roomy ? ' roomy' : '')}
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (back) back()
        else close()
      }}
      onClick={(e) => {
        if (e.target !== dialog.current) return
        const rect = dialog.current.getBoundingClientRect()
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close()
      }}
    >
      {header && <div className="sheet-bar">
        {back && <button className="phone-icon" aria-label="Back" onClick={back}><ChevronRight className="rotate-180" /></button>}
        <h2>{title}</h2>
        <button className="phone-icon" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>}
      <div className="sheet-content">{children}</div>
    </dialog>
  )
}
function setReadingColumns(ids: string[]) {
  const state = useAppStore.getState()
  state.setParallels(ids)
  if (state.interlinear) state.toggleInterlinear()
}

export function EditionPicker({ onChoose, onManageImports }: {
  onChoose: () => void
  onManageImports: () => void
}) {
  const editions = useAppStore((s) => s.translations),
    columns = useAppStore((s) => s.parallels)
  return (
    <div className="phone-form">
      <div className="translation-chips" role="group" aria-label="Installed translations">
        {editions.map((edition) => (
          <button type="button" key={edition.id} className="translation-chip"
            aria-label={`${edition.name} (${edition.abbrev})`}
            aria-pressed={columns[0] === edition.id}
            onClick={() => {
              setReadingColumns(chooseColumn(useAppStore.getState().parallels, 0, edition.id))
              onChoose()
            }}>
            <strong className="translation-chip-abbrev">
              {edition.abbrev}{columns[0] === edition.id && <span aria-hidden="true"> ✓</span>}
            </strong>
            <small className="translation-chip-name">{edition.name}</small>
          </button>
        ))}
      </div>
      <button type="button" className="link-row translation-manage" onClick={onManageImports}>
        Manage imported translations <ChevronRight />
      </button>
    </div>
  )
}

export function ParallelPicker({ onManageImports, onDisplay }: {
  onManageImports?: () => void
  onDisplay?: () => void
}) {
  const editions = useAppStore((s) => s.translations),
    columns = useAppStore((s) => s.parallels)
  const [adding, setAdding] = useState(false)
  const picker = useRef<HTMLDivElement>(null),
    addButton = useRef<HTMLButtonElement>(null),
    addedEdition = useRef<string>()
  const available = editions.filter((t) => !columns.includes(t.id))
  useEffect(() => {
    if (!addedEdition.current) return
    const index = columns.indexOf(addedEdition.current)
    addedEdition.current = undefined
    if (index >= 0) picker.current?.querySelectorAll<HTMLSelectElement>('select')[index]?.focus()
  }, [columns])
  function addEdition(id: string) {
    const current = useAppStore.getState()
    if (current.parallels.length >= 4 || current.parallels.includes(id) || !current.translations.some(t => t.id === id)) return
    addedEdition.current = id
    setReadingColumns([...current.parallels, id])
    setAdding(false)
  }
  return (
    <div ref={picker} className="phone-form">
      {columns.map((id, i) => (
        <div className="edition-row" key={i}>
          <label>
            {i === 0 ? 'Reading translation' : 'Comparison ' + i}
            <select
              aria-label={i === 0 ? 'Reading translation' : 'Comparison ' + i}
              value={id}
              onChange={(e) => setReadingColumns(chooseColumn(useAppStore.getState().parallels, i, e.target.value))}
            >
              {editions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.abbrev})
                </option>
              ))}
            </select>
          </label>
          {columns.length > 1 && (
            <button
              type="button"
              className="phone-button parallel-remove"
              aria-label={'Remove ' + (editions.find(t => t.id === id)?.abbrev ?? id)}
              onClick={() => setReadingColumns(useAppStore.getState().parallels.filter(column => column !== id))}
            >
              Remove
            </button>
          )}
        </div>
      ))}
      {columns.length < 4 && available.length > 0 && <>
        <button ref={addButton} type="button" className="phone-button" aria-expanded={adding}
          onClick={() => setAdding(!adding)}>
          Add parallel translation
        </button>
        {adding && <div className="phone-form parallel-choices">
          <p className="section-label">Choose a translation to compare</p>
          <div className="translation-chips" role="group" aria-label="Available parallel translations">
            {available.map(edition => <button type="button" key={edition.id} className="translation-chip"
              aria-label={`Add ${edition.name} (${edition.abbrev})`} onClick={() => addEdition(edition.id)}>
              <strong className="translation-chip-abbrev">{edition.abbrev}</strong>
              <small className="translation-chip-name">{edition.name}</small>
            </button>)}
          </div>
          <button type="button" className="phone-button" onClick={() => {
            setAdding(false)
            addButton.current?.focus()
          }}>Cancel</button>
        </div>}
      </>}
      {columns.length >= 4 && <p className="status">Four translations are open. Remove one to add another.</p>}
      {onDisplay && <>
        <button type="button" className="link-row translation-manage" onClick={onDisplay}>
          Reading display <ChevronRight />
        </button>
        <p className="status">Choose literary layout, headings, and numbering for all translations or an individual edition.</p>
      </>}
      {onManageImports && <button type="button" className="link-row translation-manage" onClick={onManageImports}>
        Manage imported translations <ChevronRight />
      </button>}
    </div>
  )
}

export function ImportedTranslationManager() {
  const editions = useAppStore((s) => s.translations)
  const [feedback, setFeedback] = useState(''),
    [busy, setBusy] = useState(false)
  const imported = editions.filter((edition) => edition.language === 'imported')
  async function manage(remove?: string) {
    setBusy(true)
    setFeedback('')
    try {
      if (remove) await window.api.deleteImportedTranslation(remove)
      else {
        const result = await window.api.importTranslation()
        if (!result) return
        setFeedback(result.name + ' imported.')
      }
      useAppStore.getState().setTranslations(await window.api.listTranslations())
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Could not update translations.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="phone-form">
      <button type="button" className="phone-button" disabled={busy} onClick={() => void manage()}>
        Import a Bible module…
      </button>
      <p>{IMPORT_NOTICE}</p>
      {imported.length === 0 && <p>No imported translations installed.</p>}
      {imported.map((edition) => (
        <div key={edition.id} className="setting-row">
          {edition.name}
          <button type="button" aria-label={'Remove ' + edition.name}
            onClick={() => {
              if (window.confirm('Remove ' + edition.name + ' from this device? Your highlights in it are kept, and return if you import it again.')) void manage(edition.id)
            }} disabled={busy}>
            Remove
          </button>
        </div>
      ))}
      {feedback && <p role="status">{feedback}</p>}
    </div>
  )
}
export function DisplaySettings({
  size,
  changeSize,
  chooseTerms,
  preferred
}: {
  size: number
  changeSize: (n: number) => void
  chooseTerms: () => void
  preferred: () => void
}) {
  const state = useAppStore(),
    [which, setWhich] = useState('')
  const helpId = useId()
  return (
    <div className="phone-form">
      <label className="setting-row">
        <span>Scripture text size</span>
        <select value={size} onChange={(e) => changeSize(+e.target.value)}>
          {phoneTextSizes.map((n) => (
            <option key={n} value={n}>
              {n} px
            </option>
          ))}
        </select>
      </label>
      <ThemeSelect className="setting-row" />
      <h3 className="section-label">Word tools · all translations</h3>
      <label className="setting-row">
        <span>Show Strong’s numbers</span>
        <PreferenceToggle checked={state.strongsVisible} onChange={state.toggleStrongs} aria-describedby={helpId + '-strongs'} />
      </label>
      <p id={helpId + '-strongs'} className="setting-help">One switch for all translations, wherever word mappings are available.</p>
      <label className="setting-row">
        <span>Restore verified words</span>
        <PreferenceToggle checked={state.restoreSourceWords} onChange={state.toggleSourceWords} />
      </label>
      <button className="link-row" onClick={chooseTerms}>
        Choose words to restore <ChevronRight />
      </button>
      <button className="link-row" onClick={preferred}>
        Preferred text order <ChevronRight />
      </button>
      <h3 className="section-label">Layout & study guides</h3>
      <label className="setting-row">
        Layout settings for
        <select value={which} onChange={(e) => setWhich(e.target.value)}>
          <option value="">All translations</option>
          {state.translations.map((t) => (
            <option key={t.id} value={t.id}>
              {t.abbrev}
            </option>
          ))}
        </select>
      </label>
      {(Object.keys(readingFeatures) as ReadingFeature[]).map((f) => (
        <div key={f} className="reading-feature">
        <label className="setting-row">
          <span className="setting-label">{readingFeatures[f]}</span>
          {which ? (
            <select
              aria-label={readingFeatures[f]}
              aria-describedby={f === 'speakers' ? helpId + '-speakers' : undefined}
              value={
                state.displayOverrides[which]?.[f] == null
                  ? 'inherit'
                  : String(state.displayOverrides[which][f])
              }
              onChange={(e) =>
                state.setDisplayOverride(
                  which,
                  f,
                  e.target.value === 'inherit' ? null : e.target.value === 'true'
                )
              }
            >
              <option value="inherit">Default ({state.displayDefaults[f] ? 'on' : 'off'})</option>
              <option value="true">On</option>
              <option value="false">Off</option>
            </select>
          ) : (
            <PreferenceToggle
              checked={state.displayDefaults[f]}
              onChange={(e) => state.setDisplayDefault(f, e.target.checked)}
              aria-label={readingFeatures[f]}
              aria-describedby={f === 'speakers' ? helpId + '-speakers' : undefined}
            />
          )}
        </label>
        {f === 'speakers' && <p id={helpId + '-speakers'} className="setting-help">{speakerNotesHelp}</p>}
        </div>
      ))}
    </div>
  )
}
export function SavedPlaces({ close }: { close: () => void }) {
  const s = useAppStore.getState()
  const edition = s.referenceEdition || s.primary
  const ref =
    edition.startsWith('imp_') || readingEdition(s).startsWith('imp_')
      ? null
      : mapPassage({ book: s.book, chapter: s.chapter, verse: s.activeVerse ?? 1 }, edition, 'KJV')
  const [marks, setMarks] = useState<Bookmark[]>([]),
    [history, setHistory] = useState<HistoryEntry[]>([])
  const [name, setName] = useState(
    bookName(s.book) + ' ' + s.chapter + (s.activeVerse ? ':' + s.activeVerse : '')
  )
  const [message, setMessage] = useState('')
  const refresh = () =>
    Promise.all([window.api.listBookmarks(), window.api.listHistory(60)])
      .then(([m, h]) => {
        setMarks(m)
        setHistory(h)
      })
      .catch((e) => setMessage(String(e)))
  useEffect(() => {
    void refresh()
  }, [])
  const open = (b: string, c: number, v: number | null) => {
    s.goToVerse(b, c, v ?? 1, 'KJV')
    close()
  }
  return (
    <div className="phone-form">
      <label>
        Bookmark this passage
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button
        className="phone-button"
        disabled={!ref || !name.trim()}
        onClick={async () => {
          try {
            await window.api.addBookmark({ ...ref!, name: name.trim() })
            await refresh()
          } catch (e) {
            setMessage(String(e))
          }
        }}
      >
        Add bookmark
      </button>
      {!ref && <p className="status">Bookmarking requires a verified location in the reference edition.</p>}
      {message && <p role="alert">{message}</p>}
      <h3 className="section-label">Bookmarks</h3>
      {marks.length ? (
        marks.map((m) => (
          <div key={m.id} className="saved-row">
            <button onClick={() => open(m.book, m.chapter, m.verse)}>
              {m.name}
              <small>
                {bookName(m.book)} {m.chapter}:{m.verse}
              </small>
            </button>
            <button
              aria-label={'Remove ' + m.name}
              onClick={() =>
                window.api
                  .deleteBookmark(m.id)
                  .then(refresh)
                  .catch((e) => setMessage(String(e)))
              }
            >
              ×
            </button>
          </div>
        ))
      ) : (
        <p className="status">Your bookmarks will appear here.</p>
      )}
      <h3 className="section-label">Recent passages</h3>
      {history.map((h) => (
        <button className="link-row" key={h.id} onClick={() => open(h.book, h.chapter, h.verse)}>
          {bookName(h.book)} {h.chapter}
          <ChevronRight />
        </button>
      ))}
    </div>
  )
}
export function BackupTools() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('')
  const [recovery, setRecovery] = useState(false)
  useEffect(() => {
    let live = true
    void hasRecoveryBackup()
      .then((value) => {
        if (live) setRecovery(value)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  async function run(mode: 'save' | 'restore' | 'markdown' | 'recovery') {
    setBusy(true)
    setMessage('')
    try {
      const state = localStorage.getItem(studyStorageKey())
      const result =
        mode === 'recovery'
          ? await exportRecoveryBackup()
          : mode === 'save'
            ? await window.api.createStudyBackup(state)
            : mode === 'restore'
              ? await window.api.restoreStudyBackup(state)
              : await window.api.exportMarkdown()
      if (result) setMessage(typeof result === 'string' ? 'Saved to ' + result : 'Study backup restored.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not complete this action.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="phone-form">
      <h3 className="section-label">Study files</h3>
      <p className="status">
        Save your notes, highlights, bookmarks, learning progress, translations, notebook, and reader
        settings together.
      </p>
      <button disabled={busy} className="phone-button" onClick={() => void run('save')}>
        Save study backup…
      </button>
      <button disabled={busy} className="phone-button" onClick={() => void run('restore')}>
        Restore study backup…
      </button>
      {recovery && (
        <button disabled={busy} className="phone-button" onClick={() => void run('recovery')}>
          Save pre-restore backup…
        </button>
      )}
      <button disabled={busy} className="phone-button" onClick={() => void run('markdown')}>
        Export notes as Markdown…
      </button>
      {message && <p role="status">{message}</p>}
      <details className="phone-details">
        <summary>Sources and licenses</summary>
        {studyDataCredits.map((c) => (
          <div className="credit" key={c.what}>
            <strong>{c.what}</strong>
            <p>{c.detail}</p>
            <small>{c.license}</small>
            <a href={c.url} rel="noreferrer" target="_blank">
              Source
            </a>
          </div>
        ))}
      </details>
    </div>
  )
}
export function VerseActions({
  item,
  context,
  showOriginals,
  showRefs
}: {
  item: ReaderVerseAction
  context: () => void
  showOriginals: () => void
  showRefs: () => void
}) {
  const { book, chapter, verse, translation, text } = item,
    canonical = translation.startsWith('imp_')
      ? null
      : mapPassage({ book, chapter, verse }, translation, 'KJV')
  const key = verseDraftKey({ translation, book, chapter, verse })
  const [notes, setNotes] = useState<Note[]>(item.notes),
    [draft, setDraft] = useState(() => readNoteDraft(localStorage, key, 'json'))
  const savedBody = notes[0]?.body ?? null
  const noteText = draft?.text ?? savedBody ?? ''
  const review = !!draft && draftNeedsReview(draft, savedBody)
  function edit(text: string, base: NoteDraft['base']) {
    const next = { text, base }
    setDraft(next)
    localStorage.setItem(key, JSON.stringify(next))
    setMessage('')
  }
  const [highlight, setHighlight] = useState(item.highlight),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [loaded, setLoaded] = useState(false)
  const [readError, setReadError] = useState(''),
    [readAttempt, setReadAttempt] = useState(0)
  const ref = { translation, book, chapter, verse }
  useEffect(() => {
    let active = true
    setLoaded(false)
    setReadError('')
    Promise.all([
      canonical
        ? window.api.listNotes({ book: canonical.book, chapter: canonical.chapter })
        : Promise.resolve([]),
      window.api.listHighlights(ref)
    ])
      .then(([rows, h]) => {
        if (!active) return
        const matching = rows.filter((n) => n.verse === canonical?.verse)
        setNotes(matching)
        setDraft(readNoteDraft(localStorage, key, 'json'))
        setHighlight(h.find((v) => v.verse === verse && v.startToken == null))
        setLoaded(true)
      })
      .catch((e) => {
        if (active) setReadError(e instanceof Error ? e.message : String(e))
      })
    return () => {
      active = false
    }
  }, [translation, book, chapter, verse, readAttempt])
  async function run(fn: () => Promise<void>, success: string) {
    setBusy(true)
    setMessage('')
    try {
      await fn()
      useAppStore.getState().bumpUserData()
      setMessage(success)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }
  // An imported edition's id is internal. Show, copy and share its abbreviation.
  const edition = useAppStore(s => s.translations.find(t => t.id === translation)?.abbrev ?? translation)
  const quote = bookName(book) + ' ' + chapter + ':' + verse + ' (' + edition + ')\n' + text
  return (
    <div className="phone-form">
      <blockquote data-study-scripture="" dir="auto">
        {text}
        <cite>{edition}</cite>
      </blockquote>
      <div className="action-pair">
        <button
          className="phone-button"
          onClick={() =>
            Study.copyText({ text: quote })
              .then(() => setMessage('Published wording copied.'))
              .catch((e) => setMessage(String(e)))
          }
        >
          Copy verse
        </button>
        <button
          className="phone-button"
          onClick={() => Study.shareText({ text: quote }).catch((e) => setMessage(String(e)))}
        >
          Share verse
        </button>
      </div>
      <h3 className="section-label">Highlight</h3>
      {readError && <div role="alert" className="status">
        Could not load saved notes and highlights. {readError}
        <button type="button" className="link-row" onClick={() => setReadAttempt(n => n + 1)}>Try again</button>
      </div>}
      <div className="swatches">
        {HIGHLIGHT_COLORS.map((c) => (
          <button
            key={c}
            title={c + ' highlight'}
            data-highlight-swatch={c}
            aria-label={c + ' highlight'}
            aria-pressed={highlight?.color === c}
            disabled={busy || !loaded}
            onClick={() =>
              void run(async () => {
                await window.api.saveHighlight({ ...ref, startToken: null, endToken: null, color: c })
                setHighlight(
                  (await window.api.listHighlights(ref)).find(
                    (h) => h.verse === verse && h.startToken == null
                  )
                )
              }, 'Highlight saved.')
            }
          >
            <span style={{ background: highlightVar(c) }}>{highlight?.color === c ? '✓' : ''}</span>
          </button>
        ))}
        {highlight && (
          <button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await window.api.deleteHighlight(highlight.id)
                setHighlight(undefined)
              }, 'Highlight cleared.')
            }
          >
            Clear
          </button>
        )}
      </div>
      {!canonical && (
        <p className="status">
          This verse has no verified match in the reference edition for a shared note.
        </p>
      )}
      {canonical && (
        <>
          <label>
            Verse note
            <textarea
              value={noteText}
              rows={3}
              disabled={!loaded || busy}
              onChange={e => edit(e.target.value, draft ? draft.base : savedBody)}
            />
          </label>
          {loaded && review && savedBody !== null && <NoteDraftReview saved={savedBody} review={() => edit(noteText, savedBody)} />}
          <button
            className="phone-button primary"
            disabled={!loaded || busy || review || !noteText.trim() || noteText === savedBody}
            onClick={() =>
              void run(async () => {
                const saved = await window.api.saveNote({ ...canonical, id: notes[0]?.id, body: noteText.trim() })
                setNotes([saved, ...notes.slice(1)])
                setDraft(null)
                localStorage.removeItem(key)
              }, 'Note saved.')
            }
          >
            Save note
          </button>
          {draft && <button className="phone-button" disabled={busy} onClick={() => {
            localStorage.removeItem(key); setDraft(null); setMessage('')
          }}>Discard draft</button>}
          {notes[0] && <DeleteVerseNote key={notes[0].id} disabled={!loaded || busy}
            onDelete={() => run(async () => {
              await window.api.deleteNote(notes[0].id)
              setNotes(notes.slice(1))
              setDraft(null)
              localStorage.removeItem(key)
            }, 'Note deleted.')} />}
        </>
      )}
      {message && (
        <p role="status" className="status">
          {message}
        </p>
      )}
      <button className="link-row" onClick={context}>
        Passage context
        <ChevronRight />
      </button>
      <button className="link-row" onClick={showRefs}>
        Cross-references
        <ChevronRight />
      </button>
      <button className="link-row" onClick={showOriginals}>
        Compare source texts
        <ChevronRight />
      </button>
    </div>
  )
}
