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
  copy: svg(
    '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  ),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
  warning: svg(
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  ),
  error: svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'),
  success: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
  search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  file: svg(
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  ),
  folder: svg(
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  ),
  hash: svg('<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>'),
  text: svg('<path d="M17 6H3M21 12H3M15.1 18H3"/>'),
  menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  close: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  list: svg('<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/>'),
  edit: svg(
    '<path d="M12 20h9"/><path d="M16.38 3.62a2.12 2.12 0 1 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84.84-2.87a2 2 0 0 1 .5-.86Z"/>',
  ),
  github: svg(
    '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  ),
  languages: svg('<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>'),
  idea: svg(
    '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  ),
}

/** Default shortcuts. Requires `presetWind4()` (or `presetWind3()`) in the user config. */
export const DEFAULT_SHORTCUTS: Record<string, string> = {
  // Layout
  'ps-layout':
    'grid min-h-dvh grid-cols-1 grid-rows-[var(--ps-header-height)_1fr] bg-[var(--ps-bg)] text-[var(--ps-fg)] md:grid-cols-[var(--ps-sidebar-width)_minmax(0,1fr)] md:grid-rows-[var(--ps-header-height)_1fr]',
  'ps-header':
    'sticky top-0 z-30 flex h-[var(--ps-header-height)] items-center justify-between gap-4 border-b border-[var(--ps-border)] bg-[var(--ps-bg)]/80 px-4 backdrop-blur md:col-span-2',
  'ps-header-title': 'text-sm font-semibold text-[var(--ps-fg)] no-underline',
  'ps-header-actions': 'flex items-center gap-1',
  'ps-sidebar':
    'hidden md:(sticky top-[var(--ps-header-height)] flex h-[calc(100dvh-var(--ps-header-height))] flex-col gap-4 overflow-y-auto border-r border-[var(--ps-border)] p-3)',
  'ps-sidebar-list': 'flex flex-col gap-0.5',
  'ps-sidebar-item':
    'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-[var(--ps-muted-fg)] no-underline transition-colors hover:(bg-[var(--ps-accent)] text-[var(--ps-fg)]) data-[ps-active]:(bg-[var(--ps-primary)]/10 font-medium text-[var(--ps-primary)])',
  'ps-sidebar-separator':
    'mt-4 mb-1 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wide text-[var(--ps-fg)] first:mt-0',
  'ps-sidebar-folder': 'flex flex-col',
  'ps-sidebar-folder-header': 'flex items-center gap-1',
  'ps-sidebar-folder-label':
    'flex flex-1 items-center gap-2 px-2 py-1.5 text-sm font-medium text-[var(--ps-fg)]',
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

  'ps-icon-copy': 'ps-icon [--ps-icon:var(--ps-icon-copy)]',
  'ps-icon-check': 'ps-icon [--ps-icon:var(--ps-icon-check)]',
  'ps-icon-info': 'ps-icon [--ps-icon:var(--ps-icon-info)]',
  'ps-icon-warning': 'ps-icon [--ps-icon:var(--ps-icon-warning)]',
  'ps-icon-error': 'ps-icon [--ps-icon:var(--ps-icon-error)]',
  'ps-icon-success': 'ps-icon [--ps-icon:var(--ps-icon-success)]',
  'ps-icon-idea': 'ps-icon [--ps-icon:var(--ps-icon-idea)]',
  'ps-icon-slot': 'inline-block size-4 shrink-0 align-middle',
  'ps-icon-search': 'ps-icon [--ps-icon:var(--ps-icon-search)]',
  'ps-icon-file': 'ps-icon [--ps-icon:var(--ps-icon-file)]',
  'ps-icon-folder': 'ps-icon [--ps-icon:var(--ps-icon-folder)]',
  'ps-icon-hash': 'ps-icon [--ps-icon:var(--ps-icon-hash)]',
  'ps-icon-text': 'ps-icon [--ps-icon:var(--ps-icon-text)]',
  'ps-icon-menu': 'ps-icon [--ps-icon:var(--ps-icon-menu)]',
  'ps-icon-close': 'ps-icon [--ps-icon:var(--ps-icon-close)]',
  'ps-icon-list': 'ps-icon [--ps-icon:var(--ps-icon-list)]',
  'ps-icon-edit': 'ps-icon [--ps-icon:var(--ps-icon-edit)]',
  'ps-icon-github': 'ps-icon [--ps-icon:var(--ps-icon-github)]',
  'ps-icon-languages': 'ps-icon [--ps-icon:var(--ps-icon-languages)]',

  // Language menu
  'ps-language-toggle': 'w-auto gap-1.5 px-2',
  'ps-language-toggle-text': 'hidden text-sm sm:inline',
  'ps-menu-positioner': 'z-50',
  'ps-menu':
    'min-w-32 rounded-lg border border-[var(--ps-border)] bg-[var(--ps-bg)] p-1 text-sm shadow-lg outline-none transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
  'ps-menu-item':
    'flex cursor-pointer items-center rounded-md px-2 py-1.5 text-[var(--ps-muted-fg)] outline-none data-[highlighted]:(bg-[var(--ps-accent)] text-[var(--ps-fg)]) data-[ps-active]:(font-medium text-[var(--ps-primary)])',

  // Notebook layout and banner
  'ps-sidebar-title': 'px-2 pt-1 pb-2 text-sm font-semibold text-[var(--ps-fg)] no-underline',
  'ps-banner':
    'relative z-40 flex min-h-10 items-center justify-center gap-2 border-b border-[var(--ps-border)] bg-[var(--ps-card)] px-10 py-2 text-center text-sm text-[var(--ps-fg)] [&[hidden]]:hidden',
  'ps-banner-content': '[&_a]:(text-[var(--ps-fg)] underline underline-offset-4)',
  'ps-banner-close':
    'absolute end-2 inline-flex size-7 items-center justify-center rounded-md border-0 bg-transparent text-[var(--ps-muted-fg)] hover:(bg-[var(--ps-accent)] text-[var(--ps-fg)])',

  // Type table
  'ps-type-table':
    'my-6 overflow-x-auto rounded-lg border border-[var(--ps-border)] text-sm [&_table]:(m-0 w-full border-collapse) [&_th]:(bg-[var(--ps-muted)] px-3 py-2 text-start font-medium) [&_td]:(border-t border-[var(--ps-border)] px-3 py-2 align-top) [&_tr[data-deprecated]_.ps-type-table-name]:line-through',
  'ps-type-table-name': 'font-medium text-[var(--ps-fg)]',
  'ps-type-table-required': 'ms-0.5 text-[var(--ps-error)]',
  'ps-type-table-type': 'text-[var(--ps-info)]',
  'ps-type-table-description': 'mt-1 text-[var(--ps-muted-fg)]',
  'ps-type-table-empty': 'text-[var(--ps-muted-fg)]',

  // Header, links and mobile menu
  'ps-header-start': 'flex min-w-0 items-center gap-2 md:gap-6',
  'ps-header-links': 'hidden md:flex',
  'ps-nav-links': 'flex items-center gap-1',
  'ps-nav-link':
    'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-[var(--ps-muted-fg)] no-underline transition-colors hover:text-[var(--ps-fg)] data-[ps-active]:(text-[var(--ps-primary)] font-medium)',
  'ps-menu-toggle': 'md:hidden',
  'ps-dialog-backdrop':
    'fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
  'ps-mobile-sidebar':
    'fixed inset-y-0 start-0 z-50 flex w-[min(85vw,20rem)] flex-col gap-4 overflow-y-auto border-e border-[var(--ps-border)] bg-[var(--ps-bg)] p-3 text-[var(--ps-fg)] shadow-xl outline-none transition-transform duration-200 data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full',
  'ps-mobile-sidebar-header': 'flex items-center justify-between gap-2',
  'ps-mobile-sidebar-title': 'm-0 px-2 text-sm font-semibold',
  'ps-mobile-links':
    'flex-col items-stretch border-b border-[var(--ps-border)] pb-3 [&>a]:(justify-start py-1.5)',

  // Search
  'ps-search-toggle':
    'inline-flex h-8 items-center gap-2 rounded-md border border-[var(--ps-border)] bg-[var(--ps-card)] px-2 text-sm text-[var(--ps-muted-fg)] transition-colors hover:text-[var(--ps-fg)] md:w-52',
  'ps-search-toggle-text': 'hidden flex-1 text-start md:inline',
  'ps-search-toggle-kbd':
    'hidden rounded border border-[var(--ps-border)] bg-[var(--ps-bg)] px-1 font-sans text-xs md:inline',
  'ps-search-viewport': 'fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]',
  'ps-search-dialog':
    'flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[var(--ps-border)] bg-[var(--ps-bg)] text-[var(--ps-fg)] shadow-2xl outline-none transition-[opacity,transform] duration-150 data-[starting-style]:(scale-98 opacity-0) data-[ending-style]:(scale-98 opacity-0)',
  'ps-search-input-row':
    'flex items-center gap-2 border-b border-[var(--ps-border)] px-3 text-[var(--ps-muted-fg)]',
  'ps-search-input':
    'h-12 min-w-0 flex-1 border-0 bg-transparent text-base text-[var(--ps-fg)] outline-none placeholder:text-[var(--ps-muted-fg)] [&::-webkit-search-cancel-button]:hidden',
  'ps-search-close':
    'rounded border border-[var(--ps-border)] bg-transparent px-1.5 py-0.5 text-xs text-[var(--ps-muted-fg)]',
  'ps-search-results': 'm-0 list-none overflow-y-auto p-2 empty:hidden',
  'ps-search-empty': 'px-3 py-6 text-center text-sm text-[var(--ps-muted-fg)]',
  'ps-search-result':
    'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-[var(--ps-muted-fg)] data-[ps-active]:(bg-[var(--ps-accent)] text-[var(--ps-fg)]) data-[type=page]:(font-medium text-[var(--ps-fg)]) [&:not([data-type=page])]:ps-7',
  'ps-search-result-icon': 'shrink-0 opacity-70',
  'ps-search-result-text': 'line-clamp-2',

  // Page extras
  'ps-page-toc-mobile': 'xl:hidden',
  'ps-toc-popover-trigger':
    'flex w-full items-center gap-2 rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)] px-3 py-2 text-start text-sm text-[var(--ps-muted-fg)]',
  'ps-toc-popover-label': 'min-w-0 flex-1 truncate',
  'ps-toc-popover-chevron': 'rotate-90',
  'ps-toc-popover-positioner': 'z-30 w-[var(--anchor-width)]',
  'ps-toc-popover':
    'max-h-[60vh] overflow-y-auto rounded-lg border border-[var(--ps-border)] bg-[var(--ps-bg)] p-3 text-sm shadow-lg outline-none transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
  'ps-page-meta':
    'mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--ps-muted-fg)]',
  'ps-edit-link':
    'inline-flex items-center gap-2 rounded-md border border-[var(--ps-border)] px-3 py-1.5 text-[var(--ps-muted-fg)] no-underline transition-colors hover:(bg-[var(--ps-accent)] text-[var(--ps-fg)])',
  'ps-last-update': 'm-0',

  // Home layout
  'ps-home': 'flex min-h-dvh flex-col bg-[var(--ps-bg)] text-[var(--ps-fg)]',
  'ps-home-main': 'flex flex-1 flex-col',
  'ps-not-found':
    'mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-6 py-24 text-center',
  'ps-not-found-code': 'm-0 text-sm font-medium text-[var(--ps-muted-fg)]',
  'ps-not-found-title': 'm-0 text-3xl font-semibold tracking-tight',
  'ps-not-found-description': 'm-0 text-[var(--ps-muted-fg)]',
  'ps-not-found-link':
    'mt-2 rounded-md bg-[var(--ps-primary)] px-4 py-2 text-sm font-medium text-[var(--ps-bg)] no-underline',

  // Sidebar tabs (root folders)
  'ps-sidebar-tabs': 'flex flex-col gap-1 border-b border-[var(--ps-border)] pb-3',
  'ps-sidebar-tab':
    'flex items-center gap-2 rounded-lg border border-transparent p-2 text-sm text-[var(--ps-muted-fg)] no-underline transition-colors hover:bg-[var(--ps-accent)] data-[ps-active]:(border-[var(--ps-border)] bg-[var(--ps-card)] text-[var(--ps-fg)])',
  'ps-sidebar-tab-text': 'flex min-w-0 flex-col',
  'ps-sidebar-tab-name': 'font-medium',
  'ps-sidebar-tab-description': 'truncate text-xs text-[var(--ps-muted-fg)]',

  // Breadcrumb
  'ps-breadcrumb': 'text-sm text-[var(--ps-muted-fg)]',
  'ps-breadcrumb-list': 'm-0 flex list-none flex-wrap items-center gap-1 p-0',
  'ps-breadcrumb-item': 'inline-flex items-center',
  'ps-breadcrumb-separator': 'inline-flex items-center opacity-60',
  'ps-breadcrumb-link': 'text-[var(--ps-muted-fg)] no-underline hover:text-[var(--ps-fg)]',

  // Content
  'ps-heading-anchor': 'text-inherit no-underline hover:underline',
  'ps-table-wrapper': 'my-6 overflow-x-auto rounded-lg border border-[var(--ps-border)]',
  'ps-codeblock':
    'relative my-6 overflow-hidden rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)] text-sm',
  'ps-codeblock-title':
    'border-b border-[var(--ps-border)] px-4 py-2 font-mono text-xs text-[var(--ps-muted-fg)]',
  'ps-codeblock-body': 'overflow-x-auto',
  'ps-codeblock-copy':
    'absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-md border border-[var(--ps-border)] bg-[var(--ps-card)] text-[var(--ps-muted-fg)] opacity-0 transition-opacity focus-visible:opacity-100 hover:text-[var(--ps-fg)] [&>.ps-icon-check]:hidden data-[copied]:(opacity-100 [&>.ps-icon-check]:inline-block [&>.ps-icon-copy]:hidden)',
  'ps-callout':
    'my-6 flex gap-3 rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)] p-4 text-sm [--ps-callout:var(--ps-info)] data-[type=warning]:[--ps-callout:var(--ps-warning)] data-[type=error]:[--ps-callout:var(--ps-error)] data-[type=success]:[--ps-callout:var(--ps-success)] data-[type=idea]:[--ps-callout:var(--ps-idea)] border-s-4 border-s-[var(--ps-callout)]',
  'ps-callout-icon': 'mt-1 shrink-0 text-[var(--ps-callout)]',
  'ps-callout-body': 'min-w-0 flex-1 [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_p]:my-2',
  'ps-callout-title': 'font-medium text-[var(--ps-fg)]',
  'ps-tabs': 'my-6 overflow-hidden rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)]',
  'ps-tabs-list': 'flex gap-1 overflow-x-auto border-b border-[var(--ps-border)] px-2',
  'ps-tabs-trigger':
    'cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-2 py-2 text-sm text-[var(--ps-muted-fg)] transition-colors hover:text-[var(--ps-fg)] data-[active]:(border-[var(--ps-primary)] text-[var(--ps-fg)] font-medium)',
  'ps-tabs-panel':
    'p-4 text-sm [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&>.ps-codeblock]:(-m-4 rounded-none border-0) [&[hidden]]:hidden',
  'ps-steps': 'my-6 ms-4 border-s border-[var(--ps-border)] ps-8 [counter-reset:ps-step]',
  'ps-step':
    'relative pb-4 [counter-increment:ps-step] before:(absolute -start-12 top-0 flex size-8 items-center justify-center rounded-full border border-[var(--ps-border)] bg-[var(--ps-bg)] text-sm font-medium content-[counter(ps-step)]) [&>:first-child]:mt-0',
  'ps-accordions':
    'my-6 overflow-hidden rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)]',
  'ps-accordion': 'border-b border-[var(--ps-border)] last:border-b-0',
  'ps-accordion-header': 'm-0',
  'ps-accordion-trigger':
    'flex w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-4 py-3 text-start text-sm font-medium text-[var(--ps-fg)] hover:bg-[var(--ps-accent)] [&[data-panel-open]>.ps-accordion-chevron]:-rotate-90',
  'ps-accordion-chevron': 'rotate-90 transition-transform',
  'ps-accordion-panel':
    'h-[var(--accordion-panel-height)] overflow-hidden text-sm transition-[height] duration-150 data-[starting-style]:h-0 data-[ending-style]:h-0 [&[hidden]]:hidden',
  'ps-accordion-content': 'px-4 pb-4 [&>:first-child]:mt-0 [&>:last-child]:mb-0',
  'ps-files': 'my-6 rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)] p-2 text-sm',
  'ps-file':
    'flex w-full items-center gap-2 rounded-md border-0 bg-transparent px-2 py-1.5 text-start text-sm text-[var(--ps-fg)]',
  'ps-folder': 'flex flex-col',
  'ps-folder-trigger': 'cursor-pointer hover:bg-[var(--ps-accent)]',
  'ps-folder-panel': 'ms-4 border-s border-[var(--ps-border)] ps-2 [&[hidden]]:hidden',
  'ps-image': 'my-6 flex flex-col gap-2',
  'ps-image-trigger':
    'block w-full cursor-zoom-in overflow-hidden rounded-lg border border-[var(--ps-border)] bg-transparent p-0',
  'ps-image-caption': 'text-center text-sm text-[var(--ps-muted-fg)]',
  'ps-image-zoom-viewport': 'fixed inset-0 z-50 flex items-center justify-center p-4',
  'ps-image-zoom':
    'max-h-full max-w-full outline-none transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
  'ps-image-zoom-close': 'cursor-zoom-out border-0 bg-transparent p-0',
  'ps-image-zoom-img': 'block max-h-[90vh] max-w-[90vw] rounded-lg object-contain',
  'ps-cards': 'my-6 grid grid-cols-1 gap-4 sm:grid-cols-2',
  'ps-card':
    'flex flex-col gap-1 rounded-lg border border-[var(--ps-border)] bg-[var(--ps-card)] p-4 text-sm no-underline transition-colors data-[link]:hover:bg-[var(--ps-accent)]',
  'ps-card-icon':
    'mb-2 inline-flex size-8 items-center justify-center rounded-md border border-[var(--ps-border)] bg-[var(--ps-muted)] text-[var(--ps-fg)]',
  'ps-card-title': 'm-0 font-medium text-[var(--ps-fg)]',
  'ps-card-description': 'm-0 text-[var(--ps-muted-fg)]',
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
  --ps-info: hsl(217 91% 53%);
  --ps-warning: hsl(38 92% 45%);
  --ps-error: hsl(0 72% 51%);
  --ps-success: hsl(142 71% 36%);
  --ps-idea: hsl(270 70% 55%);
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
  --ps-info: hsl(217 91% 65%);
  --ps-warning: hsl(38 92% 60%);
  --ps-error: hsl(0 84% 66%);
  --ps-success: hsl(142 60% 50%);
  --ps-idea: hsl(270 80% 72%);
}
html { background: var(--ps-bg); color: var(--ps-fg); }
@media (min-width: 48rem) {
  .ps-layout[data-variant='notebook'] > .ps-header { grid-column: 2; }
  .ps-layout[data-variant='notebook'] > .ps-header .ps-header-title { display: none; }
  .ps-layout[data-variant='notebook'] > .ps-sidebar { grid-column: 1; grid-row: 1 / span 2; top: 0; height: 100dvh; }
}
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
.ps-prose :where(:not(pre) > code) { border: 1px solid var(--ps-border); background: var(--ps-muted); border-radius: 0.375rem; padding: 0.1em 0.3em; font-size: 0.875em; }
.ps-codeblock:hover .ps-codeblock-copy { opacity: 1; }
.ps-codeblock pre { margin: 0; border: 0; border-radius: 0; background: transparent; padding: 0.875rem 0; }
.ps-codeblock pre code { display: grid; min-width: max-content; font-size: 0.8125rem; line-height: 1.6; }
.ps-codeblock .line { padding-inline: 1rem; }
.ps-codeblock .line:empty::after { content: ' '; }
.shiki, .shiki span { color: var(--shiki-light); }
.dark .shiki, .dark .shiki span { color: var(--shiki-dark); }
.shiki { background: transparent !important; }
.shiki .line.highlighted, .shiki .highlighted-word { background: color-mix(in oklab, var(--ps-primary) 8%, transparent); }
.shiki .line.diff.add { background: color-mix(in oklab, var(--ps-success) 15%, transparent); }
.shiki .line.diff.remove { background: color-mix(in oklab, var(--ps-error) 15%, transparent); opacity: 0.75; }
.shiki .line.diff.add::before { content: '+'; position: absolute; margin-inline-start: -0.75rem; color: var(--ps-success); }
.shiki .line.diff.remove::before { content: '-'; position: absolute; margin-inline-start: -0.75rem; color: var(--ps-error); }
.shiki.has-focused .line:not(.focused) { opacity: 0.45; filter: blur(0.5px); transition: opacity 0.2s, filter 0.2s; }
.ps-codeblock:hover .shiki.has-focused .line { opacity: 1; filter: none; }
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
