import { escapeXml, wrapText } from './text'

export interface ExtraPage {
  url: string
  title: string
  description?: string
  /** Markdown/MDX source without frontmatter. */
  content: string
}

export interface LlmsOptions {
  /** Site name for the `llms.txt` heading. @default 'Documentation' */
  title?: string
  /** One-line summary under the heading. */
  description?: string
  /** Site base, prefixed to links (`/repo/`). Set by `pensolid()` from Vite's `base`. */
  base?: string
}

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)\s*(?:\r?\n|$)/

export function stripFrontmatter(source: string): string {
  return source.replace(FRONTMATTER, '').trimStart()
}

/** Markdown version of one page, served at `<url>.md`. */
export function pageMarkdown(page: ExtraPage): string {
  const lines = [`# ${page.title}`, '']
  if (page.description) {
    lines.push(`> ${page.description}`, '')
  }
  lines.push(page.content.trim(), '')
  return lines.join('\n')
}

/** `<url>.md` file name for a page URL (`/docs` → `docs.md`). */
export function markdownFileName(url: string): string {
  return `${url.replaceAll(/^\/+|\/+$/g, '') || 'index'}.md`
}

/**
 * `llms.txt` (an index linking each page's Markdown) and `llms-full.txt`
 * (every page in one file), following https://llmstxt.org.
 */
export function buildLlms(
  pages: ReadonlyArray<ExtraPage>,
  options: LlmsOptions = {},
): { index: string; full: string } {
  const head = [`# ${options.title ?? 'Documentation'}`, '']
  if (options.description) {
    head.push(`> ${options.description}`, '')
  }
  const base =
    options.base && options.base !== '/' ? `/${options.base.replaceAll(/^\/+|\/+$/g, '')}/` : '/'
  const links = pages.map(
    (page) =>
      `- [${page.title}](${base}${markdownFileName(page.url)})${page.description ? `: ${page.description}` : ''}`,
  )
  return {
    index: [...head, '## Docs', '', ...links, ''].join('\n'),
    full: pages.map((page) => pageMarkdown(page)).join('\n---\n\n'),
  }
}

export interface OgOptions {
  /** Shown above the title. */
  siteName?: string
  /** CSS color or gradient start. @default '#0a0a0a' */
  background?: string
  /** Text color. @default '#fafafa' */
  foreground?: string
  /** Output folder inside the build. @default 'og' */
  dir?: string
}

/** SVG for a 1200×630 Open Graph image. Rendered to PNG with sharp. */
export function ogImageSvg(
  page: Pick<ExtraPage, 'title' | 'description'>,
  options: OgOptions = {},
): string {
  const background = options.background ?? '#0a0a0a'
  const foreground = options.foreground ?? '#fafafa'
  const title = wrapText(page.title, 28, 3)
  const description = page.description ? wrapText(page.description, 56, 3) : []
  const titleTop = 250
  const titleLines = title
    .map((line, i) => `<tspan x="80" y="${titleTop + i * 76}">${escapeXml(line)}</tspan>`)
    .join('')
  const descriptionTop = titleTop + title.length * 76 + 24
  const descriptionLines = description
    .map((line, i) => `<tspan x="80" y="${descriptionTop + i * 42}">${escapeXml(line)}</tspan>`)
    .join('')
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">`,
    `<rect width="1200" height="630" fill="${escapeXml(background)}"/>`,
    options.siteName
      ? `<text x="80" y="140" font-family="sans-serif" font-size="32" font-weight="600" fill="${escapeXml(foreground)}" opacity="0.7">${escapeXml(options.siteName)}</text>`
      : '',
    `<text font-family="sans-serif" font-size="64" font-weight="700" fill="${escapeXml(foreground)}">${titleLines}</text>`,
    `<text font-family="sans-serif" font-size="32" fill="${escapeXml(foreground)}" opacity="0.7">${descriptionLines}</text>`,
    `</svg>`,
  ].join('')
}

/** File name of a page's OG image (`/docs/a` → `og/docs/a.png`). */
export function ogFileName(url: string, dir = 'og'): string {
  return `${dir}/${url.replaceAll(/^\/+|\/+$/g, '') || 'index'}.png`
}
