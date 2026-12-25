import { create, insertMultiple, search } from '@orama/orama'

import { indexedFields } from './index'
import type { SearchDocument, SearchEngine } from './index'

export interface OramaEngineOptions {
  /** Typo tolerance (edit distance). @default 1 */
  tolerance?: number
  /** Field boosts. @default { title: 2 } */
  boost?: { title?: number; content?: number }
}

/** Orama engine for `createStaticSearch()`, the default. */
export function oramaEngine(options: OramaEngineOptions = {}): SearchEngine {
  return async (documents) => {
    const db = create({
      schema: { title: 'string', content: 'string' },
    })
    await insertMultiple(
      db,
      documents.map((doc) => ({ id: doc.id, ...indexedFields(doc) })),
    )
    const byId = new Map(documents.map((doc) => [doc.id, doc]))

    return async (term, limit) => {
      const result = await search(db, {
        term,
        properties: ['content', 'title'],
        boost: options.boost ?? { title: 2 },
        tolerance: options.tolerance ?? 1,
        limit,
      })
      return result.hits
        .map((hit) => byId.get(String(hit.document.id)))
        .filter((doc): doc is SearchDocument => doc !== undefined)
    }
  }
}
