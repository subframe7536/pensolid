import type { LoaderOutput } from '../source/loader'
import type { PageData } from '../source/types'

import type { StructuredData } from './types'

export type { StructuredData } from './types'

export interface SearchDocument {
  id: string
  type: 'page' | 'heading' | 'text'
  /** Page URL, used to group results. */
  page: string
  /** Page title. */
  title: string
  content: string
  /** Link target, with `#heading` for heading and text entries. */
  url: string
}

export interface SearchResult {
  id: string
  type: 'page' | 'heading' | 'text'
  url: string
  content: string
}

export interface SearchClient {
  search: (query: string) => Promise<Array<SearchResult>>
}

/** Flattens loader pages and their structured data into search documents. */
export function buildSearchDocuments(
  pages: ReadonlyArray<{
    url: string
    title: string
    description?: string
    structured?: StructuredData
  }>,
): Array<SearchDocument> {
  const docs: Array<SearchDocument> = []
  for (const page of pages) {
    const base = { page: page.url, title: page.title }
    docs.push({
      ...base,
      id: page.url,
      type: 'page',
      content: page.description ? `${page.title} ${page.description}` : page.title,
      url: page.url,
    })
    const headings = new Map(
      page.structured?.headings.map((heading) => [heading.id, heading.content]),
    )
    for (const heading of page.structured?.headings ?? []) {
      docs.push({
        ...base,
        id: `${page.url}#${heading.id}`,
        type: 'heading',
        content: heading.content,
        url: `${page.url}#${heading.id}`,
      })
    }
    page.structured?.contents.forEach((content, index) => {
      const url =
        content.heading && headings.has(content.heading)
          ? `${page.url}#${content.heading}`
          : page.url
      docs.push({
        ...base,
        id: `${page.url}:${index}`,
        type: 'text',
        content: content.content,
        url,
      })
    })
  }
  return docs
}

export interface StaticSearchOptions {
  /** Max results before grouping. @default 40 */
  limit?: number
}

/**
 * Client-side search over a static index, like Fumadocs' static search with
 * Orama. Documents and Orama load on the first query.
 */
export function createStaticSearch(
  load: () => Promise<Array<SearchDocument>>,
  options: StaticSearchOptions = {},
): SearchClient {
  let ready: Promise<(query: string) => Promise<Array<SearchResult>>> | undefined

  const init = async (): Promise<(query: string) => Promise<Array<SearchResult>>> => {
    const [{ create, insertMultiple, search }, documents] = await Promise.all([
      import('@orama/orama'),
      load(),
    ])
    const db = create({
      schema: { type: 'string', page: 'string', title: 'string', content: 'string', url: 'string' },
    })
    await insertMultiple(db, documents)
    const titles = new Map(documents.map((doc) => [doc.page, doc.title]))

    return async (query) => {
      const term = query.trim()
      if (!term) {
        return []
      }
      const result = await search(db, {
        term,
        properties: ['content', 'title'],
        boost: { title: 2 },
        tolerance: 1,
        limit: options.limit ?? 40,
      })
      // Group hits under their page, keeping the order of each page's best hit.
      const groups = new Map<string, Array<SearchResult>>()
      for (const hit of result.hits) {
        const doc = hit.document
        let group = groups.get(doc.page)
        if (!group) {
          group = [
            {
              id: doc.page,
              type: 'page',
              url: doc.page,
              content: titles.get(doc.page) ?? doc.title,
            },
          ]
          groups.set(doc.page, group)
        }
        if (doc.type !== 'page') {
          group.push({
            id: String(doc.id),
            type: doc.type === 'heading' ? 'heading' : 'text',
            url: doc.url,
            content: doc.content,
          })
        }
      }
      return [...groups.values()].flat()
    }
  }

  return {
    async search(query) {
      ready ??= init()
      return (await ready)(query)
    },
  }
}

/**
 * Static search for a `loader()` source. `load` returns structured data keyed
 * by page path, e.g. `() => import('pensolid:search').then((m) => m.docs)`.
 */
export function createSearchFromSource<P extends PageData>(
  source: Pick<LoaderOutput<P>, 'getPages'>,
  load: () => Promise<Record<string, StructuredData>>,
  options?: StaticSearchOptions,
): SearchClient {
  return createStaticSearch(async () => {
    const data = await load()
    return buildSearchDocuments(
      source.getPages().map((page) => ({
        url: page.url,
        title: page.data.title ?? page.slugs.at(-1) ?? page.url,
        description: page.data.description,
        structured: data[page.path],
      })),
    )
  }, options)
}
