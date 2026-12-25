import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Component } from 'solid-js'

import type { CodeHighlightOptions } from '../mdx-plugins/code'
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
   * `meta.json` / `meta.yaml` / `meta.yml`.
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
export type InferDocsCollection<T> =
  T extends DocsCollectionDefinition<infer TDocSchema, infer TMetaSchema>
    ? DocsCollection<
        OutputOf<TDocSchema, Record<string, unknown>>,
        OutputOf<TMetaSchema, MetaData> & MetaData
      >
    : never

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
}

export interface PensolidConfig {
  mdxOptions?: PensolidMdxOptions
  /**
   * Adds `lastModified` (ISO string) to every page's data from the last git
   * commit that touched the file.
   */
  lastModifiedTime?: 'git'
}

/** Global options in `source.config.ts`, like `defineConfig()` in `fumadocs-mdx/config`. */
export function defineConfig(config: PensolidConfig = {}): PensolidConfig {
  return config
}
