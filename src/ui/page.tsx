import { useLocation } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import { For, Show, createMemo, createSignal, onSettled } from 'solid-js'

import type { BreadcrumbOptions } from '../breadcrumb'
import { findNeighbour } from '../page-tree/utils'

import { PageBreadcrumb } from './components/breadcrumb'
import { useTreeContext } from './context'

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

export function TOC(props: { items: ReadonlyArray<TOCItem> }): JSX.Element {
  const active = createActiveAnchor(() => props.items.map((item) => item.slug))
  const minDepth = () => Math.min(...props.items.map((item) => item.depth))

  return (
    <nav class="ps-toc" aria-label="On this page">
      <p class="ps-toc-title">On this page</p>
      <ul class="ps-toc-list">
        <For each={props.items}>
          {(item) => (
            <li style={{ 'padding-inline-start': `${(item.depth - minDepth()) * 0.75}rem` }}>
              <a
                href={`#${item.slug}`}
                class="ps-toc-item"
                data-ps-active={active() === item.slug ? '' : undefined}
              >
                {item.text}
              </a>
            </li>
          )}
        </For>
      </ul>
    </nav>
  )
}

export function DocsFooter(): JSX.Element {
  const { tree } = useTreeContext()
  const location = useLocation()
  const neighbours = createMemo(() => findNeighbour(tree(), location.pathname))

  return (
    <nav class="ps-footer" aria-label="Pagination">
      <Show when={neighbours().previous} fallback={<span />}>
        {(item) => (
          <a href={item().url} class="ps-footer-link">
            <span class="ps-footer-label">Previous</span>
            <span class="ps-footer-name">{item().name}</span>
          </a>
        )}
      </Show>
      <Show when={neighbours().next}>
        {(item) => (
          <a href={item().url} class="ps-footer-link" data-next="">
            <span class="ps-footer-label">Next</span>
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
        <Show when={props.breadcrumb !== false}>
          <PageBreadcrumb {...(typeof props.breadcrumb === 'object' ? props.breadcrumb : {})} />
        </Show>
        {props.children}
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
