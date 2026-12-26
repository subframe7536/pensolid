import type { JSX } from '@solidjs/web'
import { Collapsible } from 'brace-ui/collapsible'
import { Dialog } from 'brace-ui/dialog'
import { For, Match, Show, Switch, createEffect, createMemo, createSignal } from 'solid-js'

import type { Folder, Item, Node, Root } from '../../page-tree/types'
import { findPath, findRoot, flattenTree, getPageTreeRoots } from '../../page-tree/utils'
import { useLink, usePathname } from '../base'
import { TreeContext } from '../context'
import { useI18n } from '../i18n'
import { Icon } from '../icon'

import { Header, NavLinks } from './shared'
import type { BaseLayoutProps } from './shared'

export interface DocsLayoutProps extends BaseLayoutProps {
  tree: Root
  /**
   * `notebook` puts the title and links in a full-height sidebar and the
   * header over the content only, like Fumadocs' notebook layout.
   * @default 'default'
   */
  variant?: 'default' | 'notebook'
  /** Content above the header, e.g. `<Banner>`. */
  banner?: JSX.Element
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
  const link = useLink()
  return (
    <a
      href={props.item.external ? props.item.url : link(props.item.url)}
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
  const link = useLink()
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
                href={link(index().url)}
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
  const link = useLink()
  return (
    <div class="ps-sidebar-tabs" role="list">
      <For each={props.roots}>
        {(folder) => (
          <Show when={tabUrl(folder)}>
            {(url) => (
              <a
                href={link(url())}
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
  const pathname = usePathname()
  const link = useLink()
  const i18n = useI18n()
  const [menuOpen, setMenuOpen] = createSignal(false)
  // Folders marked `root: true` get their own sidebar, like Fumadocs sidebar tabs.
  const root = createMemo(() => findRoot(props.tree, pathname()))
  const tabs = createMemo(() =>
    getPageTreeRoots(props.tree).filter((node): node is Folder => node !== props.tree),
  )
  // Close the mobile menu after navigating.
  createEffect(
    () => pathname(),
    () => {
      setMenuOpen(false)
    },
  )

  const sidebar = (): JSX.Element => (
    <>
      <Show when={tabs().length > 0}>
        <SidebarTabs roots={tabs()} active={root()} />
      </Show>
      <nav aria-label="Docs">
        <SidebarNodes nodes={root().children} pathname={pathname()} level={0} />
      </nav>
      {props.sidebarFooter}
    </>
  )

  return (
    <TreeContext value={{ tree: () => props.tree }}>
      {props.banner}
      <div class="ps-layout" data-variant={props.variant ?? 'default'}>
        <Header
          nav={props.nav}
          title={props.tree.name}
          links={props.links}
          githubUrl={props.githubUrl}
          before={
            <Dialog.Root open={menuOpen()} onOpenChange={(open) => setMenuOpen(open)}>
              <Dialog.Trigger class="ps-icon-btn ps-menu-toggle" aria-label={i18n.text().openMenu}>
                <span class="ps-icon-menu" aria-hidden="true" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Backdrop class="ps-dialog-backdrop" />
                <Dialog.Popup class="ps-mobile-sidebar" aria-label="Menu">
                  <div class="ps-mobile-sidebar-header">
                    <Dialog.Title class="ps-mobile-sidebar-title">
                      {props.nav?.title ?? props.tree.name}
                    </Dialog.Title>
                    <Dialog.Close class="ps-icon-btn" aria-label={i18n.text().closeMenu}>
                      <span class="ps-icon-close" aria-hidden="true" />
                    </Dialog.Close>
                  </div>
                  <NavLinks links={props.links} class="ps-mobile-links" />
                  {sidebar()}
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
          }
        />
        <aside class="ps-sidebar">
          <Show when={props.variant === 'notebook'}>
            <a href={link(props.nav?.url ?? '/')} class="ps-sidebar-title">
              {props.nav?.title ?? props.tree.name}
            </a>
          </Show>
          {sidebar()}
        </aside>
        <div class="ps-main">{props.children}</div>
      </div>
    </TreeContext>
  )
}

/** `DocsLayout` with `variant="notebook"`. */
export function NotebookLayout(props: Omit<DocsLayoutProps, 'variant'>): JSX.Element {
  return <DocsLayout {...props} variant="notebook" />
}
