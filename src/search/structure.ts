import { markdownToMdast, mdxToMdast } from 'satteri'

import { toLoose } from '../mdx-plugins/utils'

import type { StructuredData } from './types'

export type { StructuredData } from './types'

interface Node {
  type: string
  value?: string
  depth?: number
  children?: Array<Node>
}

/** Same as the default heading slugify in `solid-file-router`, so ids match. */
export function defaultSlugify(value: string): string {
  return (
    value
      .replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replaceAll(/([A-Z])([A-Z][a-z])/g, '$1-$2')
      .replaceAll(/[^a-zA-Z0-9]+/g, '-')
      .replaceAll(/^-+|-+$/g, '')
      .toLowerCase() || 'section'
  )
}

const SKIP = new Set([
  'code',
  'mdxjsEsm',
  'mdxFlowExpression',
  'mdxTextExpression',
  'yaml',
  'toml',
  'html',
])
const INLINE = new Set([
  'text',
  'emphasis',
  'strong',
  'delete',
  'inlineCode',
  'link',
  'break',
  'mdxJsxTextElement',
])
// Callout markers stay in the source text; drop them from search content.
const MARKERS = /^(?::::\w*(?:\[[^\]]*\])?|\[![A-Za-z]+\])[ \t]*$/gm

function textOf(node: Node): string {
  if (SKIP.has(node.type)) {
    return ''
  }
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value ?? ''
  }
  if (node.type === 'break') {
    return '\n'
  }
  return (node.children ?? []).map(textOf).join('')
}

function clean(text: string): string {
  return text.replaceAll(MARKERS, '').replaceAll(/\s+/g, ' ').trim()
}

/**
 * Extracts headings and paragraph text from Markdown/MDX at build time, for
 * the search index.
 */
export function structure(
  source: string,
  options: { format: 'md' | 'mdx'; slugify?: (text: string) => string },
): StructuredData {
  const parse = options.format === 'mdx' ? mdxToMdast : markdownToMdast
  const [root] = toLoose<Node>([parse(source, { features: { gfm: true, frontmatter: true } })])
  const slugify = options.slugify ?? defaultSlugify
  const counts = new Map<string, number>()
  const data: StructuredData = { headings: [], contents: [] }
  let current: string | undefined

  const push = (content: string): void => {
    const text = clean(content)
    if (text) {
      data.contents.push(
        current === undefined ? { content: text } : { heading: current, content: text },
      )
    }
  }

  const visit = (nodes: Array<Node>): void => {
    for (const node of nodes) {
      if (SKIP.has(node.type)) {
        continue
      }
      if (node.type === 'heading') {
        const text = textOf(node).trim()
        const base = slugify(text) || 'section'
        const count = (counts.get(base) ?? 0) + 1
        counts.set(base, count)
        const id = count === 1 ? base : `${base}-${count}`
        // The page title is the h1; only section headings become entries.
        if (node.depth !== 1 && text) {
          data.headings.push({ id, content: text })
          current = id
        }
      } else if (node.type === 'paragraph') {
        push(textOf(node))
      } else if (node.type === 'tableRow') {
        push((node.children ?? []).map(textOf).join(' | '))
      } else if (node.type === 'mdxJsxFlowElement' && node.children) {
        // `<Callout>Text</Callout>` on one line holds inline nodes directly.
        let inline = ''
        for (const child of node.children) {
          if (INLINE.has(child.type)) {
            inline += textOf(child)
            continue
          }
          push(inline)
          inline = ''
          visit([child])
        }
        push(inline)
      } else if (node.children) {
        visit(node.children)
      }
    }
  }

  visit(root?.children ?? [])
  return data
}
