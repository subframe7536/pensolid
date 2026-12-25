export interface PageData {
  title?: string
  description?: string
  icon?: string
}

export interface MetaData {
  title?: string
  description?: string
  icon?: string
  /** Render this folder as a separate sidebar root (sidebar tabs). */
  root?: boolean
  /**
   * Item order. Supports the same syntax as Fumadocs:
   * `name`, `...`, `z...a`, `...folder`, `!name`, `---Separator---`,
   * `[Text](url)`, `external:[Text](url)`, and an optional `[icon]` prefix.
   */
  pages?: Array<string>
  defaultOpen?: boolean
  collapsible?: boolean
}

export interface PageFile<P extends PageData = PageData> {
  type: 'page'
  /** Path relative to the content root, using `/` separators (e.g. `guide/intro.mdx`). */
  path: string
  absolutePath?: string
  /** Explicit slugs; derived from `path` when omitted. */
  slugs?: Array<string>
  data: P
}

export interface MetaFile<M extends MetaData = MetaData> {
  type: 'meta'
  /** Path relative to the content root (e.g. `guide/meta.json`). */
  path: string
  absolutePath?: string
  data: M
}

export type VirtualFile<P extends PageData = PageData, M extends MetaData = MetaData> =
  | PageFile<P>
  | MetaFile<M>

/** A content source. Anything that can list page and meta files works with `loader()`. */
export interface Source<P extends PageData = PageData, M extends MetaData = MetaData> {
  files: ReadonlyArray<VirtualFile<P, M>>
}

export interface Page<P extends PageData = PageData> {
  /** Path relative to the content root, without the language (`page.zh.mdx` → `page.mdx`). */
  path: string
  /**
   * Path of the file the page came from, as given by the source (keeps the
   * language part, e.g. `page.zh.mdx`). For fallback pages it is the
   * default-language file.
   */
  sourcePath: string
  /** Language of the page when `loader()` has `i18n`. */
  locale?: string
  absolutePath?: string
  slugs: Array<string>
  url: string
  data: P
}

export interface Meta<M extends MetaData = MetaData> {
  path: string
  absolutePath?: string
  data: M
}
