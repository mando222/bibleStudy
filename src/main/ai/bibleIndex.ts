import { allVerses, verseCount } from '../db/bible'
import { embedDocuments } from './documents'
import { embed, embedModelId } from './provider'
import {
  addBibleVerses,
  indexedVerseKeys,
  indexedCount,
  bibleIndexStale
} from './vectors'
import type { AiIndexStatus } from '../../shared/types'

let building = false

export function indexStatus(translation: string): AiIndexStatus {
  return {
    bibleIndexed: indexedCount(translation),
    bibleTotal: verseCount(translation),
    building,
    stale: bibleIndexStale(translation)
  }
}

/** Embed all verses of a translation (resumable) so the Bible can be searched semantically. */
export async function buildBibleIndex(
  translation: string,
  onProgress: (s: AiIndexStatus) => void
): Promise<void> {
  if (building) return
  building = true
  try {
    // Discards an index another search model built, and brings added documents over to this one.
    await embedDocuments(true)
    const model = embedModelId()
    const verses = allVerses(translation)
    const done = indexedVerseKeys(translation)
    const todo = verses.filter((v) => !done.has(`${v.book}:${v.chapter}:${v.verse}`))
    const BATCH = 64
    let indexed = done.size
    onProgress({ bibleIndexed: indexed, bibleTotal: verses.length, building: true })
    for (let i = 0; i < todo.length; i += BATCH) {
      const batch = todo.slice(i, i + BATCH)
      const vecs = await embed(batch.map((v) => v.text), 'document')
      if (embedModelId() !== model) throw new Error('The search model changed. Start again.')
      // embed() returns [] when no provider/model is available. Counting that as progress used to
      // march the bar to 100% while storing nothing; stop and say so instead.
      if (vecs.length !== batch.length) {
        const error =
          'Choose a search model in the assistant’s server settings, then build the index again.'
        onProgress({ bibleIndexed: indexed, bibleTotal: verses.length, building: false, error })
        throw new Error(error)
      }
      addBibleVerses(
        translation,
        batch.map((v, j) => ({ ...v, embedding: vecs[j] }))
      )
      indexed += batch.length
      onProgress({ bibleIndexed: indexed, bibleTotal: verses.length, building: true })
    }
    // Report what was actually stored, not what we hoped to store.
    onProgress({ bibleIndexed: indexedCount(translation), bibleTotal: verses.length, building: false })
  } finally {
    building = false
  }
}
