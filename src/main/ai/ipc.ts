import { ipcMain, dialog, shell, BrowserWindow } from 'electron'
import { status, connect, disconnect, setModels } from './provider'
import { removeOldModels } from './oldModels'
import { answer } from './assistant'
import { importDocument, embedDocuments } from './documents'
import { listDocuments, setDocumentActive, deleteDocument } from './vectors'
import { indexStatus, buildBibleIndex } from './bibleIndex'
import type { AiConfig, ChatCitation, ChatMessage } from '../../shared/types'

// One AbortController per active conversation so `ai:stop` can cancel generation.
const chatControllers = new Map<string, AbortController>()

export function registerAiIpc(): void {
  ipcMain.handle('ai:status', () => status())

  // Documents added earlier get vectors from a newly chosen search model in the background.
  // They stay searchable by their words if that fails.
  const refreshDocuments = (): void => void embedDocuments().catch(() => undefined)
  ipcMain.handle('ai:connect', async (_e, address: string, apiKey?: string) => {
    const result = await connect(address, apiKey)
    if (!result.networkBlocked) refreshDocuments()
    return result
  })
  ipcMain.handle('ai:disconnect', () => {
    disconnect()
    return status()
  })
  ipcMain.handle('ai:setModels', async (_e, patch: Partial<AiConfig>) => {
    const models: Partial<AiConfig> = {}
    if (typeof patch.chatModel === 'string') models.chatModel = patch.chatModel.trim()
    if (typeof patch.embedModel === 'string') models.embedModel = patch.embedModel.trim()
    await setModels(models)
    if (models.embedModel) refreshDocuments()
    return status()
  })
  ipcMain.handle('ai:removeOldModels', () => {
    removeOldModels()
    return status()
  })
  ipcMain.handle('ai:openNetworkSettings', () =>
    shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork')
  )

  ipcMain.handle(
    'ai:chat',
    async (
      e,
      conversationId: string,
      messages: ChatMessage[],
      grounding: { translation: string } | null,
      extraContext: ChatCitation[] = [],
      activeContext?: string
    ) => {
      const send = (ev: unknown): void => {
        if (!e.sender.isDestroyed()) e.sender.send('ai:token', ev)
      }
      const controller = new AbortController()
      chatControllers.set(conversationId, controller)
      let text = ''
      let citations: ChatCitation[] = []
      try {
        for await (const part of answer(
          messages,
          grounding,
          extraContext,
          activeContext,
          controller.signal
        )) {
          if (part.citations) {
            citations = part.citations
            send({ citations })
          }
          if (part.token) {
            text += part.token
            send({ token: part.token })
          }
        }
        send({ done: true })
      } catch (err) {
        // A user-initiated Stop is a graceful end, not an error.
        if (controller.signal.aborted) send({ done: true })
        else send({ error: err instanceof Error ? err.message : String(err), done: true })
      } finally {
        chatControllers.delete(conversationId)
      }
      return { text, citations }
    }
  )

  // Stop an in-flight generation for a conversation.
  ipcMain.handle('ai:stop', (_e, conversationId: string) => {
    chatControllers.get(conversationId)?.abort()
  })

  // One-shot completion (no token streaming) — used by the Notebook's "ask AI to edit" so it
  // never interferes with the streaming chat transcript. Returns the full text.
  ipcMain.handle(
    'ai:complete',
    async (
      _e,
      messages: ChatMessage[],
      grounding: { translation: string } | null,
      activeContext?: string
    ) => {
      let text = ''
      try {
        for await (const part of answer(messages, grounding, [], activeContext)) {
          if (part.token) text += part.token
        }
      } catch (err) {
        return { text, error: err instanceof Error ? err.message : String(err) }
      }
      return { text }
    }
  )

  // ---- Documents (RAG) ----
  ipcMain.handle('ai:listDocuments', () => listDocuments())
  ipcMain.handle('ai:importDocument', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    const res = await dialog.showOpenDialog(win!, {
      title: 'Add a document for the assistant',
      properties: ['openFile'],
      filters: [
        { name: 'Documents', extensions: ['pdf', 'txt', 'md', 'markdown', 'csv', 'text'] },
        { name: 'All files', extensions: ['*'] }
      ]
    })
    if (res.canceled || !res.filePaths[0]) return null
    return importDocument(res.filePaths[0])
  })
  ipcMain.handle('ai:setDocumentActive', (_e, id: string, active: boolean) =>
    setDocumentActive(id, active)
  )
  ipcMain.handle('ai:deleteDocument', (_e, id: string) => deleteDocument(id))

  // Bible semantic index (hybrid retrieval)
  ipcMain.handle('ai:indexStatus', (_e, translation: string) => indexStatus(translation))
  ipcMain.handle('ai:buildBibleIndex', async (e, translation: string) => {
    await buildBibleIndex(translation, (s) => {
      if (!e.sender.isDestroyed()) e.sender.send('ai:indexProgress', s)
    })
  })
}
