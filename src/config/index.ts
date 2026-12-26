import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Component } from 'solid-js'

import type { CodeHighlightOptions } from '../mdx-plugins/code'
import type { I18nConfig } from '../source/i18n'
import type { MetaData, PageData, Source } from '../source/types'

export type { StandardSchemaV1 } from '@standard-schema/spec'

export interface DocsCollectionConfig<
  TDocSchema extends StandardSchemaV1 | undefined = undefined,
  TMetaSchema extends StandardSchemaV1 | undefined = undefined,
> {
  /** Content directory, resolved against the Vite root. */
  dir: string
  /**
   * Globs relative to `dir`. Defaults to every Markdown/MDX file and every
   * `meta.json` / `meta.yaml` / `meta.yml` (plus `meta.<lang>.json`).
   */
  files?: Array<string>
  docs?: {
    /**
     * Frontmatter schema (any Standard Schema library: zod, valibot, arktype).
     * Runs at build time; the output becomes `page.data`. When omitted, the
     * built-in fields (`title`, `description`, `icon`) are type-checked.
     */
    schema?: TDocSchema
  }
  meta?: {
    /** `meta.json` schema. When omitted, the built-in fields are type-checked. */
    schema?: TMetaSchema
  }
}

export interface DocsCollectionDefinition<
  TDocSchema extends StandardSchemaV1 | undefined = StandardSchemaV1 | undefined,
  TMetaSchema extends StandardSchemaV1 | undefined = StandardSchemaV1 | undefined,
> extends DocsCollectionConfig<TDocSchema, TMetaSchema> {
  type: 'docs'
}

/**
 * Props accepted by a compiled MDX body. Matches `MDXContentProps` from
 * `solid-file-router/mdx` without importing it, so this module stays usable in
 * Node config files.
 */
export interface DocBodyProps {
  components?: Record<string, unknown>
  [key: string]: unknown
}

export type DocPageData<TFrontmatter = Record<string, unknown>> = PageData &
  TFrontmatter & {
    /** Lazily loaded compiled MDX body. */
    body: Component<DocBodyProps>
  }

export type DocsCollection<
  TFrontmatter = Record<string, unknown>,
  TMeta extends MetaData = MetaData,
> = Source<DocPageData<TFrontmatter>, TMeta>

type OutputOf<T, TFallback> = T extends StandardSchemaV1
  ? StandardSchemaV1.InferOutput<T>
  : TFallback

/** Type of the `pensolid:collections` export generated for a collection definition. */
export type InferDocsCollection<T> = T extends {
  docs?: { schema?: infer TDocSchema }
  meta?: { schema?: infer TMetaSchema }
}
  ? DocsCollection<
      OutputOf<TDocSchema, Record<string, unknown>>,
      OutputOf<TMetaSchema, MetaData> & MetaData
    >
  : never

/** A file returned by a remote collection. */
export type RemoteFile =
  | {
      type?: 'page'
      /** Path inside the collection, e.g. `guide/intro.md` (decides the URL). */
      path: string
      /** Markdown or MDX source, with optional frontmatter. */
      content: string
      /** Extra frontmatter merged over the parsed one. */
      data?: Record<string, unknown>
    }
  | {
      type: 'meta'
      /** e.g. `guide/meta.json` */
      path: string
      data: Record<string, unknown>
    }

export interface RemoteDocsConfig<
  TDocSchema extends StandardSchemaV1 | undefined = undefined,
  TMetaSchema extends StandardSchemaV1 | undefined = undefined,
> {
  /**
   * Fetches the collection's files at build time (and when the dev server
   * starts). Use it for a CMS, another repository, or generated content.
   */
  files: () => ReadonlyArray<RemoteFile> | Promise<ReadonlyArray<RemoteFile>>
  docs?: { schema?: TDocSchema }
  meta?: { schema?: TMetaSchema }
}

export interface RemoteDocsDefinition<
  TDocSchema extends StandardSchemaV1 | undefined = StandardSchemaV1 | undefined,
  TMetaSchema extends StandardSchemaV1 | undefined = StandardSchemaV1 | undefined,
> extends RemoteDocsConfig<TDocSchema, TMetaSchema> {
  type: 'remote'
}

export type CollectionDefinition = DocsCollectionDefinition | RemoteDocsDefinition

/**
 * Declares a collection whose Markdown/MDX comes from a function instead of a
 * folder. Pages compile through the same MDX pipeline as local files.
 */
export function defineRemoteDocs<
  TDocSchema extends StandardSchemaV1 | undefined = undefined,
  TMetaSchema extends StandardSchemaV1 | undefined = undefined,
>(
  config: RemoteDocsConfig<TDocSchema, TMetaSchema>,
): RemoteDocsDefinition<TDocSchema, TMetaSchema> {
  return { type: 'remote', ...config }
}

/** Declares a local docs collection, like `defineDocs()` in `fumadocs-mdx`. */
export function defineDocs<
  TDocSchema extends StandardSchemaV1 | undefined = undefined,
  TMetaSchema extends StandardSchemaV1 | undefined = undefined,
>(
  config: DocsCollectionConfig<TDocSchema, TMetaSchema>,
): DocsCollectionDefinition<TDocSchema, TMetaSchema> {
  return { type: 'docs', ...config }
}

export interface PensolidMdxOptions {
  /** Shiki code highlighting. `false` keeps plain `<pre>` blocks. */
  codeHighlight?: CodeHighlightOptions | false
  /** `> [!NOTE]` and `:::note` callouts. @default true */
  callout?: boolean
  /** ```` ```npm ```` blocks become npm/pnpm/yarn/bun tabs. @default true */
  packageInstall?: boolean | { managers?: Array<'npm' | 'pnpm' | 'yarn' | 'bun'> }
  /**
   * Local Markdown images use `@solidjs/image`. Needs `@solidjs/image`
   * installed; `false` keeps plain `<img>`. @default true when installed
   */
  image?: boolean | { component?: string }
  /** `<AutoTypeTable path name />` reads TypeScript types at build time. Needs `typescript`. @default true */
  typeTable?: boolean
}

export interface PensolidConfig {
  mdxOptions?: PensolidMdxOptions
  /**
   * Adds `lastModified` (ISO string) to every page's data from the last git
   * commit that touched the file.
   */
  lastModifiedTime?: 'git'
  /**
   * Content languages. Build-time output (`llms.txt`, OG images) uses it to
   * compute URLs like `loader()` does; pass the same object to `loader()`.
   */
  i18n?: I18nConfig
}

/** Global options in `source.config.ts`, like `defineConfig()` in `fumadocs-mdx/config`. */
export function defineConfig(config: PensolidConfig = {}): PensolidConfig {
  return config
}
