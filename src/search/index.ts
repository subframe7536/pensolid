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

export interface SearchOptions {
  /** Current language, passed by the search dialog when `RootProvider` has `i18n`. */
  locale?: string
}

export interface SearchClient {
  search: (query: string, options?: SearchOptions) => Promise<Array<SearchResult>>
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

/**
 * Text an engine should index for a document. Only page entries carry the
 * page title, so a title match returns the page instead of every section.
 */
export function indexedFields(doc: SearchDocument): { title: string; content: string } {
  return { title: doc.type === 'page' ? doc.title : '', content: doc.content }
}

/**
 * Builds an index from the documents and returns a query function. The query
 * function returns matching documents, best match first. pensolid ships
 * `pensolid/search/orama` (default) and `pensolid/search/flexsearch`; any other
 * library works the same way.
 */
export type SearchEngine = (
  documents: Array<SearchDocument>,
) => Promise<(query: string, limit: number) => Promise<Array<SearchDocument>>>

export interface StaticSearchOptions {
  /**
   * Returns the index and query implementation. Called on the first query, so
   * a dynamic import keeps the engine out of the initial bundle:
   * `() => import('pensolid/search/flexsearch').then((m) => m.flexsearchEngine())`.
   *
   * @default () => import('pensolid/search/orama').then((m) => m.oramaEngine())
   */
  engine?: () => SearchEngine | Promise<SearchEngine>
  /** Max matches before grouping. @default 40 */
  limit?: number
}

/**
 * Groups matches under their page, keeping the order of each page's best
 * match. Every page gets a `page` entry, followed by its heading and text hits.
 */
export function groupResults(hits: ReadonlyArray<SearchDocument>): Array<SearchResult> {
  const groups = new Map<string, Array<SearchResult>>()
  for (const doc of hits) {
    let group = groups.get(doc.page)
    if (!group) {
      group = [{ id: doc.page, type: 'page', url: doc.page, content: doc.title }]
      groups.set(doc.page, group)
    }
    if (doc.type !== 'page') {
      group.push({ id: doc.id, type: doc.type, url: doc.url, content: doc.content })
    }
  }
  return [...groups.values()].flat()
}

async function defaultEngine(): Promise<SearchEngine> {
  const { oramaEngine } = await import('./orama')
  return oramaEngine()
}

/**
 * Client-side search over a static index, like Fumadocs' static search.
 * Documents and the engine load on the first query.
 */
export function createStaticSearch(
  load: () => Promise<Array<SearchDocument>>,
  options: StaticSearchOptions = {},
): SearchClient {
  let ready: Promise<(query: string, limit: number) => Promise<Array<SearchDocument>>> | undefined

  const init = async (): Promise<
    (query: string, limit: number) => Promise<Array<SearchDocument>>
  > => {
    const [engine, documents] = await Promise.all([(options.engine ?? defaultEngine)(), load()])
    return engine(documents)
  }

  return {
    async search(query) {
      const term = query.trim()
      if (!term) {
        return []
      }
      ready ??= init()
      const query_ = await ready
      return groupResults(await query_(term, options.limit ?? 40))
    },
  }
}

/**
 * Static search for a `loader()` source. `load` returns structured data keyed
 * by page path, e.g. `() => import('pensolid:search').then((m) => m.docs)`.
 * With i18n, each language gets its own index, built on its first query.
 */
export function createSearchFromSource<P extends PageData>(
  source: Pick<LoaderOutput<P>, 'getPages' | 'i18n'>,
  load: () => Promise<Record<string, StructuredData>>,
  options?: StaticSearchOptions,
): SearchClient {
  const clients = new Map<string | undefined, SearchClient>()
  const clientFor = (locale: string | undefined): SearchClient => {
    const language =
      source.i18n && locale && source.i18n.languages.includes(locale) ? locale : undefined
    let client = clients.get(language)
    if (!client) {
      client = createStaticSearch(async () => {
        const data = await load()
        return buildSearchDocuments(
          source.getPages(language).map((page) => ({
            url: page.url,
            title: page.data.title ?? page.slugs.at(-1) ?? page.url,
            description: page.data.description,
            structured: data[page.sourcePath] ?? data[page.path],
          })),
        )
      }, options)
      clients.set(language, client)
    }
    return client
  }
  return {
    search: (query, searchOptions) => clientFor(searchOptions?.locale).search(query),
  }
}

/**
 * Moves structured data under `dir`, matching `prefixSource()` so a mounted
 * collection keeps its search data: `{ ...m.docs, ...prefixSearchData(m.remote, 'api') }`.
 */
export function prefixSearchData(
  data: Record<string, StructuredData>,
  dir: string,
): Record<string, StructuredData> {
  const prefix = dir.replaceAll(/^\/+|\/+$/g, '')
  return Object.fromEntries(
    Object.entries(data).map(([path, value]) => [`${prefix}/${path}`, value]),
  )
}
