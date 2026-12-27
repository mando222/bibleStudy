import { studyStorageKey } from '../lib/studyPreferences'
import { readerViewKey, readPosition } from '../lib/readingPosition'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { mapPassage } from '@shared/passageMapping'
import type { ScripturePassage } from '@shared/refs'
import { chooseColumn, plainDisplay, overrideDisplay, type DisplayFlags, type DisplayOverrides, type ReadingFeature } from '@shared/readingDisplay'
import type { StudyRange } from '@shared/passageStudy'
import { defaultTextPreference, normalizeTextPreference, type NtText, type OtText, type TextPreference } from '@shared/textPreference'
import { isDivineNameId, lexiconId, normalizeSourceFormIds } from '@shared/lexiconId'
import type { SourceWordTerms } from '@shared/sourceWords'
import { BOOK_BY_ID } from '@shared/books'
import type { Edition, Translation, ChatCitation, SearchHit, SourceWord } from '@shared/types'

export type Theme = 'light' | 'dark' | 'eink'
/** Reading text sizes, relative to the standard size. */
export const textScales = [0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2] as const
export type StudyTab = 'lexicon' | 'notes' | 'search' | 'apparatus' | 'crossrefs'
/** Far-right workspace tabs. 'bible' is the reader; the rest are their own full-window views. */
export type Activity = 'bible' | 'genealogies' | 'timelines' | 'maps' | 'words' | 'learn'
type AtlasTarget = { kind: 'passage'; passage: StudyRange } | { kind: 'person'; personId: number }
export type StudyInspector = { mode: 'context' | 'compare'; range: StudyRange }
export type NavigationRange = Required<ScripturePassage> & { edition: string; interlinear: boolean }

/** Which sub-module of the Learn (Greek & Hebrew) activity is showing. */
export type LearnModule = 'course' | 'alphabet' | 'flashcards' | 'drills' | 'grammar'
export type LearnLanguage = 'greek' | 'hebrew'

/** A named entity the reader is currently looking at, fed to the assistant as live context. */
export interface ActiveRef {
  id: number
  name: string
}

/** One turn in the assistant transcript (persisted so a conversation survives a restart). */
export interface ChatMsg {
  questionContext?: { grounding: { translation: string } | null; selection: ChatCitation[]; active?: string }
  role: 'user' | 'assistant'
  content: string
  citations?: ChatCitation[]
}

/** A passage the user picked (verse menu or text selection) to ask the assistant about. */
export interface PendingContext {
  book: string
  bookName: string
  chapter: number
  verse: number
  translation?: string
  endVerse?: number // for a multi-verse selection
  text: string
}

export interface SelectedOccurrence {
  translation: string
  book: string
  chapter: number
  verse: number
  surface: string
  derived: boolean
  tagCitation?: string
  sourceWord?: SourceWord
  position?: number
}

type WordVisit = { selectedStrongs: string; selectedOccurrence: SelectedOccurrence | null }

function sameOccurrence(a: SelectedOccurrence | null, b: SelectedOccurrence | null): boolean {
  return a === b || (!!a && !!b && a.translation === b.translation && a.book === b.book &&
    a.chapter === b.chapter && a.verse === b.verse && a.position === b.position &&
    a.surface === b.surface && a.derived === b.derived && a.sourceWord?.rowId === b.sourceWord?.rowId)
}

interface AppState {
  displayDefaults: DisplayFlags
  displayOverrides: DisplayOverrides
  setDisplayDefault: (feature: ReadingFeature, value: boolean) => void
  setDisplayOverride: (edition: string, feature: ReadingFeature, value: boolean | null) => void
  studyInspector: StudyInspector | null
  inspectStudy: (study: StudyInspector | null) => void
  atlasTarget: AtlasTarget | null
  atlasOrigin: { activity: Activity; passage?: StudyRange; personId?: number } | null
  openPassageMap: (passage: StudyRange) => void
  openPersonMap: (personId: number) => void
  clearAtlasTarget: () => void
  returnFromAtlas: () => void
  theme: Theme
  setTheme: (theme: Theme) => void
  /** The theme the toolbar button returns to after dark. */
  dayTheme: Exclude<Theme, 'dark'>
  textScale: number
  setTextScale: (scale: number) => void

  // Far-right activity rail: which workspace is showing.
  activity: Activity
  setActivity: (a: Activity) => void
  // Cross-view focus: jump to a person in Genealogies / a place in Maps.
  profileOrigin: Activity | null
  focusPersonId: number | null
  focusPerson: (id: number) => void
  focusPlaceId: number | null
  focusPlace: (id: number) => void
  clearFocus: () => void

  // Library
  translations: Translation[]
  setTranslations: (t: Translation[]) => void

  // About / credits modal
  aboutOpen: boolean
  setAboutOpen: (v: boolean) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  preferredTextOrder: TextPreference
  setPreferredTextOrder: (order: TextPreference) => void
  frequencyGreekEdition: NtText | ''
  setFrequencyGreekEdition: (edition: NtText | '') => void

  // AI assistant drawer
  assistantOpen: boolean
  aiServerOpen: boolean
  setAiServerOpen: (v: boolean) => void
  openAiServer: () => void
  setAssistantOpen: (v: boolean) => void
  // A passage selected to ask the assistant about (shown as a context pill; transient).
  pendingContext: PendingContext | null
  askAssistantAbout: (ctx: PendingContext) => void
  clearPendingContext: () => void
  // Persisted assistant transcript (restored on relaunch).
  chatMessages: ChatMsg[]
  setChatMessages: (m: ChatMsg[]) => void

  // Active-context slice (transient): what the reader is currently looking at, so the assistant
  // can be aware of the open passage / selected place / person without the user re-typing it.
  activeVerse: number | null
  setActiveVerse: (v: number | null) => void
  activePerson: ActiveRef | null
  setActivePerson: (p: ActiveRef | null) => void
  activePlace: ActiveRef | null
  setActivePlace: (p: ActiveRef | null) => void
  activeEvent: ActiveRef | null
  setActiveEvent: (e: ActiveRef | null) => void

  // Maps: year for the (approximate) kingdoms overlay + the overlay toggle. Cities are never
  // filtered by year — their per-place date coverage is too sparse to be reliable.
  mapYear: number
  setMapYear: (y: number) => void
  mapShowRegions: boolean
  setMapShowRegions: (v: boolean) => void

  // Notebook drawer (free-form Markdown notes saved to a local folder).
  notebookOpen: boolean
  setNotebookOpen: (v: boolean) => void
  activeNotebookFile: string | null
  setActiveNotebookFile: (name: string | null) => void

  // Learn (Greek & Hebrew) activity state.
  learnModule: LearnModule
  setLearnModule: (m: LearnModule) => void
  learnLanguage: LearnLanguage
  setLearnLanguage: (l: LearnLanguage) => void
  learnLessonIdx: number
  setLearnLessonIdx: (i: number) => void

  // Reading selection
  referenceEdition: string // numbering of book, chapter and selected verse
  primary: string // primary translation id
  parallels: string[] // additional translation ids shown side-by-side (incl. primary at [0])
  book: string
  chapter: number

  // Study features
  strongsVisible: boolean
  toggleStrongs: () => void
  interlinear: boolean
  toggleInterlinear: () => void
  originalEditions: Edition[] | null
  setOriginalEditions: (editions: Edition[]) => void
  interlinearEdition: string // An empty selection follows the global text order.
  setInterlinearEdition: (id: string) => void
  interlinearStack: string[] // translation ids stacked under each original word
  toggleInterlinearStack: (id: string) => void
  interlinearParses: boolean // show all Scripture-attested parses per word vs the single best guess
  toggleInterlinearParses: () => void
  selectedStrongs: string | null
  selectedOccurrence: SelectedOccurrence | null
  strongsBack: WordVisit[] // study-pane history (browser-style back/forward through looked-up words)
  strongsForward: WordVisit[]
  strongsNavBack: () => void
  strongsNavForward: () => void
  studyTab: StudyTab

  restoreSourceWords: boolean
  toggleSourceWords: () => void
  sourceWordTerms: SourceWordTerms
  setSourceTerm: (ids: string[], enabled: boolean) => void
  sourceFormIds: string[]
  setSourceForm: (id: string, enabled: boolean) => void
  sourceWordSettingsOpen: boolean
  setSourceWordSettingsOpen: (open: boolean) => void

  // Bumped whenever notes/highlights change, to trigger re-fetch.
  userDataNonce: number
  bumpUserData: () => void

  // Navigation
  chronological: boolean
  toggleChronological: () => void
  scrollToVerse: number | null
  readerVisit: number
  navigationRange: NavigationRange | null
  clearNavigationRange: () => void
  goToVerse: (book: string, chapter: number, verse: number, sourceEdition?: string, end?: { chapter: number; verse: number }) => void
  focusVerse: (book: string, chapter: number, verse: number, sourceEdition: string) => void
  openSearchHit: (hit: SearchHit) => void
  clearScroll: () => void

  // Actions
  goTo: (book: string, chapter: number, edition?: string) => void
  setPrimary: (id: string) => void
  setParallels: (ids: string[]) => void
  selectStrongs: (id: string | null, occurrence?: SelectedOccurrence) => void
  setStudyTab: (tab: StudyTab) => void
}

type OriginalTextState = Pick<AppState, 'preferredTextOrder' | 'interlinearEdition' | 'originalEditions'>

export function originalTextEdition(s: OriginalTextState, testament: 'NT', choice?: string): NtText | ''
export function originalTextEdition(s: OriginalTextState, testament: 'OT', choice?: string): OtText | ''
export function originalTextEdition(s: OriginalTextState, testament: 'NT' | 'OT', choice?: string): NtText | OtText | ''
export function originalTextEdition(s: OriginalTextState, testament: 'OT' | 'NT', choice = s.interlinearEdition): string {
  const order: readonly string[] = testament === 'OT' ? s.preferredTextOrder.ot : s.preferredTextOrder.nt
  const available = (id: string) => !s.originalEditions || s.originalEditions.some(e => e.id === id && e.testament === testament)
  if (order.includes(choice) && available(choice)) return choice
  return order.find(available) ?? ''
}

/** Carry the verse on screen into the other view. Both views keep their own scroll position otherwise. */
function placeInView(s: AppState): Partial<AppState> {
  const seen = readPosition()
  if (!seen || seen.viewKey !== readerViewKey(s) || Boolean(seen.interlinear) !== s.interlinear) return { scrollToVerse: s.activeVerse }
  const { book, chapter, verse, translation } = seen
  const reference = s.referenceEdition || s.primary
  // An imported numbering cannot be matched to other editions, so do not adopt it by scrolling alone.
  if (translation.startsWith('imp_') && translation !== reference) return { scrollToVerse: s.activeVerse }
  const matched = mapPassage({ book, chapter, verse }, translation, readingEdition({ ...s, interlinear: !s.interlinear }, book))
  return { book, chapter, referenceEdition: translation, activeVerse: matched && verse, scrollToVerse: matched && verse,
    ...(s.navigationRange?.book === book ? {} : { navigationRange: null }) }
}

/** The edition whose native chapter numbers appear in the book navigator. */
export function readingEdition(s: Pick<AppState, 'book' | 'primary' | 'interlinear'> & OriginalTextState, book = s.book): string {
  if (!s.interlinear) return s.primary
  return originalTextEdition(s, BOOK_BY_ID[book]?.testament ?? 'NT') || s.primary
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      dayTheme: 'light',
      textScale: 1,
      setTextScale: (textScale) => set({ textScale }),
      displayDefaults: plainDisplay,
      displayOverrides: {},
      setDisplayDefault: (feature, value) => set(s => ({ displayDefaults: { ...s.displayDefaults, [feature]: value } })),
      setDisplayOverride: (edition, feature, value) => set(s => ({ displayOverrides: overrideDisplay(s.displayOverrides, edition, feature, value) })),
      studyInspector: null,
      inspectStudy: (studyInspector) => set({ studyInspector }),
      atlasTarget: null,
      atlasOrigin: null,
      openPassageMap: (passage) => set({
        activity: 'maps', focusPlaceId: null, atlasTarget: { kind: 'passage', passage },
        atlasOrigin: { activity: 'bible', passage }
      }),
      openPersonMap: (personId) => set(s => ({
        activity: 'maps', focusPlaceId: null, atlasTarget: { kind: 'person', personId },
        atlasOrigin: s.activity === 'maps' ? s.atlasOrigin : { activity: s.activity,
          ...(s.activity === 'genealogies' ? { personId } : s.studyInspector ? { passage: s.studyInspector.range } : {}) }
      })),
      clearAtlasTarget: () => set({ atlasTarget: null, focusPlaceId: null }),
      returnFromAtlas: () => set(s => {
        const origin = s.atlasOrigin
        const range = origin?.passage
        return { activity: origin?.activity ?? 'bible', atlasOrigin: null, atlasTarget: null,
          focusPlaceId: null, focusPersonId: origin?.personId ?? null,
          ...(range ? { book: range.book, chapter: range.chapter, referenceEdition: range.edition, navigationRange: null,
            activeVerse: range.firstVerse ?? null, scrollToVerse: range.firstVerse ?? null } : {}) }
      }),
      setTheme: (theme) => set(theme === 'dark' ? { theme } : { theme, dayTheme: theme }),
      activity: 'bible',
      setActivity: (activity) => set({ activity, profileOrigin: null, atlasTarget: null, atlasOrigin: null, focusPlaceId: null }),
      profileOrigin: null,
      focusPersonId: null,
      focusPerson: (focusPersonId) => set(s => ({ focusPersonId, activity: 'genealogies', profileOrigin: s.activity === 'genealogies' ? s.profileOrigin : s.activity })),
      focusPlaceId: null,
      focusPlace: (focusPlaceId) => set(s => ({ focusPlaceId, activity: 'maps', atlasTarget: null, atlasOrigin: s.activity === 'maps' ? s.atlasOrigin : { activity: s.activity } })),
      clearFocus: () => set({ focusPersonId: null, focusPlaceId: null }),

      translations: [],
      setTranslations: (translations) => set((state) => {
        if (!translations.length) return { translations }
        const available = new Set(translations.map(t => t.id))
        const selected = [...new Set(state.parallels.filter(id => available.has(id)))]
        if (!selected.length) selected.push(translations[0].id)
        const primary = selected[0]
        const lostSource = state.referenceEdition.startsWith('imp_') && !available.has(state.referenceEdition)
        return { translations, primary, parallels: selected, ...(lostSource ? { referenceEdition: primary, navigationRange: null } : {}) }
      }),

      aboutOpen: false,
      setAboutOpen: (aboutOpen) => set({ aboutOpen }),
      settingsOpen: false,
      setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
      preferredTextOrder: defaultTextPreference,
      setPreferredTextOrder: (preferredTextOrder) => set({ preferredTextOrder: normalizeTextPreference(preferredTextOrder) }),
      frequencyGreekEdition: '',
      setFrequencyGreekEdition: (frequencyGreekEdition) => set({ frequencyGreekEdition }),

      assistantOpen: false,
      aiServerOpen: false,
      setAiServerOpen: (aiServerOpen) => set({ aiServerOpen }),
      openAiServer: () => set({ aiServerOpen: true, assistantOpen: true, notebookOpen: false, settingsOpen: false }),
      setAssistantOpen: (assistantOpen) => set(assistantOpen ? { assistantOpen, notebookOpen: false } : { assistantOpen }),
      pendingContext: null,
      askAssistantAbout: (pendingContext) => set({ pendingContext, assistantOpen: true, notebookOpen: false }),
      clearPendingContext: () => set({ pendingContext: null }),
      chatMessages: [],
      setChatMessages: (chatMessages) => set({ chatMessages }),

      activeVerse: null,
      setActiveVerse: (activeVerse) => set({ activeVerse }),
      activePerson: null,
      setActivePerson: (activePerson) => set({ activePerson }),
      activePlace: null,
      setActivePlace: (activePlace) => set({ activePlace }),
      activeEvent: null,
      setActiveEvent: (activeEvent) => set({ activeEvent }),

      mapYear: -1000,
      setMapYear: (mapYear) => set({ mapYear }),
      mapShowRegions: false,
      setMapShowRegions: (mapShowRegions) => set({ mapShowRegions }),

      notebookOpen: false,
      setNotebookOpen: (notebookOpen) => set(notebookOpen ? { notebookOpen, assistantOpen: false } : { notebookOpen }),
      activeNotebookFile: null,
      setActiveNotebookFile: (activeNotebookFile) => set({ activeNotebookFile }),

      learnModule: 'course',
      setLearnModule: (learnModule) => set({ learnModule }),
      learnLanguage: 'greek',
      setLearnLanguage: (learnLanguage) => set({ learnLanguage }),
      learnLessonIdx: 0,
      setLearnLessonIdx: (learnLessonIdx) => set({ learnLessonIdx }),

      referenceEdition: '', // older saved passages used the primary translation’s numbering
      primary: 'KJV',
      parallels: ['KJV'],
      book: 'John',
      chapter: 1,

      strongsVisible: false,
      toggleStrongs: () => set({ strongsVisible: !get().strongsVisible }),
      interlinear: false,
      toggleInterlinear: () => set(s => ({ ...placeInView(s), interlinear: !s.interlinear, studyInspector: null })),
      originalEditions: null,
      setOriginalEditions: (originalEditions) => set({ originalEditions }),
      interlinearEdition: '',
      setInterlinearEdition: (interlinearEdition) => set({ interlinearEdition }),
      interlinearStack: [],
      toggleInterlinearStack: (id) => {
        const cur = get().interlinearStack
        set({ interlinearStack: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] })
      },
      interlinearParses: false,
      toggleInterlinearParses: () => set({ interlinearParses: !get().interlinearParses }),
      selectedStrongs: null,
      selectedOccurrence: null,
      strongsBack: [],
      strongsForward: [],
      strongsNavBack: () => {
        const { strongsBack, strongsForward, selectedStrongs, selectedOccurrence } = get()
        if (!strongsBack.length) return
        set({
          ...strongsBack[strongsBack.length - 1],
          studyTab: 'lexicon', studyInspector: null,
          strongsBack: strongsBack.slice(0, -1),
          strongsForward: selectedStrongs ? [...strongsForward.slice(-99), { selectedStrongs, selectedOccurrence }] : strongsForward
        })
      },
      strongsNavForward: () => {
        const { strongsBack, strongsForward, selectedStrongs, selectedOccurrence } = get()
        if (!strongsForward.length) return
        set({
          ...strongsForward[strongsForward.length - 1],
          studyTab: 'lexicon', studyInspector: null,
          strongsForward: strongsForward.slice(0, -1),
          strongsBack: selectedStrongs ? [...strongsBack.slice(-99), { selectedStrongs, selectedOccurrence }] : strongsBack
        })
      },
      studyTab: 'lexicon',

      restoreSourceWords: false,
      toggleSourceWords: () => set(state => ({ restoreSourceWords: !state.restoreSourceWords })),
      sourceWordTerms: {},
      setSourceTerm: (ids, enabled) => set(state => ({
        sourceWordTerms: { ...state.sourceWordTerms, ...Object.fromEntries(ids.map(id => [id, enabled])) }
      })),
      sourceFormIds: [],
      setSourceForm: (input, enabled) => set(state => {
        const [id] = normalizeSourceFormIds([input])
        if (!id) return state
        if (isDivineNameId(id)) {
          return {
            sourceWordTerms: { ...state.sourceWordTerms, H3068: enabled, H3069: enabled },
            sourceFormIds: state.sourceFormIds.filter(selected => !isDivineNameId(selected)),
            restoreSourceWords: enabled || state.restoreSourceWords
          }
        }
        if (!enabled) return { sourceFormIds: state.sourceFormIds.filter(selected => selected !== id) }
        return {
          sourceFormIds: state.sourceFormIds.includes(id) ? state.sourceFormIds : [...state.sourceFormIds, id],
          restoreSourceWords: true
        }
      }),
      sourceWordSettingsOpen: false,
      setSourceWordSettingsOpen: (sourceWordSettingsOpen) => set({ sourceWordSettingsOpen }),

      userDataNonce: 0,
      bumpUserData: () => set({ userDataNonce: get().userDataNonce + 1 }),

      chronological: false,
      toggleChronological: () => set({ chronological: !get().chronological }),
      scrollToVerse: null,
      readerVisit: 0,
      navigationRange: null,
      clearNavigationRange: () => set({ navigationRange: null }),
      goToVerse: (book, chapter, verse, sourceEdition = 'KJV', end) => {
        const s = get()
        const edition = readingEdition(s, book)
        const available = mapPassage({ book, chapter, verse }, sourceEdition, edition)
        const showSource = !available && s.translations.some((t) => t.id === sourceEdition)
        set({
          readerVisit: s.readerVisit + 1, book, chapter, referenceEdition: sourceEdition, activeVerse: verse, scrollToVerse: verse, activity: 'bible', studyInspector: null,
          navigationRange: end && (end.chapter > chapter || (end.chapter === chapter && end.verse > verse))
            ? { book, chapter, firstVerse: verse, lastChapter: end.chapter, lastVerse: end.verse, edition: sourceEdition, interlinear: s.interlinear && sourceEdition === edition }
            : null,
          ...(showSource ? { primary: sourceEdition, parallels: chooseColumn(s.parallels, 0, sourceEdition), interlinear: false } : {})
        })
      },
      focusVerse: (book, chapter, verse, referenceEdition) =>
        set(s => ({ book, chapter, referenceEdition, activeVerse: verse, scrollToVerse: null, studyInspector: null,
          navigationRange: s.navigationRange?.book === book ? s.navigationRange : null })),
      openSearchHit: (hit) => {
        const s = get()
        const translation = hit.translation ?? s.primary
        const edition = hit.edition ?? (['TR', 'NA', 'BYZ'].includes(translation) ? translation : undefined)
        // An interlinear edition has no parallel translation column.
        const reader = edition
          ? { interlinear: true, interlinearEdition: edition }
          : { interlinear: false, primary: translation, parallels: [translation, ...s.parallels.slice(1).filter((id) => id !== translation)] }
        set({
          readerVisit: s.readerVisit + 1, ...reader, book: hit.book, chapter: hit.chapter, referenceEdition: edition ?? translation,
          activeVerse: hit.verse, scrollToVerse: hit.verse, activity: 'bible', studyInspector: null, navigationRange: null
        })
      },
      clearScroll: () => set({ scrollToVerse: null }),

      goTo: (book, chapter, edition) => set({
        book, chapter, referenceEdition: edition ?? readingEdition(get(), book), activeVerse: null, scrollToVerse: null, activity: 'bible', studyInspector: null, navigationRange: null
      }),
      setPrimary: (id) => get().setParallels([id, ...get().parallels.slice(1)]),
      setParallels: (items) => {
        const ids = [...new Set(items)]
        if (!ids.length) return
        const s = get()
        const inspector = s.studyInspector
        const reference = s.referenceEdition || s.primary
        const independent = ids[0] !== reference && (
          ((ids[0] !== s.primary || !ids.includes(reference)) && ids[0].startsWith('imp_')) ||
          (!ids.includes(reference) && reference.startsWith('imp_'))
        )
        set({ parallels: ids, primary: ids[0], referenceEdition: independent ? ids[0] : reference,
          ...(independent ? { activeVerse: null, scrollToVerse: null, navigationRange: null } : {}),
          ...(inspector && (!ids.includes(inspector.range.edition) || (inspector.mode === 'compare' && ids.length < 2)) ? { studyInspector: null } : {}) })
      },
      selectStrongs: (id, occurrence) => {
        id = id && lexiconId(id)
        const { selectedStrongs: cur, selectedOccurrence } = get()
        if (id && (id !== cur || !sameOccurrence(occurrence ?? null, selectedOccurrence))) {
          // Navigating to a new entry: remember where we were, clear the forward stack.
          set({
            selectedStrongs: id,
            selectedOccurrence: occurrence ?? null,
            studyTab: 'lexicon', studyInspector: null,
            strongsBack: cur ? [...get().strongsBack.slice(-99), { selectedStrongs: cur, selectedOccurrence }] : get().strongsBack,
            strongsForward: []
          })
        } else if (!id) {
          set({ selectedStrongs: null, selectedOccurrence: null })
        } else {
          set({ selectedStrongs: id, selectedOccurrence: occurrence ?? null, studyTab: 'lexicon', studyInspector: null })
        }
      },
      setStudyTab: (tab) => set({ studyTab: tab, studyInspector: null })
    }),
    {
      name: studyStorageKey(),
      version: 1,
      merge: (saved, current) => {
        const previous = (saved ?? {}) as Partial<AppState>
        const defaults = { ...plainDisplay, ...previous.displayDefaults }
        const overrides = { ...previous.displayOverrides }
        // The earlier Reading display menu showed publisher headings with literary layout.
        // Preserve that appearance once, when restoring preferences from those builds.
        if (previous.displayDefaults && previous.displayDefaults.headings === undefined) {
          defaults.headings = defaults.literary
          for (const [edition, flags] of Object.entries(overrides)) {
            if (flags.literary !== undefined && flags.headings === undefined) {
              overrides[edition] = { ...flags, headings: flags.literary }
            }
          }
        }
        return { ...current, ...previous, displayDefaults: defaults, displayOverrides: overrides,
          dayTheme: previous.dayTheme ?? (previous.theme === 'eink' ? 'eink' : 'light'),
          textScale: textScales.find(scale => scale === previous.textScale) ?? 1,
          sourceFormIds: normalizeSourceFormIds(previous.sourceFormIds),
          preferredTextOrder: normalizeTextPreference(previous.preferredTextOrder) }
      },
      migrate: (saved) => {
        const previous = (saved ?? {}) as Partial<AppState> & {
          quickReplace?: boolean; quickReplaceConfig?: unknown; replacements?: unknown
        }
        const { quickReplace, quickReplaceConfig: _config, replacements: _manual, ...rest } = previous
        return { ...rest, restoreSourceWords: quickReplace === true, sourceWordTerms: {} }
      },
      // A detached window starts with the current reader context. Only the main window
      // owns the shared snapshot, including conversations and reading position.
      ...(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('window') === 'notebook'
        ? { storage: createJSONStorage(() => ({
            getItem: (key) => window.localStorage.getItem(key),
            setItem: () => {},
            removeItem: () => {}
          })) }
        : {}),
      partialize: (s) => ({
        theme: s.theme,
        dayTheme: s.dayTheme,
        textScale: s.textScale,
        displayDefaults: s.displayDefaults,
        displayOverrides: s.displayOverrides,
        preferredTextOrder: s.preferredTextOrder,
        activity: s.activity,
        referenceEdition: s.referenceEdition,
        primary: s.primary,
        parallels: s.parallels,
        book: s.book,
        chapter: s.chapter,
        activeVerse: s.activeVerse,
        strongsVisible: s.strongsVisible,
        interlinear: s.interlinear,
        interlinearEdition: s.interlinearEdition,
        interlinearStack: s.interlinearStack,
        interlinearParses: s.interlinearParses,
        chronological: s.chronological,
        restoreSourceWords: s.restoreSourceWords,
        sourceWordTerms: s.sourceWordTerms,
        sourceFormIds: s.sourceFormIds,
        ...(import.meta.env.VITE_STUDY_MOBILE === 'true' ? {} : { chatMessages: s.chatMessages }),
        mapYear: s.mapYear,
        mapShowRegions: s.mapShowRegions,
        activeNotebookFile: s.activeNotebookFile,
        learnModule: s.learnModule,
        learnLanguage: s.learnLanguage
      })
    }
  )
)
