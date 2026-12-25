import { mkdir, readFile, writeFile } from 'node:fs/promises'

import path from 'pathe'
import { fileRouter } from 'solid-file-router/plugin'
import type { FileRouterPluginOption, MdxOptions } from 'solid-file-router/plugin'
import type { Plugin, PluginOption, ViteDevServer } from 'vite'

import { defineDocs } from '../config'
import type { DocsCollectionDefinition } from '../config'

import { renderCollectionsModule, renderCollectionsTypes, scanCollection } from './collections'

export { defineDocs } from '../config'
export type { DocsCollectionConfig, DocsCollectionDefinition } from '../config'

export interface PensolidOptions {
  /**
   * Content collections exposed by `pensolid:collections`, keyed by export name.
   *
   * @default { docs: defineDocs({ dir: 'content/docs' }) }
   */
  collections?: Record<string, DocsCollectionDefinition>
  /**
   * Generated type declarations for `pensolid:collections`, resolved against
   * the Vite root. `false` disables generation.
   *
   * @default 'src/collections.d.ts'
   */
  types?: string | false
  /**
   * Options passed to `fileRouter()` from `solid-file-router/plugin`. MDX is
   * always enabled; `mdx` options are merged over pensolid's defaults.
   */
  router?: Omit<FileRouterPluginOption, 'mdx'> & { mdx?: MdxOptions }
}

const VIRTUAL_ID = 'pensolid:collections'
const RESOLVED_ID = `\0${VIRTUAL_ID}`
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/

export function createMdxOptions(user: MdxOptions = {}): MdxOptions {
  return {
    ...user,
    features: { gfm: true, frontmatter: true, ...user.features },
    headings: user.headings ?? { minDepth: 2, maxDepth: 3, injectIds: true },
  }
}

function collectionsPlugin(options: PensolidOptions): Plugin {
  const collections = options.collections ?? { docs: defineDocs({ dir: 'content/docs' }) }
  for (const name of Object.keys(collections)) {
    if (!IDENTIFIER.test(name)) {
      throw new Error(`[pensolid] Collection name "${name}" must be a valid JS identifier`)
    }
  }

  let root = process.cwd()
  let server: ViteDevServer | undefined
  let cached: string | undefined

  async function generate(): Promise<string> {
    const entries = await Promise.all(
      Object.entries(collections).map(
        async ([name, collection]) => [name, await scanCollection(root, collection)] as const,
      ),
    )
    return renderCollectionsModule(Object.fromEntries(entries))
  }

  async function writeTypes(): Promise<void> {
    if (options.types === false) {
      return
    }
    const file = path.resolve(root, options.types ?? 'src/collections.d.ts')
    const contents = renderCollectionsTypes(Object.keys(collections))
    const existing = await readFile(file, 'utf8').catch(() => undefined)
    if (existing !== contents) {
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, contents)
    }
  }

  function isInCollection(file: string): boolean {
    const normalized = path.normalize(file)
    return Object.values(collections).some((collection) => {
      const dir = path.resolve(root, collection.dir)
      return normalized.startsWith(`${dir}/`)
    })
  }

  return {
    name: 'pensolid:collections',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    async buildStart() {
      await writeTypes()
    },
    configureServer(devServer) {
      server = devServer
      const onChange = async (file: string): Promise<void> => {
        if (!isInCollection(file)) {
          return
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
          devServer.config.logger.error(`[pensolid] Failed to update collections: ${String(error)}`)
        })
      }
      devServer.watcher.on('add', listener)
      devServer.watcher.on('unlink', listener)
      devServer.watcher.on('change', listener)
    },
    resolveId: {
      filter: { id: new RegExp(`^${VIRTUAL_ID}$`) },
      handler(id) {
        return id === VIRTUAL_ID ? RESOLVED_ID : undefined
      },
    },
    load: {
      filter: { id: new RegExp(`^\\0${VIRTUAL_ID}$`) },
      async handler(id) {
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
 * enabled. Keep `@solidjs/vite-plugin` in your Vite config.
 */
export function pensolid(options: PensolidOptions = {}): Array<PluginOption> {
  const { mdx, ...router } = options.router ?? {}
  return [collectionsPlugin(options), fileRouter({ ...router, mdx: createMdxOptions(mdx) })]
}
