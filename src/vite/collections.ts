import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'

import path from 'pathe'
import { glob } from 'tinyglobby'
import { parse as parseYaml } from 'yaml'

import type { DocsCollectionDefinition, RemoteDocsDefinition } from '../config'
import { structure } from '../search/structure'
import type { StructuredData } from '../search/structure'

import { validateMeta, validatePage } from './validate'

export const DEFAULT_FILES = [
  '**/*.{md,mdx}',
  '**/meta.{json,yaml,yml}',
  '**/meta.*.{json,yaml,yml}',
]

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)\s*(?:\r?\n|$)/

export interface ScannedPage {
  type: 'page'
  path: string
  /** File path for local pages; omitted for remote ones. */
  absolutePath?: string
  /** Module id the lazy body imports. */
  importId: string
  data: Record<string, unknown>
}

export interface ScannedMeta {
  type: 'meta'
  path: string
  absolutePath?: string
  data: Record<string, unknown>
}

export type ScannedFile = ScannedPage | ScannedMeta

/** Converts YAML values into JSON-safe data (dates become ISO strings). */
function toPlain(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString()
  }
  if (Array.isArray(value)) {
    return value.map(toPlain)
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toPlain(v)]))
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asRecord(value: unknown, file: string): Record<string, unknown> {
  if (value === null || value === undefined) {
    return {}
  }
  const plain = toPlain(value)
  if (!isRecord(plain)) {
    throw new TypeError(`[pensolid] Expected an object in ${file}`)
  }
  return plain
}

export function parseFrontmatter(source: string, file: string): Record<string, unknown> {
  const match = FRONTMATTER.exec(source)
  if (!match) {
    return {}
  }
  return asRecord(parseYaml(match[1]!), file)
}

export function parseMeta(source: string, file: string): Record<string, unknown> {
  return asRecord(file.endsWith('.json') ? JSON.parse(source) : parseYaml(source), file)
}

export function isMetaFile(file: string): boolean {
  // `meta.json`, or `meta.zh.json` for a language.
  return /(?:^|\/)meta(?:\.[^./]+)?\.(?:json|ya?ml)$/.test(file)
}

const run = promisify(execFile)

/** ISO date of the last commit touching `file`, or `undefined` outside git. */
export async function getGitTimestamp(file: string): Promise<string | undefined> {
  try {
    const { stdout } = await run('git', ['log', '-1', '--pretty=%cI', '--', path.basename(file)], {
      cwd: path.dirname(file),
    })
    return stdout.trim() || undefined
  } catch {
    return undefined
  }
}

export interface ScanOptions {
  lastModifiedTime?: 'git'
}

export async function scanCollection(
  root: string,
  collection: DocsCollectionDefinition,
  options: ScanOptions = {},
): Promise<Array<ScannedFile>> {
  const dir = path.resolve(root, collection.dir)
  const files = await glob(collection.files ?? DEFAULT_FILES, { cwd: dir, onlyFiles: true })
  files.sort()

  return Promise.all(
    files.map(async (file): Promise<ScannedFile> => {
      const absolutePath = path.join(dir, file)
      const source = await readFile(absolutePath, 'utf8')
      if (isMetaFile(file)) {
        const data = await validateMeta(
          parseMeta(source, absolutePath),
          absolutePath,
          collection.meta?.schema,
        )
        return { type: 'meta', path: file, absolutePath, data }
      }
      const data = await validatePage(
        parseFrontmatter(source, absolutePath),
        absolutePath,
        collection.docs?.schema,
      )
      if (options.lastModifiedTime === 'git' && data.lastModified === undefined) {
        const timestamp = await getGitTimestamp(absolutePath)
        if (timestamp) {
          data.lastModified = timestamp
        }
      }
      return { type: 'page', path: file, absolutePath, importId: absolutePath, data }
    }),
  )
}

/**
 * Renders the `pensolid:collections` module. Frontmatter and meta are inlined
 * as JSON; page bodies are `lazy()` imports so every page stays its own chunk.
 */
export function renderCollectionsModule(collections: Record<string, Array<ScannedFile>>): string {
  const lines = [`import { lazy } from 'solid-js'`, '']
  for (const [name, files] of Object.entries(collections)) {
    const entries = files.map((file) => {
      const base = `type: ${JSON.stringify(file.type)}, path: ${JSON.stringify(file.path)}${file.absolutePath ? `, absolutePath: ${JSON.stringify(file.absolutePath)}` : ''}`
      if (file.type === 'meta') {
        return `    { ${base}, data: ${JSON.stringify(file.data)} },`
      }
      return `    { ${base}, data: { ...${JSON.stringify(file.data)}, body: lazy(() => import(${JSON.stringify(file.importId)})) } },`
    })
    lines.push(`export const ${name} = {`, '  files: [', ...entries, '  ],', '}', '')
  }
  return lines.join('\n')
}

export const REMOTE_PREFIX = 'pensolid-remote:'

/** Virtual module id of a remote page; ends in `.md`/`.mdx` so the MDX transform compiles it. */
export function remoteId(collection: string, path: string): string {
  return `${REMOTE_PREFIX}${collection}/${path}`
}

export interface RemoteScan {
  files: Array<ScannedFile>
  /** Source of every page by virtual module id. */
  contents: Map<string, string>
}

/** Fetches and validates a remote collection. */
export async function scanRemoteCollection(
  name: string,
  collection: RemoteDocsDefinition,
): Promise<RemoteScan> {
  const contents = new Map<string, string>()
  const files = await Promise.all(
    (await collection.files()).map(async (file): Promise<ScannedFile> => {
      const filePath = file.path.replaceAll('\\', '/').replace(/^\/+/, '')
      const label = `${name}:${filePath}`
      if (file.type === 'meta') {
        const data = await validateMeta({ ...file.data }, label, collection.meta?.schema)
        return { type: 'meta', path: filePath, data }
      }
      if (!/\.mdx?$/.test(filePath)) {
        throw new Error(`[pensolid] Remote page "${label}" must end in .md or .mdx`)
      }
      const data = await validatePage(
        { ...parseFrontmatter(file.content, label), ...file.data },
        label,
        collection.docs?.schema,
      )
      const id = remoteId(name, filePath)
      contents.set(id, file.content)
      return { type: 'page', path: filePath, importId: id, data }
    }),
  )
  files.sort((a, b) => a.path.localeCompare(b.path))
  return { files, contents }
}

/** Structured search data for every page of a collection, keyed by page path. */
export async function scanSearchData(
  root: string,
  collection: DocsCollectionDefinition,
  slugify?: (text: string) => string,
): Promise<Record<string, StructuredData>> {
  const dir = path.resolve(root, collection.dir)
  const files = (
    await glob(collection.files ?? DEFAULT_FILES, { cwd: dir, onlyFiles: true })
  ).filter((file) => !isMetaFile(file))
  const entries = await Promise.all(
    files.map(async (file) => {
      const source = await readFile(path.join(dir, file), 'utf8')
      const format = file.endsWith('.mdx') ? 'mdx' : 'md'
      return [file, structure(source, { format, slugify })] as const
    }),
  )
  return Object.fromEntries(entries)
}

/** Structured search data of a remote collection, keyed by page path. */
export function remoteSearchData(
  scan: RemoteScan,
  slugify?: (text: string) => string,
): Record<string, StructuredData> {
  const data: Record<string, StructuredData> = {}
  for (const file of scan.files) {
    const content = file.type === 'page' ? scan.contents.get(file.importId) : undefined
    if (file.type === 'page' && content !== undefined) {
      data[file.path] = structure(content, {
        format: file.path.endsWith('.mdx') ? 'mdx' : 'md',
        slugify,
      })
    }
  }
  return data
}

export function renderSearchModule(
  collections: Record<string, Record<string, StructuredData>>,
): string {
  return Object.entries(collections)
    .map(([name, data]) => `export const ${name} = ${JSON.stringify(data)}`)
    .join('\n')
}

/**
 * Type declarations for `pensolid:collections`. With a config file, each export
 * is inferred from its `defineDocs()` schemas.
 */
export function renderCollectionsTypes(names: Array<string>, configImport?: string): string {
  const lines = [
    '// Generated by pensolid. Do not edit.',
    `declare module 'pensolid:collections' {`,
  ]
  if (configImport) {
    lines.push(
      `  import type { InferDocsCollection } from 'pensolid/config'`,
      `  type Config = typeof import(${JSON.stringify(configImport)})`,
      ...names.map(
        (name) => `  export const ${name}: InferDocsCollection<Config[${JSON.stringify(name)}]>`,
      ),
    )
  } else {
    lines.push(
      `  import type { DocsCollection } from 'pensolid/config'`,
      ...names.map((name) => `  export const ${name}: DocsCollection`),
    )
  }
  lines.push(
    '}',
    `declare module 'pensolid:search' {`,
    `  import type { StructuredData } from 'pensolid/search'`,
    ...names.map((name) => `  export const ${name}: Record<string, StructuredData>`),
    '}',
    '',
  )
  return lines.join('\n')
}
