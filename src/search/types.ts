/** Searchable text of one page, like `StructuredData` from Fumadocs' `remark-structure`. */
export interface StructuredData {
  /** Headings with the same ids the page renders. */
  headings: Array<{ id: string; content: string }>
  /** Paragraph-level text, tagged with the id of the heading above it. */
  contents: Array<{ heading?: string; content: string }>
}
