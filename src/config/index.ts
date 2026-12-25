import type { Component } from 'solid-js'

import type { MetaData, PageData, Source } from '../source/types'

export interface DocsCollectionConfig {
  /** Content directory, resolved against the Vite root. */
  dir: string
  /**
   * Globs relative to `dir`. Defaults to every Markdown/MDX file and every
   * `meta.json` / `meta.yaml` / `meta.yml`.
   */
  files?: Array<string>
}

export interface DocsCollectionDefinition extends DocsCollectionConfig {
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
    /** Lazily loaded compiled MDX body. Render inside a `<Loading>` boundary. */
    body: Component<DocBodyProps>
  }

export type DocsCollection<
  TFrontmatter = Record<string, unknown>,
  TMeta extends MetaData = MetaData,
> = Source<DocPageData<TFrontmatter>, TMeta>

/** Declares a local docs collection, like `defineDocs()` in `fumadocs-mdx`. */
export function defineDocs(config: DocsCollectionConfig): DocsCollectionDefinition {
  return { type: 'docs', ...config }
}
