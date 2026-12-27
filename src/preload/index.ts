import { contextBridge, ipcRenderer } from 'electron'
import type { AiApi, BibleApi, NotebookApi, UpdateProgress, UpdatesApi } from '../shared/types'

const api: BibleApi = {
  version: () => ipcRenderer.invoke('app:version'),
  listTranslations: () => ipcRenderer.invoke('bible:listTranslations'),
  listReadingChapters: (edition, interlinear) => ipcRenderer.invoke('bible:listReadingChapters', edition, interlinear),
  listReadingVerses: (ref, interlinear) => ipcRenderer.invoke('bible:listReadingVerses', ref, interlinear),
  getChapter: (ref) => ipcRenderer.invoke('bible:getChapter', ref),
  getComparisonVerse: (ref) => ipcRenderer.invoke('bible:getComparisonVerse', ref),
  getStrongs: (id) => ipcRenderer.invoke('bible:getStrongs', id),
  getSourceWordCoverage: (id) => ipcRenderer.invoke('bible:getSourceWordCoverage', id),
  browseLexicon: (opts) => ipcRenderer.invoke('bible:browseLexicon', opts),
  getWordFrequency: (query) => ipcRenderer.invoke('bible:getWordFrequency', query),
  getWordFrequencyPassages: (query) => ipcRenderer.invoke('bible:getWordFrequencyPassages', query),
  getPeoplePage: (query, limit, offset) => ipcRenderer.invoke('bible:getPeoplePage', query, limit, offset),
  getPeople: (query, limit) => ipcRenderer.invoke('bible:getPeople', query, limit),
  getPerson: (id) => ipcRenderer.invoke('bible:getPerson', id),
  getAncestry: (id) => ipcRenderer.invoke('bible:getAncestry', id),
  getPlaces: () => ipcRenderer.invoke('bible:getPlaces'),
  getPassageContext: range => ipcRenderer.invoke('bible:getPassageContext', range),
  getPersonMap: id => ipcRenderer.invoke('bible:getPersonMap', id),
  getMappedPeople: () => ipcRenderer.invoke('bible:getMappedPeople'),
  getPlaceVerses: (id) => ipcRenderer.invoke('bible:getPlaceVerses', id),
  getEvents: () => ipcRenderer.invoke('bible:getEvents'),
  getMapLand: () => ipcRenderer.invoke('bible:getMapLand'),
  getMapRegions: () => ipcRenderer.invoke('bible:getMapRegions'),
  getCrossReferences: (book, chapter, verse) =>
    ipcRenderer.invoke('bible:getCrossReferences', book, chapter, verse),
  getVocab: (language, limit, offset) =>
    ipcRenderer.invoke('bible:getVocab', language, limit, offset),
  getGrammarLessons: () => ipcRenderer.invoke('bible:getGrammarLessons'),
  getGrammarLesson: (id) => ipcRenderer.invoke('bible:getGrammarLesson', id),
  getLexiconEntries: (strongs) => ipcRenderer.invoke('bible:getLexiconEntries', strongs),
  getLexiconByWord: (word) => ipcRenderer.invoke('bible:getLexiconByWord', word),
  getConcordance: (strongs, opts) => ipcRenderer.invoke('bible:getConcordance', strongs, opts),
  listEditions: () => ipcRenderer.invoke('bible:listEditions'),
  getInterlinear: (book, chapter, edition, translations, includeParses) =>
    ipcRenderer.invoke('bible:getInterlinear', book, chapter, edition, translations, includeParses),
  getOriginalVerseReadings: ref => ipcRenderer.invoke('bible:getOriginalVerseReadings', ref),
  getChapterApparatus: (book, chapter) =>
    ipcRenderer.invoke('bible:getChapterApparatus', book, chapter),
  search: (query) => ipcRenderer.invoke('bible:search', query),

  listHighlights: (ref) => ipcRenderer.invoke('user:listHighlights', ref),
  saveHighlight: (input) => ipcRenderer.invoke('user:saveHighlight', input),
  deleteHighlight: (id) => ipcRenderer.invoke('user:deleteHighlight', id),

  listAnnotations: () => ipcRenderer.invoke('user:listAnnotations'),
  listNotes: (ref) => ipcRenderer.invoke('user:listNotes', ref),
  saveNote: (input) => ipcRenderer.invoke('user:saveNote', input),
  deleteNote: (id) => ipcRenderer.invoke('user:deleteNote', id),

  importTranslation: () => ipcRenderer.invoke('user:importTranslation'),
  deleteImportedTranslation: (id) => ipcRenderer.invoke('user:deleteImportedTranslation', id),

  listBookmarks: () => ipcRenderer.invoke('user:listBookmarks'),
  addBookmark: (input) => ipcRenderer.invoke('user:addBookmark', input),
  deleteBookmark: (id) => ipcRenderer.invoke('user:deleteBookmark', id),
  addHistory: (book, chapter, verse) =>
    ipcRenderer.invoke('user:addHistory', book, chapter, verse),
  listHistory: (limit) => ipcRenderer.invoke('user:listHistory', limit),

  listDueCards: (language, limit) => ipcRenderer.invoke('user:listDueCards', language, limit),
  reviewCard: (strongs, language, grade) =>
    ipcRenderer.invoke('user:reviewCard', strongs, language, grade),
  seenCards: (language) => ipcRenderer.invoke('user:seenCards', language),
  srsStats: (language) => ipcRenderer.invoke('user:srsStats', language),
  getLearnProgress: (module) => ipcRenderer.invoke('user:getLearnProgress', module),
  setLearnProgress: (module, key, value) =>
    ipcRenderer.invoke('user:setLearnProgress', module, key, value),

  exportMarkdown: () => ipcRenderer.invoke('user:exportMarkdown'),
  studyProfile: () => ipcRenderer.invoke('backup:profile'),
  createStudyBackup: (readerState) => ipcRenderer.invoke('backup:create', readerState),
  restoreStudyBackup: (readerState) => ipcRenderer.invoke('backup:restore', readerState)
}

/** Show the assistant's own message, without the text Electron puts in front of it. */
const aiCall = (channel: string, ...args: unknown[]): Promise<any> => // eslint-disable-line @typescript-eslint/no-explicit-any
  ipcRenderer.invoke(channel, ...args).catch((e: Error) => {
    throw new Error(e.message.replace(/^Error invoking remote method '[^']+': (?:\w*Error: )?/, ''))
  })

const ai: AiApi = {
  status: () => ipcRenderer.invoke('ai:status'),
  connect: (address, apiKey) => aiCall('ai:connect', address, apiKey),
  disconnect: () => aiCall('ai:disconnect'),
  setModels: (patch) => aiCall('ai:setModels', patch),
  removeOldModels: () => aiCall('ai:removeOldModels'),
  openNetworkSettings: () => ipcRenderer.invoke('ai:openNetworkSettings'),
  chat: (conversationId, messages, grounding, extraContext, activeContext) =>
    ipcRenderer.invoke('ai:chat', conversationId, messages, grounding, extraContext, activeContext),
  stop: (conversationId) => ipcRenderer.invoke('ai:stop', conversationId),
  complete: (messages, grounding, activeContext) =>
    ipcRenderer.invoke('ai:complete', messages, grounding, activeContext),
  onToken: (cb) => {
    const listener = (_e: unknown, ev: Parameters<typeof cb>[0]): void => cb(ev)
    ipcRenderer.on('ai:token', listener)
    return () => ipcRenderer.removeListener('ai:token', listener)
  },
  listDocuments: () => ipcRenderer.invoke('ai:listDocuments'),
  importDocument: () => aiCall('ai:importDocument'),
  setDocumentActive: (id, active) => ipcRenderer.invoke('ai:setDocumentActive', id, active),
  deleteDocument: (id) => ipcRenderer.invoke('ai:deleteDocument', id),
  indexStatus: (translation) => ipcRenderer.invoke('ai:indexStatus', translation),
  buildBibleIndex: (translation) => aiCall('ai:buildBibleIndex', translation),
  onIndexProgress: (cb) => {
    const listener = (_e: unknown, s: Parameters<typeof cb>[0]): void => cb(s)
    ipcRenderer.on('ai:indexProgress', listener)
    return () => ipcRenderer.removeListener('ai:indexProgress', listener)
  }
}

const notebook: NotebookApi = {
  create: (name) => ipcRenderer.invoke('notebook:create', name),
  list: () => ipcRenderer.invoke('notebook:list'),
  read: (name) => ipcRenderer.invoke('notebook:read', name),
  write: (name, content) => ipcRenderer.invoke('notebook:write', name, content),
  recover: (name, content) => ipcRenderer.invoke('notebook:recover', name, content),
  onCheckpoint: (flush, resume) => {
    const save = async (_event: unknown, id: string): Promise<void> => {
      try {
        await flush()
        ipcRenderer.send('backup:ready', id, null)
      } catch (err) {
        ipcRenderer.send('backup:ready', id, err instanceof Error ? err.message : String(err))
      }
    }
    ipcRenderer.on('backup:checkpoint', save)
    ipcRenderer.on('backup:resume', resume)
    return () => {
      ipcRenderer.removeListener('backup:checkpoint', save)
      ipcRenderer.removeListener('backup:resume', resume)
    }
  },
  rename: (oldName, newName) => ipcRenderer.invoke('notebook:rename', oldName, newName),
  delete: (name) => ipcRenderer.invoke('notebook:delete', name),
  getFolder: () => ipcRenderer.invoke('notebook:getFolder'),
  chooseFolder: () => ipcRenderer.invoke('notebook:chooseFolder'),
  openWindow: () => ipcRenderer.invoke('notebook:openWindow')
}

const updates: UpdatesApi = {
  check: (force) => ipcRenderer.invoke('updates:check', force),
  getPrefs: () => ipcRenderer.invoke('updates:getPrefs'),
  setPrefs: (patch) => ipcRenderer.invoke('updates:setPrefs', patch),
  dismiss: (version) => ipcRenderer.invoke('updates:dismiss', version),
  openDownload: (url) => ipcRenderer.invoke('updates:openDownload', url),
  download: (url, assetName) => ipcRenderer.invoke('updates:download', url, assetName),
  prepare: () => ipcRenderer.invoke('updates:prepare'),
  restart: () => ipcRenderer.invoke('updates:restart'),
  cancelDownload: () => ipcRenderer.invoke('updates:cancelDownload'),
  revealDownload: () => ipcRenderer.invoke('updates:revealDownload'),
  onProgress: (cb) => {
    const listener = (_e: unknown, p: UpdateProgress): void => cb(p)
    ipcRenderer.on('updates:progress', listener)
    return () => ipcRenderer.removeListener('updates:progress', listener)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
    contextBridge.exposeInMainWorld('ai', ai)
    contextBridge.exposeInMainWorld('notebook', notebook)
    contextBridge.exposeInMainWorld('updates', updates)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (fallback when contextIsolation is disabled)
  window.api = api
  // @ts-ignore
  window.ai = ai
  // @ts-ignore
  window.notebook = notebook
  // @ts-ignore
  window.updates = updates
}

export type PreloadApi = BibleApi
export type PreloadAi = AiApi
export type PreloadNotebook = NotebookApi
export type PreloadUpdates = UpdatesApi
