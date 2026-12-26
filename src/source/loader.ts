import type { Folder, Item, Root } from '../page-tree/types'

import { hasLocalePrefix, parseLanguage } from './i18n'
import type { I18nConfig } from './i18n'
import { buildPageTree } from './page-tree-builder'
import { getSlugs, joinUrl, normalizePath } from './path'
import type { Meta, MetaData, Page, PageData, PageFile, Source } from './types'

export interface LoaderOptions<P extends PageData = PageData, M extends MetaData = MetaData> {
  /** URL prefix of every page, e.g. `/docs`. */
  baseUrl: string
  source: Source<P, M>
  /** Custom slug mapping. Defaults to the file path without extension, `(group)` folders and `index`. */
  slugs?: (file: PageFile<P>) => Array<string>
  /**
   * Custom URL mapping. Defaults to `baseUrl` joined with the slugs, with a
   * `/lang` prefix following `i18n.hideLocale`.
   */
  url?: (slugs: Array<string>, language: string | undefined, baseUrl: string) => string
  /** Name of the page tree root. Defaults to the root `meta.json` title, then `Docs`. */
  rootName?: string
  /** Multi-language content, like `i18n` in Fumadocs' `loader()`. */
  i18n?: I18nConfig
}

export interface LanguageEntry<P extends PageData = PageData> {
  language: string
  pages: Array<Page<P>>
}

export interface LoaderOutput<P extends PageData = PageData, M extends MetaData = MetaData> {
  baseUrl: string
  i18n?: I18nConfig
  /** Page tree of the default language. */
  pageTree: Root
  getPageTree: (language?: string) => Root
  /** Finds a page by slugs; `[]` or `undefined` returns the index page. */
  getPage: (slugs?: Array<string>, language?: string) => Page<P> | undefined
  getPages: (language?: string) => Array<Page<P>>
  /** Every language with its pages (just the default one without i18n). */
  getLanguages: () => Array<LanguageEntry<P>>
  /** Finds a page by URL in any language, ignoring a `#hash` suffix and a trailing slash. */
  getPageByHref: (href: string) => { page: Page<P>; hash?: string } | undefined
  getNodePage: (node: Item, language?: string) => Page<P> | undefined
  getNodeMeta: (node: Folder, language?: string) => Meta<M> | undefined
  /** Params for a `[...slug]` route, e.g. `[{ slug: ['guide', 'intro'], lang: 'en' }]`. */
  generateParams: () => Array<{ slug: Array<string>; lang?: string }>
}

interface LanguageStore<P extends PageData, M extends MetaData> {
  pages: Array<Page<P>>
  metas: Array<Meta<M>>
  bySlugs: Map<string, Page<P>>
  byPath: Map<string, Page<P>>
  metaByPath: Map<string, Meta<M>>
  tree?: Root
}

const DEFAULT = '\0default'

function slugKey(slugs: ReadonlyArray<string>): string {
  return slugs.join('/')
}

function trimHref(href: string): string {
  return href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href
}

export function loader<P extends PageData = PageData, M extends MetaData = MetaData>(
  options: LoaderOptions<P, M>,
): LoaderOutput<P, M> {
  const { baseUrl, source, i18n } = options
  const defaultLanguage = i18n?.defaultLanguage ?? DEFAULT
  const languages = i18n ? [...i18n.languages] : [DEFAULT]
  const toUrl =
    options.url ??
    ((slugs: Array<string>, language: string | undefined) =>
      joinUrl(
        i18n && language && hasLocalePrefix(language, i18n) ? `${language}/${baseUrl}` : baseUrl,
        slugs,
      ))

  // Files grouped by language, keyed by their language-free path.
  const pageFiles = new Map<string, Map<string, { file: PageFile<P>; sourcePath: string }>>()
  const metaFiles = new Map<string, Map<string, { path: string; absolutePath?: string; data: M }>>()
  for (const language of languages) {
    pageFiles.set(language, new Map())
    metaFiles.set(language, new Map())
  }

  for (const file of source.files) {
    const normalized = normalizePath(file.path)
    const parsed = i18n ? parseLanguage(normalized, i18n) : { path: normalized }
    const language = parsed.language ?? defaultLanguage
    if (file.type === 'meta') {
      metaFiles
        .get(language)
        ?.set(parsed.path, { path: parsed.path, absolutePath: file.absolutePath, data: file.data })
    } else {
      pageFiles
        .get(language)
        ?.set(parsed.path, { file: { ...file, path: parsed.path }, sourcePath: normalized })
    }
  }

  const fallback = i18n?.fallback ?? true
  const stores = new Map<string, LanguageStore<P, M>>()
  const byUrl = new Map<string, Page<P>>()

  for (const language of languages) {
    const store: LanguageStore<P, M> = {
      pages: [],
      metas: [],
      bySlugs: new Map(),
      byPath: new Map(),
      metaByPath: new Map(),
    }
    const files = new Map(
      fallback && language !== defaultLanguage ? pageFiles.get(defaultLanguage) : [],
    )
    for (const [path, file] of pageFiles.get(language)!) {
      files.set(path, file)
    }
    const metas = new Map(
      fallback && language !== defaultLanguage ? metaFiles.get(defaultLanguage) : [],
    )
    for (const [path, meta] of metaFiles.get(language)!) {
      metas.set(path, meta)
    }

    const locale = i18n ? language : undefined
    for (const [path, { file, sourcePath }] of files) {
      const slugs = file.slugs ?? options.slugs?.(file) ?? getSlugs(path)
      const key = slugKey(slugs)
      const existing = store.bySlugs.get(key)
      if (existing) {
        throw new Error(
          `[pensolid] Duplicate page slugs "/${key}" from "${existing.path}" and "${path}"`,
        )
      }
      const page: Page<P> = {
        path,
        sourcePath,
        absolutePath: file.absolutePath,
        slugs,
        url: toUrl(slugs, locale, baseUrl),
        data: file.data,
      }
      if (locale) {
        page.locale = locale
      }
      store.pages.push(page)
      store.bySlugs.set(key, page)
      store.byPath.set(path, page)
      byUrl.set(trimHref(page.url), page)
    }
    for (const [path, meta] of metas) {
      const entry: Meta<M> = { path, absolutePath: meta.absolutePath, data: meta.data }
      store.metas.push(entry)
      store.metaByPath.set(path, entry)
    }
    stores.set(language, store)
  }

  const storeOf = (language?: string): LanguageStore<P, M> =>
    stores.get(language ?? defaultLanguage) ?? stores.get(defaultLanguage)!

  const treeOf = (language?: string): Root => {
    const store = storeOf(language)
    store.tree ??= buildPageTree({ name: options.rootName, pages: store.pages, metas: store.metas })
    return store.tree
  }

  return {
    baseUrl,
    i18n,
    get pageTree() {
      return treeOf()
    },
    getPageTree: treeOf,
    getPage: (slugs, language) =>
      storeOf(language).bySlugs.get(slugKey((slugs ?? []).map((s) => decodeURI(s)))),
    getPages: (language) => storeOf(language).pages,
    getLanguages: () =>
      languages.map((language) => ({
        language: i18n ? language : 'default',
        pages: storeOf(language).pages,
      })),
    getPageByHref(href) {
      const hashIdx = href.indexOf('#')
      const page = byUrl.get(trimHref(hashIdx === -1 ? href : href.slice(0, hashIdx)))
      if (!page) {
        return undefined
      }
      return hashIdx === -1 ? { page } : { page, hash: href.slice(hashIdx + 1) }
    },
    getNodePage: (node, language) =>
      node.$ref ? storeOf(language).byPath.get(node.$ref.file) : undefined,
    getNodeMeta: (node, language) =>
      node.$ref?.metaFile ? storeOf(language).metaByPath.get(node.$ref.metaFile) : undefined,
    generateParams: () =>
      languages.flatMap((language) =>
        storeOf(language).pages.map((page) =>
          i18n ? { slug: page.slugs, lang: language } : { slug: page.slugs },
        ),
      ),
  }
}
