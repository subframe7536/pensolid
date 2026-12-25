import type { Preset } from '@unocss/core'

export interface PensolidPresetOptions {
  /**
   * Override or extend the `ps-*` shortcuts used by `pensolid/ui`. Entries
   * replace the defaults with the same name.
   */
  shortcuts?: Record<string, string>
}

const svg = (body: string): string =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`,
  )}")`

const ICONS: Record<string, string> = {
  chevron: svg('<path d="m9 18 6-6-6-6"/>'),
  sun: svg(
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  ),
  moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
}

/** Default shortcuts. Requires `presetWind4()` (or `presetWind3()`) in the user config. */
export const DEFAULT_SHORTCUTS: Record<string, string> = {
  // Layout
  'ps-layout':
    'grid min-h-dvh grid-cols-1 bg-[var(--ps-bg)] text-[var(--ps-fg)] md:grid-cols-[var(--ps-sidebar-width)_minmax(0,1fr)] md:grid-rows-[var(--ps-header-height)_1fr]',
  'ps-header':
    'sticky top-0 z-30 flex h-[var(--ps-header-height)] items-center justify-between gap-4 border-b border-[var(--ps-border)] bg-[var(--ps-bg)]/80 px-4 backdrop-blur md:col-span-2',
  'ps-header-title': 'text-sm font-semibold text-[var(--ps-fg)] no-underline',
  'ps-header-actions': 'flex items-center gap-1',
  'ps-sidebar':
    'hidden md:(sticky top-[var(--ps-header-height)] flex h-[calc(100dvh-var(--ps-header-height))] flex-col gap-4 overflow-y-auto border-r border-[var(--ps-border)] p-3)',
  'ps-sidebar-list': 'flex flex-col gap-0.5',
  'ps-sidebar-item':
    'block rounded-md px-2 py-1.5 text-sm text-[var(--ps-muted-fg)] no-underline transition-colors hover:(bg-[var(--ps-accent)] text-[var(--ps-fg)]) data-[ps-active]:(bg-[var(--ps-primary)]/10 font-medium text-[var(--ps-primary)])',
  'ps-sidebar-separator':
    'mt-4 mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-[var(--ps-fg)] first:mt-0',
  'ps-sidebar-folder': 'flex flex-col',
  'ps-sidebar-folder-header': 'flex items-center gap-1',
  'ps-sidebar-folder-label': 'flex-1 px-2 py-1.5 text-sm font-medium text-[var(--ps-fg)]',
  'ps-sidebar-folder-link': 'flex-1 font-medium',
  'ps-sidebar-folder-trigger':
    'inline-flex size-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-[var(--ps-muted-fg)] hover:bg-[var(--ps-accent)] [&[data-panel-open]>span]:rotate-90',
  'ps-sidebar-folder-panel':
    'ms-3 overflow-hidden border-s border-[var(--ps-border)] ps-1 h-[var(--collapsible-panel-height)] transition-[height] duration-150 data-[starting-style]:h-0 data-[ending-style]:h-0',

  // Page
  'ps-main': 'min-w-0',
  'ps-page':
    'mx-auto flex w-full max-w-[var(--ps-page-width)] gap-8 px-4 py-8 md:px-8 xl:grid xl:grid-cols-[minmax(0,1fr)_var(--ps-toc-width)]',
  'ps-article': 'flex min-w-0 flex-1 flex-col gap-4',
  'ps-page-toc': 'hidden xl:block',
  'ps-title': 'm-0 text-3xl font-semibold tracking-tight',
  'ps-description': 'm-0 text-lg text-[var(--ps-muted-fg)]',
  'ps-toc':
    'sticky top-[calc(var(--ps-header-height)+2rem)] max-h-[calc(100dvh-var(--ps-header-height)-4rem)] overflow-y-auto text-sm',
  'ps-toc-title': 'mb-2 mt-0 font-medium text-[var(--ps-fg)]',
  'ps-toc-list': 'm-0 flex list-none flex-col gap-1 border-s border-[var(--ps-border)] p-0',
  'ps-toc-item':
    'block -ms-px border-s border-transparent py-0.5 ps-3 text-[var(--ps-muted-fg)] no-underline transition-colors hover:text-[var(--ps-fg)] data-[ps-active]:(border-[var(--ps-primary)] text-[var(--ps-primary)])',
  'ps-footer': 'mt-8 grid grid-cols-2 gap-4',
  'ps-footer-link':
    'flex flex-col gap-1 rounded-lg border border-[var(--ps-border)] p-4 text-sm no-underline transition-colors hover:bg-[var(--ps-accent)] data-[next]:(col-start-2 items-end text-end)',
  'ps-footer-label': 'text-[var(--ps-muted-fg)]',
  'ps-footer-name': 'font-medium text-[var(--ps-fg)]',

  // Controls
  'ps-icon-btn':
    'inline-flex size-8 items-center justify-center rounded-md border-0 bg-transparent text-[var(--ps-muted-fg)] transition-colors hover:(bg-[var(--ps-accent)] text-[var(--ps-fg)])',
  'ps-icon-chevron': 'ps-icon [--ps-icon:var(--ps-icon-chevron)] transition-transform',
  'ps-icon-sun': 'ps-icon [--ps-icon:var(--ps-icon-sun)] dark:hidden',
  'ps-icon-moon': 'ps-icon [--ps-icon:var(--ps-icon-moon)] hidden dark:inline-block',
  'ps-icon':
    'inline-block size-4 bg-current [mask:var(--ps-icon)_no-repeat_center/100%] [-webkit-mask:var(--ps-icon)_no-repeat_center/100%]',

  // Content
  'ps-heading-anchor': 'text-inherit no-underline hover:underline',
  'ps-table-wrapper': 'my-6 overflow-x-auto rounded-lg border border-[var(--ps-border)]',
}

const TOKENS = `
:root {
  --ps-bg: hsl(0 0% 98%);
  --ps-fg: hsl(0 0% 3.9%);
  --ps-muted: hsl(0 0% 96.1%);
  --ps-muted-fg: hsl(0 0% 45.1%);
  --ps-accent: hsl(0 0% 94.1%);
  --ps-border: hsl(0 0% 89.8%);
  --ps-card: hsl(0 0% 94.7%);
  --ps-primary: hsl(0 0% 9%);
  --ps-header-height: 3.5rem;
  --ps-sidebar-width: 16rem;
  --ps-toc-width: 14rem;
  --ps-page-width: 72rem;
${Object.entries(ICONS)
  .map(([name, url]) => `  --ps-icon-${name}: ${url};`)
  .join('\n')}
}
.dark {
  --ps-bg: hsl(0 0% 7%);
  --ps-fg: hsl(0 0% 92%);
  --ps-muted: hsl(0 0% 12.9%);
  --ps-muted-fg: hsl(0 0% 60.9%);
  --ps-accent: hsl(0 0% 40.9% / 30%);
  --ps-border: hsl(0 0% 40% / 20%);
  --ps-card: hsl(0 0% 9.8%);
  --ps-primary: hsl(0 0% 98%);
}
html { background: var(--ps-bg); color: var(--ps-fg); }
.ps-prose { line-height: 1.75; }
.ps-prose > :where(:first-child) { margin-top: 0; }
.ps-prose :where(p, ul, ol, pre, table, blockquote) { margin-block: 1.25em; }
.ps-prose :where(ul) { list-style: disc; padding-inline-start: 1.5em; }
.ps-prose :where(ol) { list-style: decimal; padding-inline-start: 1.5em; }
.ps-prose :where(li) { margin-block: 0.375em; }
.ps-prose :where(h2, h3, h4) { scroll-margin-top: calc(var(--ps-header-height) + 1.5rem); font-weight: 600; line-height: 1.4; }
.ps-prose :where(h2) { margin-top: 2em; margin-bottom: 0.75em; font-size: 1.5rem; }
.ps-prose :where(h3) { margin-top: 1.6em; margin-bottom: 0.6em; font-size: 1.25rem; }
.ps-prose :where(h4) { margin-top: 1.5em; margin-bottom: 0.5em; font-size: 1.125rem; }
.ps-prose :where(a:not(.ps-heading-anchor)) { color: var(--ps-fg); text-decoration: underline; text-underline-offset: 4px; }
.ps-prose :where(code:not(pre code)) { border: 1px solid var(--ps-border); background: var(--ps-muted); border-radius: 0.375rem; padding: 0.1em 0.3em; font-size: 0.875em; }
.ps-prose :where(pre) { overflow-x: auto; border: 1px solid var(--ps-border); background: var(--ps-card); border-radius: 0.5rem; padding: 1rem; font-size: 0.875rem; }
.ps-prose :where(table) { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
.ps-prose :where(th, td) { border-bottom: 1px solid var(--ps-border); padding: 0.5rem 0.75rem; text-align: start; }
.ps-prose :where(blockquote) { margin-inline: 0; border-inline-start: 2px solid var(--ps-border); padding-inline-start: 1rem; color: var(--ps-muted-fg); }
`

/**
 * UnoCSS preset for `pensolid/ui`: design tokens as CSS variables, base prose
 * styles, and the `ps-*` shortcuts the components use. Add next to
 * `presetWind4()`.
 */
export function presetPensolid(options: PensolidPresetOptions = {}): Preset {
  const shortcuts = { ...DEFAULT_SHORTCUTS, ...options.shortcuts }
  return {
    name: 'pensolid',
    shortcuts,
    // Components ship pre-compiled in node_modules, which UnoCSS does not scan.
    safelist: Object.keys(shortcuts),
    preflights: [{ getCSS: () => TOKENS }],
  }
}

export default presetPensolid
