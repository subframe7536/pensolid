import { useLocation } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import { Collapsible } from 'brace-ui/collapsible'
import { For, Match, Show, Switch, createMemo } from 'solid-js'

import type { Folder, Item, Node, Root } from '../../page-tree/types'
import { findPath, findRoot, flattenTree, getPageTreeRoots } from '../../page-tree/utils'
import { TreeContext } from '../context'
import { Icon } from '../icon'
import { ThemeToggle } from '../theme'

export interface NavOptions {
  /** Title shown in the header. */
  title?: JSX.Element
  /** Link of the title. @default '/' */
  url?: string
}

export interface DocsLayoutProps {
  tree: Root
  nav?: NavOptions
  /** Extra sidebar content rendered below the tree. */
  sidebarFooter?: JSX.Element
  children?: JSX.Element
}

function normalize(url: string): string {
  return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url
}

function isActive(url: string, pathname: string): boolean {
  return normalize(url) === normalize(pathname)
}

function SidebarItem(props: { item: Item; pathname: string }): JSX.Element {
  return (
    <a
      href={props.item.url}
      class="ps-sidebar-item"
      data-ps-active={isActive(props.item.url, props.pathname) ? '' : undefined}
      aria-current={isActive(props.item.url, props.pathname) ? 'page' : undefined}
      target={props.item.external ? '_blank' : undefined}
      rel={props.item.external ? 'noreferrer noopener' : undefined}
    >
      <Icon name={props.item.icon} />
      {props.item.name}
    </a>
  )
}

function SidebarFolder(props: { folder: Folder; pathname: string; level: number }): JSX.Element {
  const containsActive = () => findPath([props.folder], props.pathname).length > 0
  return (
    <Show
      when={props.folder.collapsible !== false}
      fallback={
        <div class="ps-sidebar-folder" data-level={props.level}>
          <p class="ps-sidebar-folder-label">{props.folder.name}</p>
          <SidebarNodes
            nodes={props.folder.children}
            pathname={props.pathname}
            level={props.level + 1}
          />
        </div>
      }
    >
      <Collapsible.Root
        class="ps-sidebar-folder"
        data-level={props.level}
        defaultOpen={props.folder.defaultOpen ?? containsActive()}
      >
        <div class="ps-sidebar-folder-header">
          <Show
            when={props.folder.index}
            fallback={
              <span class="ps-sidebar-folder-label">
                <Icon name={props.folder.icon} />
                {props.folder.name}
              </span>
            }
          >
            {(index) => (
              <a
                href={index().url}
                class="ps-sidebar-item ps-sidebar-folder-link"
                data-ps-active={isActive(index().url, props.pathname) ? '' : undefined}
              >
                <Icon name={props.folder.icon} />
                {props.folder.name}
              </a>
            )}
          </Show>
          <Collapsible.Trigger
            class="ps-sidebar-folder-trigger"
            aria-label={`Toggle ${props.folder.name}`}
          >
            <span class="ps-icon-chevron" aria-hidden="true" />
          </Collapsible.Trigger>
        </div>
        <Collapsible.Panel class="ps-sidebar-folder-panel">
          <SidebarNodes
            nodes={props.folder.children}
            pathname={props.pathname}
            level={props.level + 1}
          />
        </Collapsible.Panel>
      </Collapsible.Root>
    </Show>
  )
}

function SidebarNodes(props: { nodes: Array<Node>; pathname: string; level: number }): JSX.Element {
  return (
    <div class="ps-sidebar-list">
      <For each={props.nodes}>
        {(node) => (
          <Switch>
            <Match when={node.type === 'separator' && node}>
              {(separator) => (
                <p class="ps-sidebar-separator">
                  <Icon name={separator().icon} />
                  {separator().name}
                </p>
              )}
            </Match>
            <Match when={node.type === 'folder' && node}>
              {(folder) => (
                <SidebarFolder folder={folder()} pathname={props.pathname} level={props.level} />
              )}
            </Match>
            <Match when={node.type === 'page' && node}>
              {(item) => <SidebarItem item={item()} pathname={props.pathname} />}
            </Match>
          </Switch>
        )}
      </For>
    </div>
  )
}

/** First page a sidebar tab should link to. */
function tabUrl(folder: Folder): string | undefined {
  return folder.index?.url ?? flattenTree(folder.children).find((item) => !item.external)?.url
}

/** Switches between `root: true` folders, like sidebar tabs in Fumadocs. */
function SidebarTabs(props: { roots: Array<Folder>; active: Folder | Root }): JSX.Element {
  return (
    <div class="ps-sidebar-tabs" role="list">
      <For each={props.roots}>
        {(folder) => (
          <Show when={tabUrl(folder)}>
            {(url) => (
              <a
                href={url()}
                role="listitem"
                class="ps-sidebar-tab"
                data-ps-active={props.active === folder ? '' : undefined}
              >
                <Icon name={folder.icon} />
                <span class="ps-sidebar-tab-text">
                  <span class="ps-sidebar-tab-name">{folder.name}</span>
                  <Show when={folder.description}>
                    <span class="ps-sidebar-tab-description">{folder.description}</span>
                  </Show>
                </span>
              </a>
            )}
          </Show>
        )}
      </For>
    </div>
  )
}

export function DocsLayout(props: DocsLayoutProps): JSX.Element {
  const location = useLocation()
  // Folders marked `root: true` get their own sidebar, like Fumadocs sidebar tabs.
  const root = createMemo(() => findRoot(props.tree, location.pathname))
  const tabs = createMemo(() =>
    getPageTreeRoots(props.tree).filter((node): node is Folder => node !== props.tree),
  )

  return (
    <TreeContext value={{ tree: () => props.tree }}>
      <div class="ps-layout">
        <header class="ps-header">
          <a href={props.nav?.url ?? '/'} class="ps-header-title">
            {props.nav?.title ?? props.tree.name}
          </a>
          <div class="ps-header-actions">
            <ThemeToggle />
          </div>
        </header>
        <aside class="ps-sidebar">
          <Show when={tabs().length > 0}>
            <SidebarTabs roots={tabs()} active={root()} />
          </Show>
          <nav aria-label="Docs">
            <SidebarNodes nodes={root().children} pathname={location.pathname} level={0} />
          </nav>
          {props.sidebarFooter}
        </aside>
        <div class="ps-main">{props.children}</div>
      </div>
    </TreeContext>
  )
}
