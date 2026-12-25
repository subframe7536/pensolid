import type { Folder, Item, Root } from '../page-tree/types'

import { buildPageTree } from './page-tree-builder'
import { getSlugs, joinUrl, normalizePath } from './path'
import type { Meta, MetaData, Page, PageData, PageFile, Source } from './types'

export interface LoaderOptions<P extends PageData = PageData, M extends MetaData = MetaData> {
  /** URL prefix of every page, e.g. `/docs`. */
  baseUrl: string
  source: Source<P, M>
  /** Custom slug mapping. Defaults to the file path without extension, `(group)` folders and `index`. */
  slugs?: (file: PageFile<P>) => Array<string>
  /** Custom URL mapping. Defaults to `baseUrl` joined with the slugs. */
  url?: (slugs: Array<string>, baseUrl: string) => string
  /** Name of the page tree root. Defaults to the root `meta.json` title, then `Docs`. */
  rootName?: string
}

export interface LoaderOutput<P extends PageData = PageData, M extends MetaData = MetaData> {
  baseUrl: string
  pageTree: Root
  getPageTree: () => Root
  /** Finds a page by slugs; `[]` or `undefined` returns the index page. */
  getPage: (slugs?: Array<string>) => Page<P> | undefined
  getPages: () => Array<Page<P>>
  /** Finds a page by URL, ignoring a `#hash` suffix and a trailing slash. */
  getPageByHref: (href: string) => { page: Page<P>; hash?: string } | undefined
  getNodePage: (node: Item) => Page<P> | undefined
  getNodeMeta: (node: Folder) => Meta<M> | undefined
  /** Params for a `[...slug]` route, e.g. `[{ slug: ['guide', 'intro'] }]`. */
  generateParams: () => Array<{ slug: Array<string> }>
}

function slugKey(slugs: ReadonlyArray<string>): string {
  return slugs.join('/')
}

function trimHref(href: string): string {
  return href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href
}

export function loader<P extends PageData = PageData, M extends MetaData = MetaData>(
  options: LoaderOptions<P, M>,
): LoaderOutput<P, M> {
  const { baseUrl, source } = options
  const toUrl = options.url ?? ((slugs: Array<string>, base: string) => joinUrl(base, slugs))

  const pages: Array<Page<P>> = []
  const metas: Array<Meta<M>> = []
  const pageBySlugs = new Map<string, Page<P>>()
  const pageByPath = new Map<string, Page<P>>()
  const pageByUrl = new Map<string, Page<P>>()
  const metaByPath = new Map<string, Meta<M>>()

  for (const file of source.files) {
    const path = normalizePath(file.path)
    if (file.type === 'meta') {
      const meta: Meta<M> = { path, absolutePath: file.absolutePath, data: file.data }
      metas.push(meta)
      metaByPath.set(path, meta)
      continue
    }
    const slugs = file.slugs ?? options.slugs?.({ ...file, path }) ?? getSlugs(path)
    const key = slugKey(slugs)
    const existing = pageBySlugs.get(key)
    if (existing) {
      throw new Error(
        `[pensolid] Duplicate page slugs "/${key}" from "${existing.path}" and "${path}"`,
      )
    }
    const page: Page<P> = {
      path,
      absolutePath: file.absolutePath,
      slugs,
      url: toUrl(slugs, baseUrl),
      data: file.data,
    }
    pages.push(page)
    pageBySlugs.set(key, page)
    pageByPath.set(path, page)
    pageByUrl.set(trimHref(page.url), page)
  }

  const pageTree = buildPageTree({ name: options.rootName, pages, metas })

  return {
    baseUrl,
    pageTree,
    getPageTree: () => pageTree,
    getPage: (slugs = []) => pageBySlugs.get(slugKey(slugs.map((s) => decodeURI(s)))),
    getPages: () => pages,
    getPageByHref(href) {
      const hashIdx = href.indexOf('#')
      const url = trimHref(hashIdx === -1 ? href : href.slice(0, hashIdx))
      const page = pageByUrl.get(url)
      if (!page) {
        return undefined
      }
      return hashIdx === -1 ? { page } : { page, hash: href.slice(hashIdx + 1) }
    },
    getNodePage: (node) => (node.$ref ? pageByPath.get(node.$ref.file) : undefined),
    getNodeMeta: (node) => (node.$ref?.metaFile ? metaByPath.get(node.$ref.metaFile) : undefined),
    generateParams: () => pages.map((page) => ({ slug: page.slugs })),
  }
}
