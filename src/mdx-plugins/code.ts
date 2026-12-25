import {
  transformerMetaHighlight,
  transformerMetaWordHighlight,
  transformerNotationDiff,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from '@shikijs/transformers'
import { defineMdastPlugin } from 'satteri'
import type { MdastPluginDefinition, MdxJsxAttributeUnion, MdxJsxFlowElement } from 'satteri'
import { bundledLanguages, createHighlighter } from 'shiki'
import type { BundledLanguage, BundledTheme, Highlighter, ShikiTransformer } from 'shiki'

import { toPackageManagerCommands } from './package-install'
import type { PackageManager } from './package-install'

export interface CodeHighlightOptions {
  /** @default { light: 'github-light', dark: 'github-dark' } */
  themes?: { light: BundledTheme; dark: BundledTheme }
  /** Languages loaded up front. Others load on first use. */
  langs?: Array<BundledLanguage>
  /** Extra Shiki transformers, applied after the built-in notation transformers. */
  transformers?: Array<ShikiTransformer>
}

export interface HighlightedCode {
  html: string
  code: string
  lang: string
  title?: string
}

const DEFAULT_THEMES = { light: 'github-light', dark: 'github-dark' } as const
const DEFAULT_LANGS: Array<BundledLanguage> = [
  'ts',
  'tsx',
  'js',
  'jsx',
  'json',
  'bash',
  'css',
  'html',
  'md',
  'mdx',
]
const LANG_ALIASES: Record<string, string> = {
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  terminal: 'bash',
  console: 'bash',
}

function isBundledLanguage(lang: string): lang is BundledLanguage {
  return lang in bundledLanguages
}

const highlighters = new Map<string, Promise<Highlighter>>()

function getHighlighter(options: CodeHighlightOptions): Promise<Highlighter> {
  const themes = options.themes ?? DEFAULT_THEMES
  const langs = options.langs ?? DEFAULT_LANGS
  const key = JSON.stringify([themes, langs])
  let highlighter = highlighters.get(key)
  if (!highlighter) {
    highlighter = createHighlighter({ themes: [themes.light, themes.dark], langs })
    highlighters.set(key, highlighter)
  }
  return highlighter
}

/** Reads `title="..."`, `title='...'` or `title=word` from a code fence meta string. */
export function parseCodeTitle(meta?: string | null): string | undefined {
  const match = meta?.match(/(?:^|\s)(?:title|filename)=(?:"([^"]*)"|'([^']*)'|(\S+))/)
  return match ? (match[1] ?? match[2] ?? match[3]) : undefined
}

export async function highlightCode(
  code: string,
  lang: string | null | undefined,
  meta: string | null | undefined,
  options: CodeHighlightOptions = {},
): Promise<HighlightedCode> {
  const highlighter = await getHighlighter(options)
  const requested = (lang ?? '').trim().toLowerCase() || 'text'
  let resolved = LANG_ALIASES[requested] ?? requested

  if (resolved !== 'text' && !highlighter.getLoadedLanguages().includes(resolved)) {
    if (isBundledLanguage(resolved)) {
      await highlighter.loadLanguage(resolved)
    } else {
      resolved = 'text'
    }
  }

  const html = highlighter.codeToHtml(code, {
    lang: resolved,
    themes: options.themes ?? DEFAULT_THEMES,
    defaultColor: false,
    meta: { __raw: meta ?? undefined },
    transformers: [
      transformerNotationHighlight({ matchAlgorithm: 'v3' }),
      transformerNotationWordHighlight({ matchAlgorithm: 'v3' }),
      transformerNotationDiff({ matchAlgorithm: 'v3' }),
      transformerNotationFocus({ matchAlgorithm: 'v3' }),
      transformerMetaHighlight(),
      transformerMetaWordHighlight(),
      ...(options.transformers ?? []),
    ],
  })

  const title = parseCodeTitle(meta)
  return title === undefined
    ? { html, code, lang: requested }
    : { html, code, lang: requested, title }
}

function attr(name: string, value: unknown): MdxJsxAttributeUnion {
  return {
    type: 'mdxJsxAttribute',
    name,
    value: { type: 'mdxJsxAttributeValueExpression', value: JSON.stringify(value) },
  }
}

export function codeBlockElement(result: HighlightedCode): MdxJsxFlowElement {
  const attributes = [
    attr('html', result.html),
    attr('code', result.code),
    attr('lang', result.lang),
  ]
  if (result.title !== undefined) {
    attributes.push(attr('title', result.title))
  }
  return { type: 'mdxJsxFlowElement', name: 'CodeBlock', attributes, children: [] }
}

const PACKAGE_INSTALL_LANGS = new Set(['npm', 'package-install'])

export interface CodePluginOptions {
  highlight: CodeHighlightOptions | false
  packageManagers: Array<PackageManager> | false
}

/**
 * Replaces fenced code with `<CodeBlock>` (Shiki HTML plus the raw code for the
 * copy button). ```` ```npm ```` fences become `<Tabs>` with one block per
 * package manager, like `remark-npm` in Fumadocs.
 */
export function createCodePlugin(options: CodePluginOptions): MdastPluginDefinition {
  const render = async (
    code: string,
    lang: string,
    meta?: string | null,
  ): Promise<HighlightedCode> =>
    options.highlight === false
      ? { html: '', code, lang, ...(parseCodeTitle(meta) ? { title: parseCodeTitle(meta) } : {}) }
      : highlightCode(code, lang, meta, options.highlight)

  return defineMdastPlugin({
    name: 'pensolid:code',
    async code(node) {
      const lang = node.lang ?? ''
      if (options.packageManagers && PACKAGE_INSTALL_LANGS.has(lang)) {
        const commands = toPackageManagerCommands(node.value, options.packageManagers)
        const tabs = await Promise.all(
          commands.map(async ({ manager, command }): Promise<MdxJsxFlowElement> => ({
            type: 'mdxJsxFlowElement',
            name: 'Tab',
            attributes: [{ type: 'mdxJsxAttribute', name: 'value', value: manager }],
            children: [codeBlockElement(await render(command, 'bash', node.meta))],
          })),
        )
        return {
          type: 'mdxJsxFlowElement',
          name: 'Tabs',
          attributes: [
            attr(
              'items',
              commands.map(({ manager }) => manager),
            ),
            { type: 'mdxJsxAttribute', name: 'groupId', value: 'package-manager' },
            { type: 'mdxJsxAttribute', name: 'persist', value: null },
          ],
          children: tabs,
        }
      }
      return codeBlockElement(await render(node.value, lang, node.meta))
    },
  })
}
