import type { GreekOrderStatus, VerseVariant, OriginalVerseReadings } from './apparatus'
// Shared domain + IPC contract types, used by main, preload, and renderer.
import type { WordFrequency, WordFrequencyQuery, WordFrequencyPassageQuery, WordFrequencyVerse } from './wordFrequency'
import type { StudyRange, PassageContext, PersonMap } from './passageStudy'

export type TextDirection = 'ltr' | 'rtl'

export interface Translation {
  id: string
  abbrev: string
  name: string
  language: string // ISO code: 'eng', 'hbo', 'grc', ...
  direction: TextDirection
  isOriginal: boolean
  hasStrongs: boolean
  license: string
  attribution: string
}

/** One word within a verse, for Strong's overlay + interlinear. */
export interface VerseToken {
  /** True when the Strong's number was INFERRED rather than taken from scholarly tagging
   *  (see derived_tags in schema.sql). The reader marks these links visually. */
  derived?: boolean
  tagCitation?: string
  /** STEPBible TAHOT's attestation code for this Masoretic interlinear word. */
  sourceType?: string
  /** The written alternative that TAHOT pairs with this precise read form. */
  ketiv?: string
  sourceWord?: SourceWord
  position: number
  surface: string // the word as printed
  trailer: string // punctuation/whitespace that follows (for faithful re-rendering)
  strongs: string | null // e.g. "G26" / "H430"
  lemma: string | null
  translit: string | null
  morph: string | null
  gloss: string | null
  aligned?: Record<string, string> // interlinear: stacked translation id → aligned word(s)
  parses?: WordParse[] // interlinear "all parses": Scripture-attested analyses of this form
}

export interface SourceWitness {
  edition: string
  rowId: string
  sourceRevision: string
  sourceRef: { book: string; chapter: number; verse: number; position?: number }
  citation: string
}

/** A cited source occurrence connected to a span at the English edition’s native address. */
export interface SourceWord {
  edition: string
  translation?: string // absent on legacy v0.5 occurrence records
  sourceRevision?: string
  sourceRef?: SourceWitness['sourceRef']
  correspondences?: SourceWitness[]
  citation?: string
  uniqueForm?: boolean
  preservePreset?: boolean // reviewed term boundaries retained from an earlier alignment
  closingPunctuation?: string // publisher-confirmed punctuation following the aligned English
  language: 'Hebrew' | 'Aramaic' | 'Greek'
  rowId: string // publisher's Heb Sort or Greek Sort, including fractional IDs
  book: string
  chapter: number
  verse: number
  text: string
  translit: string
  strongs: string
  morph: string
  english: string
  startPosition: number
  endPosition: number
  evidence: 'aligned' | 'corroborated'
  /** One English word independently accounted for in a complete publisher alignment of the verse. */
  canReplaceAlone?: boolean
}

export interface SourceWordCoverage {
  translation: string
  occurrences: number
}

/** One Scripture-attested analysis of an original-language form (from the scholar-tagged text). */
export interface WordParse {
  strongs: string | null
  morph: string | null
  gloss: string | null
  count: number // how often the form is tagged this way across the corpus
}

export interface Verse {
  /** Formatting supplied by this edition, at offsets into text. */
  layout?: import('./literaryLayout').VerseLayout
  verse: number
  text: string
  tokens: VerseToken[] | null // null when the translation has no word-level data
}

export interface ChapterRef {
  translation: string
  book: string
  chapter: number
}

export type ReadingChapter = {
  book: string
  chapter: number
  firstVerse: number
}

export interface VerseRef extends ChapterRef {
  verse: number
}

export interface ChapterContent extends ChapterRef {
  bookName: string
  direction: TextDirection
  verses: Verse[]
}

export interface StrongsEntry {
  /** A dictionary headword supplied only by a STEPBible lexicon. */
  lexiconSource?: 'STEP'
  /** Explicit language label in the dictionary, distinct from its catalog grouping. */
  sourceLanguage?: 'Aramaic'
  id: string // "G26"
  language: 'greek' | 'hebrew'
  lemma: string
  translit: string
  pronunciation: string | null
  definition: string
  kjvDef: string | null
  occurrences: number
}

/** One sub-entry from a scholarly lexicon (BDB / Abbott-Smith / LSJ), keyed to a Strong's number. */
export interface LexiconEntry {
  extKey: string | null // extended Strong's, e.g. 'G0001G'
  headword: string | null
  translit: string | null
  gloss: string | null
  body: string // sanitised: only <b>/<i> tags + newlines
}
export interface LexiconGroup {
  lexicon: string // 'TBESG' | 'TBESH' | 'TFLSJ'
  name: string // short display name, e.g. 'Abbott-Smith'
  basedOn: string // fuller attribution, e.g. 'Abbott-Smith (Greek NT)'
  entries: LexiconEntry[]
}

export interface SearchQuery {
  text: string
  translation: string
  greekEdition?: 'NA' | 'TR' | 'BYZ'
  testament?: 'OT' | 'NT' | 'all'
  book?: string | null
  limit?: number
  offset?: number
}

export interface SearchHit {
  tagEvidence?: 'inferred' | 'mixed'
  translation?: string // actual corpus, including the edition ID for an interlinear hit
  edition?: string // a hit requiring the interlinear reader
  book: string
  bookName: string
  chapter: number
  verse: number
  snippet: string // FTS-highlighted excerpt
  /** FTS match boundaries in the accent-folded Greek search key for the printed snippet. */
  markedGreekKey?: string
  orderStatus?: GreekOrderStatus
}

export interface SearchResponse {
  total: number
  hits: SearchHit[]
  notice?: string
}

/** A verse where a given Strong's number occurs (word-study concordance). */
export interface ConcordanceHit {
  tagEvidence?: 'inferred' | 'mixed'
  book: string
  bookName: string
  chapter: number
  verse: number
  surface: string // the English word(s) that carry this Strong's here
  snippet: string // full verse text with the matched word(s) marked {{…}}
  orderStatus?: GreekOrderStatus
}

export interface ConcordanceResponse {
  total: number
  hits: ConcordanceHit[]
  /** Which translation the hits came from. May differ from the one requested: a translation with
   *  no word tagging at all falls back to the KJV, and the card says so rather than showing none. */
  translation: string
  /** True when those hits come from inferred tags rather than scholarly ones. */
  derived: boolean
}

export interface ConcordanceOptions {
  translation?: string
  testament?: SearchQuery['testament']
  book?: string | null
  limit?: number
  offset?: number
}

/** A selectable original-language edition for the interlinear. */
export interface Edition {
  id: string
  name: string
  language: string // 'hbo' | 'grc'
  testament: 'OT' | 'NT'
}

export interface InterlinearContent {
  masoreticAttestationAvailable?: boolean
  /** Greek NT verses with unresolved edition word order. Absent on older database bundles. */
  uncertainOrderVerses?: number[]
  book: string
  chapter: number
  edition: string
  direction: TextDirection
  verses: {
    verse: number
    tokens: VerseToken[]
    sourceIssue?: string // edition supplied a partial or unusable reading at this native address
    lines?: { id: string; text: string; ref?: string }[] // complete printed verse for partial or unavailable occurrence links
  }[]
}

export interface ImportedTranslation {
  id: string
  abbrev: string
  name: string
  direction: TextDirection
  verseCount: number
}

export type { VerseVariant } from './apparatus'

// ---- AI assistant + RAG, running on a server the reader connects ----

export interface AiConfig {
  baseUrl: string // empty until a server is connected
  chatModel: string
  embedModel: string // empty when the server has no model for search by meaning
}
export interface AiStatus {
  state: 'none' | 'ready' | 'unreachable'
  error?: string // why the server can't be used right now
  networkBlocked?: boolean // macOS may be waiting for the reader to allow local network access
  models: string[] // empty when the server doesn't list them
  config: AiConfig
  hasApiKey: boolean // the key itself never leaves the main process
  keySaved: boolean // false when this computer can't store it safely, so it lasts until the app closes
  oldModelBytes: number // disk space used by models the app downloaded before 0.7.1
}
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}
export interface ChatCitation {
  translation?: string
  book: string
  bookName: string
  chapter: number
  verse: number
  endVerse?: number
  text: string
  source?: string // document name when the citation is from a user doc
}
export interface ChatResult {
  text: string
  citations: ChatCitation[]
}
export interface AiTokenEvent {
  token?: string
  done?: boolean
  error?: string
  citations?: ChatCitation[]
}
export interface AiDoc {
  id: string
  name: string
  chunks: number
  active: boolean
  addedAt: number
}
export interface AiIndexStatus {
  bibleIndexed: number
  bibleTotal: number // verses in THIS translation — never assume the KJV's 31,102
  building: boolean
  stale?: boolean // indexed by a different embedding model → needs a rebuild
  error?: string // the build stopped early (e.g. the embedding model isn't ready)
}

export interface AiApi {
  status(): Promise<AiStatus>
  /**
   * Check a server and use it from now on. Leave the key out to keep the one saved for that server.
   * Nothing changes when the result says networkBlocked: try again once the reader allows it.
   */
  connect(address: string, apiKey?: string): Promise<AiStatus>
  disconnect(): Promise<AiStatus>
  setModels(patch: Partial<Pick<AiConfig, 'chatModel' | 'embedModel'>>): Promise<AiStatus>
  removeOldModels(): Promise<AiStatus>
  /** Open the macOS settings for local network access. */
  openNetworkSettings(): Promise<void>
  chat(
    conversationId: string,
    messages: ChatMessage[],
    grounding: { translation: string } | null,
    extraContext?: ChatCitation[],
    activeContext?: string
  ): Promise<ChatResult>
  stop(conversationId: string): Promise<void>
  onToken(cb: (e: AiTokenEvent) => void): () => void
  /** One-shot, non-streaming completion (used by the Notebook AI-edit flow). */
  complete(
    messages: ChatMessage[],
    grounding: { translation: string } | null,
    activeContext?: string
  ): Promise<{ text: string; error?: string }>

  listDocuments(): Promise<AiDoc[]>
  importDocument(): Promise<AiDoc | null>
  setDocumentActive(id: string, active: boolean): Promise<void>
  deleteDocument(id: string): Promise<void>

  indexStatus(translation: string): Promise<AiIndexStatus>
  buildBibleIndex(translation: string): Promise<void>
  onIndexProgress(cb: (s: AiIndexStatus) => void): () => void
}

// ---- User data (notes + highlighting), stored in a separate user.sqlite ----

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'orange'

export interface Highlight {
  id: number
  translation: string
  book: string
  chapter: number
  verse: number
  startToken: number | null // null = whole verse
  endToken: number | null
  color: HighlightColor
  createdAt: number
}
export type HighlightInput = Omit<Highlight, 'id' | 'createdAt'>

export interface Note {
  id: number
  book: string
  chapter: number
  verse: number
  body: string
  createdAt: number
  updatedAt: number
}
export type NoteInput = { id?: number; book: string; chapter: number; verse: number; body: string }

export interface LexBrowseOptions {
  language?: 'greek' | 'hebrew'
  query?: string
  limit?: number
  offset?: number
}
export interface LexBrowseEntry {
  id: string
  language: string
  lemma: string
  translit: string
  gloss: string
}
export interface LexBrowseResult {
  total: number
  entries: LexBrowseEntry[]
}

// ---- Genealogies / Maps / Timelines (Theographic) ----
export interface PersonRef {
  id: number
  name: string
}
export interface MappedPerson extends PersonRef {
  displayName: string
  aliases: string[]
  mappedPlaceCount: number
}
export interface PersonListItem {
  id: number
  name: string
  gender: string | null
  birthYear: number | null
  deathYear: number | null
  verseCount: number
}
export interface PersonDirectoryEntry extends PersonListItem {
  displayName: string
  aliases: string[]
  firstRef: string | null
}
export interface PeoplePage { people: PersonDirectoryEntry[]; total: number }
export interface FamilyChild extends PersonRef {
  father: PersonRef | null
  mother: PersonRef | null
  motherRefs: string[]
}
export type SiblingRelation = 'both' | 'halfFather' | 'halfMother' | 'father' | 'mother' | 'recorded'
export interface FamilySibling extends PersonRef {
  relation: SiblingRelation
}
export interface PersonDetail extends PersonListItem {
  mappedPlaceCount: number
  summary: string | null
  father: PersonRef | null
  mother: PersonRef | null
  spouses: PersonRef[]
  children: FamilyChild[]
  siblings: FamilySibling[]
  verses: string[] // "Book.ch.v"
}
export interface PlaceItem {
  id: number
  name: string
  lat: number | null
  lon: number | null
  aliases: string[]
  precision: string | null
  ambiguous: boolean
  identificationNote: string | null
  comment: string | null
  firstRef: string | null
  featureType: string | null
  verseCount: number
  startYear: number | null // earliest year this place appears active (derived; null = no signal)
  endYear: number | null
}
export interface EventItem {
  id: number
  title: string
  startYear: number | null
  endYear: number | null // derived from the source event duration (null = point event)
  participants: PersonRef[]
  places: PersonRef[]
  verses: string[]
}

// ---- Time-aware map regions (feat 1): a hand-authored, approximate kingdoms overlay ----
export interface MapRegion {
  name: string
  validFrom: number // signed year, negative = BC
  validTo: number
}

// ---- Cross-references (feat 6): Treasury of Scripture Knowledge ----
export interface CrossRef {
  ref: string // "Book.ch.v" of the start verse
  toVerseEnd: number | null // retained for existing consumers
  end: { book: string; chapter: number; verse: number; available: boolean } | null
  votes: number
}

// ---- Learn: vocabulary + grammar (feat 4) ----
export interface VocabItem {
  strongs: string
  language: 'greek' | 'hebrew'
  lemma: string
  translit: string | null
  gloss: string | null
  frequency: number
  testament: 'OT' | 'NT'
}
export interface GrammarExercise {
  prompt: string
  answer: string
}
/** A reading exercise: a real verse reference rendered live from the tagged Greek NT. */
export interface GrammarReading {
  ref: string // "Book.ch.v"
  note?: string
}
export interface GrammarLesson {
  id: number
  course: string
  chapterNo: number
  title: string
  bodyMd: string
  vocab: { lemma: string; gloss: string }[]
  readings: GrammarReading[]
  exercises: GrammarExercise[]
}

// ---- Update check (see src/main/updates.ts) ----
export interface UpdateInfo {
  current: string // the running version
  latest: string // the newest published release, without the "v"
  notes: string // release notes (Markdown, as written in CHANGELOG.md)
  releaseUrl: string
  downloadUrl: string // the installer for THIS platform, or the release page as a fallback
  assetName: string | null
  /** This copy can replace itself: download, then restart. Otherwise the reader runs the installer. */
  canInstall: boolean
  /** Replacing itself with this version was tried and didn't work. */
  installFailed: boolean
}
/** An update that is ready to restart into, or why it isn't. */
export type UpdateReady = { ok: true; version: string } | { ok: false; error: string }
export interface UpdatePrefs {
  checkOnLaunch: boolean
}
/** Where a finished download landed, or why it didn't. */
export type UpdateDownload = { ok: true; path: string } | { ok: false; error: string }
export interface UpdateProgress {
  received: number
  /** Total bytes, or 0 when the server doesn't say. */
  total: number
}
export interface UpdatesApi {
  /** Launch checks can return a remembered offer. A forced check rejects on failure and returns null when up to date. */
  check(force?: boolean): Promise<UpdateInfo | null>
  getPrefs(): Promise<UpdatePrefs>
  setPrefs(patch: Partial<UpdatePrefs>): Promise<UpdatePrefs>
  /** Stop offering this version until a newer one appears. */
  dismiss(version: string): Promise<void>
  /** Download the installer in the user's browser instead. */
  openDownload(url: string): Promise<void>
  /** Fetch the installer into the Downloads folder while the app keeps running. */
  download(url: string, assetName: string): Promise<UpdateDownload>
  /** Download the newest release and get it ready, while the app keeps running. */
  prepare(): Promise<UpdateReady>
  /** Save open notes, close, and reopen as the version made ready. */
  restart(): Promise<void>
  cancelDownload(): Promise<void>
  /** Show the finished download in the file manager. Only ever the file we just wrote. */
  revealDownload(): Promise<void>
  /** Subscribe to download progress; returns an unsubscribe function. */
  onProgress(cb: (p: UpdateProgress) => void): () => void
}

// ---- Notebook (feat 3): free-form Markdown notes saved to a local folder ----
export interface NotebookFile {
  name: string
  modified: number
}
export interface NotebookApi {
  create(name: string): Promise<NotebookFile>
  list(): Promise<NotebookFile[]>
  listDeleted?(): Promise<(NotebookFile & { id: string })[]>
  restoreDeleted?(id: string): Promise<NotebookFile>
  read(name: string): Promise<string>
  write(name: string, content: string): Promise<NotebookFile>
  recover(name: string, content: string): Promise<NotebookFile>
  onCheckpoint(flush: () => Promise<void>, resume: () => void): () => void
  rename(oldName: string, newName: string): Promise<void>
  delete(name: string): Promise<void>
  getFolder(): Promise<string>
  chooseFolder(): Promise<string>
  /** Open the notebook in its own movable window (same app). */
  openWindow(): Promise<void>
}

// ---- Bookmarks, history, spaced-repetition (v2 user data) ----
export interface Bookmark {
  id: number
  name: string
  book: string
  chapter: number
  verse: number
  note: string | null
  createdAt: number
}
export interface HistoryEntry {
  id: number
  book: string
  chapter: number
  verse: number | null
  visitedAt: number
}
export interface SrsCard {
  strongs: string
  language: string
  ease: number
  intervalDays: number
  dueAt: number
  reps: number
  lapses: number
  lastGrade: number | null
  updatedAt: number
}
export interface SrsStats {
  total: number
  due: number
  learned: number
}

/** The full API surface exposed on `window.api` via contextBridge. */
export interface BibleApi {
  version(): Promise<string>
  listTranslations(): Promise<Translation[]>
  listReadingChapters(edition: string, interlinear: boolean): Promise<ReadingChapter[]>
  listReadingVerses(ref: ChapterRef, interlinear: boolean): Promise<number[]>
  getChapter(ref: ChapterRef): Promise<ChapterContent>
  getComparisonVerse(ref: VerseRef): Promise<Verse | null>
  getStrongs(id: string): Promise<StrongsEntry | null>
  getSourceWordCoverage(id: string): Promise<SourceWordCoverage[]>
  browseLexicon(opts: LexBrowseOptions): Promise<LexBrowseResult>
  getWordFrequency(query: WordFrequencyQuery): Promise<WordFrequency>
  getWordFrequencyPassages(query: WordFrequencyPassageQuery): Promise<WordFrequencyVerse[]>
  getPeoplePage(query: string, limit: number, offset: number): Promise<PeoplePage>
  getPeople(query?: string, limit?: number): Promise<PersonListItem[]>
  getMappedPeople(): Promise<MappedPerson[]>
  getPerson(id: number): Promise<PersonDetail | null>
  getAncestry(id: number): Promise<PersonRef[]>
  getPlaces(): Promise<PlaceItem[]>
  getPassageContext(range: StudyRange): Promise<PassageContext>
  getPersonMap(personId: number): Promise<PersonMap | null>
  getPlaceVerses(id: number): Promise<string[]>
  getEvents(): Promise<EventItem[]>
  getMapLand(): Promise<string>
  getMapRegions(): Promise<string>
  getCrossReferences(book: string, chapter: number, verse: number): Promise<CrossRef[]>
  getVocab(language: 'greek' | 'hebrew', limit?: number, offset?: number): Promise<VocabItem[]>
  getGrammarLessons(): Promise<GrammarLesson[]>
  getGrammarLesson(id: number): Promise<GrammarLesson | null>
  getLexiconEntries(strongs: string): Promise<LexiconGroup[]>
  getLexiconByWord(word: string): Promise<string | null>
  getConcordance(strongs: string, opts?: ConcordanceOptions): Promise<ConcordanceResponse>
  listEditions(): Promise<Edition[]>
  getInterlinear(
    book: string,
    chapter: number,
    edition: string,
    translations?: string[],
    includeParses?: boolean
  ): Promise<InterlinearContent>
  getChapterApparatus(book: string, chapter: number): Promise<VerseVariant[]>
  getOriginalVerseReadings(ref: VerseRef): Promise<OriginalVerseReadings>
  search(query: SearchQuery): Promise<SearchResponse>

  listHighlights(ref: ChapterRef): Promise<Highlight[]>
  saveHighlight(input: HighlightInput): Promise<Highlight>
  deleteHighlight(id: number): Promise<void>

  listAnnotations(): Promise<{ notes: Note[]; highlights: Highlight[] }>
  listNotes(ref: { book: string; chapter: number }): Promise<Note[]>
  saveNote(input: NoteInput): Promise<Note>
  deleteNote(id: number): Promise<void>

  importTranslation(): Promise<ImportedTranslation | null>
  deleteImportedTranslation(id: string): Promise<void>

  // Bookmarks & reading history
  listBookmarks(): Promise<Bookmark[]>
  addBookmark(input: {
    name: string
    book: string
    chapter: number
    verse?: number
    note?: string
  }): Promise<Bookmark>
  deleteBookmark(id: number): Promise<void>
  addHistory(book: string, chapter: number, verse?: number): Promise<void>
  listHistory(limit?: number): Promise<HistoryEntry[]>

  // Learn: spaced repetition + progress
  listDueCards(language: string, limit?: number): Promise<SrsCard[]>
  reviewCard(strongs: string, language: string, grade: number): Promise<SrsCard>
  /** Lemmas that already have a card (studied at least once), due or not. */
  seenCards(language: string): Promise<string[]>
  srsStats(language: string): Promise<SrsStats>
  getLearnProgress(module: string): Promise<Record<string, string>>
  setLearnProgress(module: string, key: string, value: string): Promise<void>

  // Export notes & highlights to a Markdown file (returns the saved path, or null if cancelled)
  exportMarkdown(): Promise<string | null>
  studyProfile(): Promise<{ id: string; initialState: string | null }>
  createStudyBackup(readerState: string | null): Promise<string | null>
  restoreStudyBackup(readerState: string | null): Promise<{ recovery: string; folder: string } | null>
}
