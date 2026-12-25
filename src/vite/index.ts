import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

import path from 'pathe'
import { sitemap } from 'prerender-crawler'
import { fileRouter } from 'solid-file-router/plugin'
import type { FileRouterPluginOption, MdxOptions } from 'solid-file-router/plugin'
import { runnerImport } from 'vite'
import type { Plugin, PluginOption, ViteDevServer } from 'vite'

import { defineDocs } from '../config'
import type {
  CollectionDefinition,
  PensolidConfig,
  PensolidMdxOptions,
  RemoteDocsDefinition,
} from '../config'
import { createMdxOptions } from '../mdx-plugins'
import { flattenTree } from '../page-tree/utils'
import { loader } from '../source/loader'

import {
  REMOTE_PREFIX,
  remoteSearchData,
  scanRemoteCollection,
  renderCollectionsModule,
  renderCollectionsTypes,
  renderSearchModule,
  scanCollection,
  scanSearchData,
} from './collections'
import type { RemoteScan } from './collections'
import {
  buildLlms,
  markdownFileName,
  ogFileName,
  ogImageSvg,
  pageMarkdown,
  stripFrontmatter,
} from './extras'
import type { ExtraPage, LlmsOptions, OgOptions } from './extras'
import { importOptional } from './optional'

export { defineConfig, defineDocs, defineRemoteDocs } from '../config'
export type {
  DocsCollectionConfig,
  CollectionDefinition,
  DocsCollectionDefinition,
  RemoteDocsConfig,
  RemoteDocsDefinition,
  RemoteFile,
  PensolidConfig,
  PensolidMdxOptions,
} from '../config'

export interface PensolidOptions {
  /**
   * Project root used to find the config file and resolve paths. Match Vite's
   * `root` when it differs from the working directory.
   *
   * @default process.cwd()
   */
  root?: string
  /**
   * Config file exporting `defineDocs()` collections (named exports) and an
   * optional `defineConfig()` default export, like Fumadocs' `source.config.ts`.
   * Ignored when the file does not exist.
   *
   * @default 'source.config.ts'
   */
  configPath?: string
  /** Inline collections, used when there is no config file. */
  collections?: Record<string, CollectionDefinition>
  /** Inline MDX options, merged under the config file's `mdxOptions`. */
  mdxOptions?: PensolidMdxOptions
  /**
   * Generated type declarations for `pensolid:collections`. `false` disables
   * generation.
   *
   * @default 'src/collections.d.ts'
   */
  types?: string | false
  /**
   * Options passed to `fileRouter()` from `solid-file-router/plugin`. MDX is
   * always enabled; `mdx` options (raw Satteri plugins, headings, ...) are
   * merged with pensolid's.
   */
  router?: Omit<FileRouterPluginOption, 'mdx'> & { mdx?: MdxOptions }
  /**
   * `imagePlugin({ local })` options from `@solidjs/image/vite`, added when
   * `@solidjs/image` is installed. `false` disables local image processing.
   *
   * @default { sizes: [640, 960, 1280], output: ['webp', 'jpeg'] }
   */
  image?: false | Record<string, unknown>
  /**
   * Writes `/llms.txt`, `/llms-full.txt` and a Markdown copy of every page
   * (`/docs/guide.md`) for LLMs. Uses the default language.
   */
  llms?: boolean | (LlmsOptions & ExtrasTarget)
  /**
   * Writes a 1200×630 Open Graph image per page to `/og/<url>.png` (see
   * `getOgImageUrl()`). Needs `sharp`.
   */
  og?: boolean | (OgOptions & ExtrasTarget)
  /**
   * Writes `sitemap.xml` from the prerendered pages. `hostname` may carry the
   * site base, e.g. `https://user.github.io/repo/`.
   */
  sitemap?: { hostname: string; filename?: string }
}

export interface ExtrasTarget {
  /** Collection to read. @default 'docs' */
  collection?: string
  /** Same `baseUrl` as the collection's `loader()`. @default '/docs' */
  baseUrl?: string
}

/** Runs an async dev middleware and falls through to `next` when it did not respond. */
async function handle(
  send: () => Promise<boolean>,
  next: (error?: unknown) => void,
): Promise<void> {
  let result: { handled: boolean } | { error: unknown }
  try {
    result = { handled: await send() }
  } catch (error) {
    result = { error }
  }
  if ('error' in result) {
    next(result.error)
  } else if (!result.handled) {
    next()
  }
}

const VIRTUAL_ID = 'pensolid:collections'
const RESOLVED_ID = `\0${VIRTUAL_ID}`
const SEARCH_ID = 'pensolid:search'
const RESOLVED_SEARCH_ID = `\0${SEARCH_ID}`
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/

function isCollection(value: unknown): value is CollectionDefinition {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    (value.type === 'docs' || value.type === 'remote')
  )
}

interface LoadedConfig {
  file?: string
  collections: Record<string, CollectionDefinition>
  config: PensolidConfig
}

async function loadConfig(options: PensolidOptions, root: string): Promise<LoadedConfig> {
  const file = path.resolve(root, options.configPath ?? 'source.config.ts')
  if (!existsSync(file)) {
    return {
      collections: options.collections ?? { docs: defineDocs({ dir: 'content/docs' }) },
      config: {},
    }
  }
  const { module } = await runnerImport<Record<string, unknown>>(file, { root, configFile: false })
  const collections: Record<string, CollectionDefinition> = {}
  for (const [name, value] of Object.entries(module)) {
    if (isCollection(value)) {
      collections[name] = value
    }
  }
  const config = (module.default ?? {}) as PensolidConfig
  return { file, collections, config }
}

function collectionsPlugin(options: PensolidOptions, loaded: LoadedConfig, root: string): Plugin {
  const { collections } = loaded
  for (const name of Object.keys(collections)) {
    if (!IDENTIFIER.test(name)) {
      throw new Error(`[pensolid] Collection name "${name}" must be a valid JS identifier`)
    }
  }

  let server: ViteDevServer | undefined
  let cached: string | undefined
  let cachedSearch: string | undefined

  // Remote collections are fetched once per build or dev server start.
  const remotes = new Map<string, Promise<RemoteScan>>()
  const remoteContents = new Map<string, string>()
  const fetchRemote = (name: string, collection: RemoteDocsDefinition): Promise<RemoteScan> => {
    let scan = remotes.get(name)
    if (!scan) {
      scan = scanRemoteCollection(name, collection).then((result) => {
        for (const [id, content] of result.contents) {
          remoteContents.set(id, content)
        }
        return result
      })
      remotes.set(name, scan)
    }
    return scan
  }

  async function generate(): Promise<string> {
    const entries = await Promise.all(
      Object.entries(collections).map(
        async ([name, collection]) =>
          [
            name,
            collection.type === 'remote'
              ? (await fetchRemote(name, collection)).files
              : await scanCollection(root, collection, {
                  lastModifiedTime: loaded.config.lastModifiedTime,
                }),
          ] as const,
      ),
    )
    return renderCollectionsModule(Object.fromEntries(entries))
  }

  async function generateSearch(): Promise<string> {
    const slugify =
      typeof options.router?.mdx?.headings === 'object'
        ? options.router.mdx.headings.slugify
        : undefined
    const entries = await Promise.all(
      Object.entries(collections).map(
        async ([name, collection]) =>
          [
            name,
            collection.type === 'remote'
              ? remoteSearchData(await fetchRemote(name, collection), slugify)
              : await scanSearchData(root, collection, slugify),
          ] as const,
      ),
    )
    return renderSearchModule(Object.fromEntries(entries))
  }

  async function writeTypes(): Promise<void> {
    if (options.types === false) {
      return
    }
    const file = path.resolve(root, options.types ?? 'src/collections.d.ts')
    let configImport: string | undefined
    if (loaded.file) {
      const relative = path.relative(path.dirname(file), loaded.file).replace(/\.[cm]?[jt]s$/, '')
      configImport = relative.startsWith('.') ? relative : `./${relative}`
    }
    const contents = renderCollectionsTypes(Object.keys(collections), configImport)
    const existing = await readFile(file, 'utf8').catch(() => undefined)
    if (existing !== contents) {
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, contents)
    }
  }

  function isInCollection(file: string): boolean {
    const normalized = path.normalize(file)
    return Object.values(collections).some(
      (collection) =>
        collection.type === 'docs' &&
        normalized.startsWith(`${path.resolve(root, collection.dir)}/`),
    )
  }

  /** Default-language pages of a collection with their source, for llms.txt and OG images. */
  async function extraPages(target: ExtrasTarget): Promise<Array<ExtraPage>> {
    const name = target.collection ?? 'docs'
    const collection = collections[name]
    if (!collection) {
      throw new Error(`[pensolid] Unknown collection "${name}" for llms/og`)
    }
    const files =
      collection.type === 'remote'
        ? (await fetchRemote(name, collection)).files
        : await scanCollection(root, collection, {})
    const pages = new Map(
      files.flatMap((file) => (file.type === 'page' ? [[file.path, file] as const] : [])),
    )
    const source = loader({
      baseUrl: target.baseUrl ?? '/docs',
      source: { files },
      i18n: loaded.config.i18n,
    })
    // Page tree order (what readers see in the sidebar), then pages not in the tree.
    const order = new Map(
      flattenTree(source.pageTree.children).map((item, index) => [item.url, index]),
    )
    const ordered = source
      .getPages()
      .toSorted((a, b) => (order.get(a.url) ?? Infinity) - (order.get(b.url) ?? Infinity))
    return Promise.all(
      ordered.map(async (page) => {
        const file = [...pages.values()].find((entry) => entry.data === page.data)
        const raw = file?.absolutePath
          ? await readFile(file.absolutePath, 'utf8')
          : ((file && remoteContents.get(file.importId)) ?? '')
        const title = typeof page.data.title === 'string' ? page.data.title : page.url
        const description =
          typeof page.data.description === 'string' ? page.data.description : undefined
        return { url: page.url, title, description, content: stripFrontmatter(raw) }
      }),
    )
  }

  const llms = options.llms ? (options.llms === true ? {} : options.llms) : undefined
  const og = options.og ? (options.og === true ? {} : options.og) : undefined

  async function renderOg(page: ExtraPage): Promise<Buffer> {
    const { default: sharp } = await importOptional<typeof import('sharp')>('sharp').catch(
      (error: unknown) => {
        throw new Error('[pensolid] `og` needs `sharp`. Install it with `pnpm add -D sharp`.', {
          cause: error,
        })
      },
    )
    return sharp(Buffer.from(ogImageSvg(page, og)))
      .png()
      .toBuffer()
  }

  let base = '/'

  return {
    name: 'pensolid:collections',
    enforce: 'pre',
    configResolved(config) {
      base = config.base
    },
    async generateBundle() {
      if (this.environment.name !== 'client' || (!llms && !og)) {
        return
      }
      if (llms) {
        const pages = await extraPages(llms)
        const { index, full } = buildLlms(pages, { base, ...llms })
        this.emitFile({ type: 'asset', fileName: 'llms.txt', source: index })
        this.emitFile({ type: 'asset', fileName: 'llms-full.txt', source: full })
        for (const page of pages) {
          this.emitFile({
            type: 'asset',
            fileName: markdownFileName(page.url),
            source: pageMarkdown(page),
          })
        }
      }
      if (og) {
        const pages = await extraPages(og)
        await Promise.all(
          pages.map(async (page) => {
            this.emitFile({
              type: 'asset',
              fileName: ogFileName(page.url, og.dir),
              source: await renderOg(page),
            })
          }),
        )
      }
    },
    async buildStart() {
      await writeTypes()
    },
    configureServer(devServer) {
      server = devServer
      // Serve llms.txt, page Markdown and OG images from memory in dev.
      devServer.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split(/[?#]/)[0] ?? ''
        const send = async (): Promise<boolean> => {
          if (llms && (url === '/llms.txt' || url === '/llms-full.txt' || url.endsWith('.md'))) {
            const pages = await extraPages(llms)
            const { index, full } = buildLlms(pages, { base, ...llms })
            const body =
              url === '/llms.txt'
                ? index
                : url === '/llms-full.txt'
                  ? full
                  : pages.find((page) => `/${markdownFileName(page.url)}` === url)
            if (body === undefined) {
              return false
            }
            res.setHeader('content-type', 'text/plain; charset=utf-8')
            res.end(typeof body === 'string' ? body : pageMarkdown(body))
            return true
          }
          if (og && url.startsWith(`/${og.dir ?? 'og'}/`) && url.endsWith('.png')) {
            const page = (await extraPages(og)).find(
              (entry) => `/${ogFileName(entry.url, og.dir)}` === url,
            )
            if (!page) {
              return false
            }
            res.setHeader('content-type', 'image/png')
            res.end(await renderOg(page))
            return true
          }
          return false
        }
        void handle(send, next)
      })
      if (loaded.file) {
        devServer.watcher.add(loaded.file)
      }
      const onChange = async (file: string): Promise<void> => {
        if (loaded.file && path.normalize(file) === loaded.file) {
          await devServer.restart()
          return
        }
        if (!isInCollection(file)) {
          return
        }
        // Search data follows content edits; rebuild it on the next import.
        cachedSearch = undefined
        for (const env of Object.values(devServer.environments)) {
          const mod = env.moduleGraph.getModuleById(RESOLVED_SEARCH_ID)
          if (mod) {
            env.moduleGraph.invalidateModule(mod)
          }
        }
        const next = await generate()
        if (next === cached) {
          return
        }
        cached = next
        for (const env of Object.values(devServer.environments)) {
          const mod = env.moduleGraph.getModuleById(RESOLVED_ID)
          if (mod) {
            env.moduleGraph.invalidateModule(mod)
          }
        }
        devServer.ws.send({ type: 'full-reload' })
      }
      const listener = (file: string): void => {
        onChange(file).catch((error: unknown) => {
          devServer.config.logger.error(
            `[pensolid] ${error instanceof Error ? error.message : String(error)}`,
          )
        })
      }
      devServer.watcher.on('add', listener)
      devServer.watcher.on('unlink', listener)
      devServer.watcher.on('change', listener)
    },
    resolveId: {
      filter: { id: /^(?:pensolid:(?:collections|search)$|pensolid-remote:)/ },
      handler(id) {
        if (id.startsWith(REMOTE_PREFIX)) {
          return `\0${id}`
        }
        if (id === VIRTUAL_ID) {
          return RESOLVED_ID
        }
        return id === SEARCH_ID ? RESOLVED_SEARCH_ID : undefined
      },
    },
    load: {
      filter: { id: /^\0(?:pensolid:(?:collections|search)$|pensolid-remote:)/ },
      async handler(id) {
        if (id.startsWith(`\0${REMOTE_PREFIX}`)) {
          const remoteName = id.slice(REMOTE_PREFIX.length + 1).split('/')[0]!
          const collection = collections[remoteName]
          if (collection?.type === 'remote') {
            await fetchRemote(remoteName, collection)
          }
          return remoteContents.get(id.slice(1))
        }
        if (id === RESOLVED_SEARCH_ID) {
          if (!server || cachedSearch === undefined) {
            cachedSearch = await generateSearch()
          }
          return cachedSearch
        }
        if (id !== RESOLVED_ID) {
          return undefined
        }
        if (!server || cached === undefined) {
          cached = await generate()
        }
        return cached
      },
    },
  }
}

/**
 * pensolid Vite preset: content collections plus `solid-file-router` with MDX
 * and pensolid's Satteri plugins. Keep `@solidjs/vite-plugin` in your Vite
 * config.
 */
const DEFAULT_IMAGE_OPTIONS = { sizes: [640, 960, 1280], output: ['webp', 'jpeg'] }

/** `@solidjs/image/vite` when installed, otherwise `undefined`. */
async function loadImagePlugin(): Promise<
  ((options: Record<string, unknown>) => PluginOption) | undefined
> {
  try {
    const mod: { imagePlugin: (options: Record<string, unknown>) => PluginOption } =
      await importOptional<{ imagePlugin: (options: Record<string, unknown>) => PluginOption }>(
        '@solidjs/image/vite',
      )
    return mod.imagePlugin
  } catch {
    return undefined
  }
}

export async function pensolid(options: PensolidOptions = {}): Promise<Array<PluginOption>> {
  const root = path.resolve(options.root ?? process.cwd())
  const loaded = await loadConfig(options, root)
  const { mdx, ...router } = options.router ?? {}
  const mdxOptions = { ...options.mdxOptions, ...loaded.config.mdxOptions }

  const plugins: Array<PluginOption> = []
  const imagePlugin =
    options.image === false || mdxOptions.image === false ? undefined : await loadImagePlugin()
  if (imagePlugin) {
    plugins.push(imagePlugin({ local: { ...DEFAULT_IMAGE_OPTIONS, ...options.image } }))
    mdxOptions.image ??= true
  } else if (mdxOptions.image) {
    throw new Error(
      '[pensolid] `mdxOptions.image` needs `@solidjs/image`. Install it with `pnpm add @solidjs/image`.',
    )
  }

  if (options.sitemap) {
    const ssg = router.ssg === true || router.ssg === undefined ? {} : router.ssg
    if (ssg !== false) {
      const site = options.sitemap.hostname.replace(/\/+$/, '')
      router.ssg = {
        ...ssg,
        integrations: [
          ...(ssg.integrations ?? []),
          // Page paths are base-less; resolving `/x` against the hostname would drop its path.
          sitemap({
            ...options.sitemap,
            entry: (page) => ({ loc: `${site}${page.path === '/' ? '/' : page.path}` }),
          }),
        ],
      }
    }
  }

  plugins.push(
    collectionsPlugin(options, loaded, root),
    fileRouter({ ...router, mdx: createMdxOptions(mdxOptions, mdx) }),
  )
  return plugins
}
