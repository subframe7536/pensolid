import type { JSX } from '@solidjs/web'
import { Popover } from 'brace-ui/popover'
import { For, Show, createMemo, createSignal, onSettled } from 'solid-js'

import type { BreadcrumbOptions } from '../breadcrumb'
import { findNeighbour } from '../page-tree/utils'

import { useLink, usePathname } from './base'
import { PageBreadcrumb } from './components/breadcrumb'
import { useTreeContext } from './context'
import { useI18n } from './i18n'

/** Heading entry, same shape as `MdxHeading` from `solid-file-router/mdx`. */
export interface TOCItem {
  depth: number
  text: string
  slug: string
}

export interface DocsPageProps {
  toc?: ReadonlyArray<TOCItem>
  /** Render prev/next links from the page tree. @default true */
  footer?: boolean
  /** Breadcrumb above the content; `false` hides it. @default true */
  breadcrumb?: boolean | BreadcrumbOptions
  /** Adds an "Edit on GitHub" link for the source file. */
  editOnGithub?: EditOnGithubOptions
  /** Last update time, e.g. `page.data.lastModified` with `lastModifiedTime: 'git'`. */
  lastUpdate?: Date | string
  children?: JSX.Element
}

/**
 * Tracks which heading is currently in view. Returns an accessor so only the
 * TOC entries that change re-render.
 */
export function createActiveAnchor(ids: () => ReadonlyArray<string>): () => string | undefined {
  const [active, setActive] = createSignal<string>()

  onSettled(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visible.add(entry.target.id)
          } else {
            visible.delete(entry.target.id)
          }
        }
        // First visible heading in document order wins; keep the last one when
        // scrolling through a long section with no heading on screen.
        const first = ids().find((id) => visible.has(id))
        if (first) {
          setActive(first)
        }
      },
      { rootMargin: '0px 0px -60% 0px', threshold: 0 },
    )
    for (const id of ids()) {
      const el = document.getElementById(id)
      if (el) {
        observer.observe(el)
      }
    }
    if (!active()) {
      setActive(ids()[0])
    }
    return () => observer.disconnect()
  })

  return active
}

export interface EditOnGithubOptions {
  owner: string
  repo: string
  /** Branch or commit. @default 'main' */
  sha?: string
  /** File path inside the repository, e.g. `docs/content/docs/index.mdx`. */
  path: string
}

export function EditOnGithub(props: EditOnGithubOptions): JSX.Element {
  const href = (): string =>
    `https://github.com/${props.owner}/${props.repo}/blob/${props.sha ?? 'main'}/${props.path.replace(/^\/+/, '')}`
  const i18n = useI18n()
  return (
    <a href={href()} class="ps-edit-link" target="_blank" rel="noreferrer noopener">
      <span class="ps-icon-edit" aria-hidden="true" />
      {i18n.text().editOnGithub}
    </a>
  )
}

export function LastUpdate(props: { date: Date | string }): JSX.Element {
  const date = (): Date => (typeof props.date === 'string' ? new Date(props.date) : props.date)
  const i18n = useI18n()
  return (
    <p class="ps-last-update">
      {i18n.text().lastUpdate}{' '}
      <time datetime={date().toISOString()}>
        {date().toLocaleDateString(i18n.locale() ?? 'en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        })}
      </time>
    </p>
  )
}

function TOCList(props: {
  items: ReadonlyArray<TOCItem>
  active: () => string | undefined
}): JSX.Element {
  const minDepth = () => Math.min(...props.items.map((item) => item.depth))
  return (
    <ul class="ps-toc-list">
      <For each={props.items}>
        {(item) => (
          <li style={{ 'padding-inline-start': `${(item.depth - minDepth()) * 0.75}rem` }}>
            <a
              href={`#${item.slug}`}
              class="ps-toc-item"
              data-ps-active={props.active() === item.slug ? '' : undefined}
            >
              {item.text}
            </a>
          </li>
        )}
      </For>
    </ul>
  )
}

export function TOC(props: { items: ReadonlyArray<TOCItem> }): JSX.Element {
  const active = createActiveAnchor(() => props.items.map((item) => item.slug))
  const i18n = useI18n()
  return (
    <nav class="ps-toc" aria-label={i18n.text().toc}>
      <p class="ps-toc-title">{i18n.text().toc}</p>
      <TOCList items={props.items} active={active} />
    </nav>
  )
}

/** Collapsed table of contents for small screens. */
export function TOCPopover(props: { items: ReadonlyArray<TOCItem> }): JSX.Element {
  const active = createActiveAnchor(() => props.items.map((item) => item.slug))
  const current = () => props.items.find((item) => item.slug === active())?.text
  const [open, setOpen] = createSignal(false)
  const i18n = useI18n()
  return (
    <Popover.Root open={open()} onOpenChange={(next) => setOpen(next)}>
      <Popover.Trigger class="ps-toc-popover-trigger">
        <span class="ps-icon-list" aria-hidden="true" />
        <span class="ps-toc-popover-label">{current() ?? i18n.text().toc}</span>
        <span class="ps-icon-chevron ps-toc-popover-chevron" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner class="ps-toc-popover-positioner" sideOffset={4} align="start">
          <Popover.Popup class="ps-toc-popover">
            <nav
              aria-label={i18n.text().toc}
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a')) {
                  setOpen(false)
                }
              }}
            >
              <TOCList items={props.items} active={active} />
            </nav>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function DocsFooter(): JSX.Element {
  const { tree } = useTreeContext()
  const pathname = usePathname()
  const link = useLink()
  const i18n = useI18n()
  const neighbours = createMemo(() => findNeighbour(tree(), pathname()))

  return (
    <nav class="ps-footer" aria-label="Pagination">
      <Show when={neighbours().previous} fallback={<span />}>
        {(item) => (
          <a href={link(item().url)} class="ps-footer-link">
            <span class="ps-footer-label">{i18n.text().previousPage}</span>
            <span class="ps-footer-name">{item().name}</span>
          </a>
        )}
      </Show>
      <Show when={neighbours().next}>
        {(item) => (
          <a href={link(item().url)} class="ps-footer-link" data-next="">
            <span class="ps-footer-label">{i18n.text().nextPage}</span>
            <span class="ps-footer-name">{item().name}</span>
          </a>
        )}
      </Show>
    </nav>
  )
}

export function DocsPage(props: DocsPageProps): JSX.Element {
  return (
    <div class="ps-page">
      <article class="ps-article">
        <Show when={props.toc && props.toc.length > 0}>
          <div class="ps-page-toc-mobile">
            <TOCPopover items={props.toc!} />
          </div>
        </Show>
        <Show when={props.breadcrumb !== false}>
          <PageBreadcrumb {...(typeof props.breadcrumb === 'object' ? props.breadcrumb : {})} />
        </Show>
        {props.children}
        <Show when={props.editOnGithub || props.lastUpdate}>
          <div class="ps-page-meta">
            <Show when={props.editOnGithub}>{(options) => <EditOnGithub {...options()} />}</Show>
            <Show when={props.lastUpdate}>{(date) => <LastUpdate date={date()} />}</Show>
          </div>
        </Show>
        <Show when={props.footer !== false}>
          <DocsFooter />
        </Show>
      </article>
      <Show when={props.toc && props.toc.length > 0}>
        <aside class="ps-page-toc">
          <TOC items={props.toc!} />
        </aside>
      </Show>
    </div>
  )
}

export function DocsTitle(props: { children?: JSX.Element }): JSX.Element {
  return <h1 class="ps-title">{props.children}</h1>
}

export function DocsDescription(props: { children?: JSX.Element }): JSX.Element {
  return <p class="ps-description">{props.children}</p>
}

export function DocsBody(props: { children?: JSX.Element }): JSX.Element {
  return <div class="ps-prose">{props.children}</div>
}
