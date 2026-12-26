import type { JSX } from '@solidjs/web'
import { For, Show } from 'solid-js'

import { useLink, usePathname } from '../base'
import { LanguageToggle } from '../i18n'
import { Icon } from '../icon'
import { SearchToggle } from '../search'
import { ThemeToggle } from '../theme'

export interface LinkItem {
  text: string
  url: string
  /** Icon name (see `RootProvider` `icon`). */
  icon?: string
  external?: boolean
  /**
   * When the link is marked active: on an exact match, on any nested page, or
   * never. @default 'url'
   */
  active?: 'url' | 'nested-url' | 'none'
}

export interface NavOptions {
  /** Title shown in the header. */
  title?: JSX.Element
  /** Link of the title. @default '/' */
  url?: string
}

export interface BaseLayoutProps {
  nav?: NavOptions
  /** Header links, like `links` in Fumadocs layouts. */
  links?: Array<LinkItem>
  /** Adds a GitHub icon link to the header. */
  githubUrl?: string
}

function normalize(url: string): string {
  return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url
}

export function isLinkActive(link: LinkItem, pathname: string): boolean {
  const mode = link.active ?? 'url'
  if (mode === 'none' || link.external) {
    return false
  }
  const url = normalize(link.url)
  const path = normalize(pathname)
  return mode === 'nested-url' ? path === url || path.startsWith(`${url}/`) : path === url
}

export function NavLinks(props: { links?: Array<LinkItem>; class?: string }): JSX.Element {
  const pathname = usePathname()
  const link = useLink()
  return (
    <Show when={props.links && props.links.length > 0}>
      <nav class={['ps-nav-links', props.class]} aria-label="Main">
        <For each={props.links}>
          {(item) => (
            <a
              href={item.external ? item.url : link(item.url)}
              class="ps-nav-link"
              data-ps-active={isLinkActive(item, pathname()) ? '' : undefined}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer noopener' : undefined}
            >
              <Icon name={item.icon} />
              {item.text}
            </a>
          )}
        </For>
      </nav>
    </Show>
  )
}

export function GithubLink(props: { url: string }): JSX.Element {
  return (
    <a
      href={props.url}
      class="ps-icon-btn"
      aria-label="GitHub"
      target="_blank"
      rel="noreferrer noopener"
    >
      <span class="ps-icon-github" aria-hidden="true" />
    </a>
  )
}

/** Title, links, search, theme toggle and GitHub link. */
export function Header(
  props: BaseLayoutProps & { title?: JSX.Element; before?: JSX.Element },
): JSX.Element {
  const link = useLink()
  return (
    <header class="ps-header">
      <div class="ps-header-start">
        {props.before}
        <a href={link(props.nav?.url ?? '/')} class="ps-header-title">
          {props.nav?.title ?? props.title}
        </a>
        <NavLinks links={props.links} class="ps-header-links" />
      </div>
      <div class="ps-header-actions">
        <SearchToggle />
        <LanguageToggle />
        <ThemeToggle />
        <Show when={props.githubUrl}>{(url) => <GithubLink url={url()} />}</Show>
      </div>
    </header>
  )
}
