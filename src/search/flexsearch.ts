import { Document } from 'flexsearch'
import type { DocumentOptions } from 'flexsearch'

import { indexedFields } from './index'
import type { SearchDocument, SearchEngine } from './index'

export interface FlexSearchEngineOptions {
  /**
   * FlexSearch tokenizer. `forward` matches word prefixes, `full` matches any
   * substring (bigger index). @default 'forward'
   */
  tokenize?: 'strict' | 'forward' | 'reverse' | 'full'
  /** Extra FlexSearch `Document` options, e.g. `encoder` for non-Latin text. */
  options?: Omit<DocumentOptions, 'document' | 'tokenize'>
}

/** FlexSearch engine for `createStaticSearch()`. Needs the `flexsearch` package. */
export function flexsearchEngine(options: FlexSearchEngineOptions = {}): SearchEngine {
  return async (documents) => {
    const index = new Document({
      ...options.options,
      tokenize: options.tokenize ?? 'forward',
      document: { id: 'id', index: ['title', 'content'] },
    })
    for (const doc of documents) {
      index.add({ id: doc.id, ...indexedFields(doc) })
    }
    const byId = new Map(documents.map((doc) => [doc.id, doc]))

    return async (term, limit) => {
      const fields = await index.searchAsync(term, { limit, index: ['content', 'title'] })
      // Content matches first (they point at sections), then title-only matches.
      const ids = new Set<string>()
      for (const field of fields) {
        for (const id of field.result) {
          ids.add(String(id))
        }
      }
      return [...ids]
        .slice(0, limit)
        .map((id) => byId.get(id))
        .filter((doc): doc is SearchDocument => doc !== undefined)
    }
  }
}
