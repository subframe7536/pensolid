import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

import path from 'pathe'
import { fileRouter } from 'solid-file-router/plugin'
import type { FileRouterPluginOption, MdxOptions } from 'solid-file-router/plugin'
import { runnerImport } from 'vite'
import type { Plugin, PluginOption, ViteDevServer } from 'vite'

import { defineDocs } from '../config'
import type { DocsCollectionDefinition, PensolidConfig, PensolidMdxOptions } from '../config'
import { createMdxOptions } from '../mdx-plugins'

import {
  renderCollectionsModule,
  renderCollectionsTypes,
  renderSearchModule,
  scanCollection,
  scanSearchData,
} from './collections'

export { defineConfig, defineDocs } from '../config'
export type {
  DocsCollectionConfig,
  DocsCollectionDefinition,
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
  collections?: Record<string, DocsCollectionDefinition>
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
}

const VIRTUAL_ID = 'pensolid:collections'
const RESOLVED_ID = `\0${VIRTUAL_ID}`
const SEARCH_ID = 'pensolid:search'
const RESOLVED_SEARCH_ID = `\0${SEARCH_ID}`
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/

function isCollection(value: unknown): value is DocsCollectionDefinition {
  return typeof value === 'object' && value !== null && 'type' in value && value.type === 'docs'
}

interface LoadedConfig {
  file?: string
  collections: Record<string, DocsCollectionDefinition>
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
  const collections: Record<string, DocsCollectionDefinition> = {}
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

  async function generate(): Promise<string> {
    const entries = await Promise.all(
      Object.entries(collections).map(
        async ([name, collection]) =>
          [
            name,
            await scanCollection(root, collection, {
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
          [name, await scanSearchData(root, collection, slugify)] as const,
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
    return Object.values(collections).some((collection) =>
      normalized.startsWith(`${path.resolve(root, collection.dir)}/`),
    )
  }

  return {
    name: 'pensolid:collections',
    enforce: 'pre',
    async buildStart() {
      await writeTypes()
    },
    configureServer(devServer) {
      server = devServer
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
      filter: { id: /^pensolid:(?:collections|search)$/ },
      handler(id) {
        if (id === VIRTUAL_ID) {
          return RESOLVED_ID
        }
        return id === SEARCH_ID ? RESOLVED_SEARCH_ID : undefined
      },
    },
    load: {
      filter: { id: /^\0pensolid:(?:collections|search)$/ },
      async handler(id) {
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
      await import('@solidjs/image/vite')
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

  plugins.push(
    collectionsPlugin(options, loaded, root),
    fileRouter({ ...router, mdx: createMdxOptions(mdxOptions, mdx) }),
  )
  return plugins
}
