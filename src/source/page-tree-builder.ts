import type { Folder, Item, Node, Root, Separator } from '../page-tree/types'

import { basename, dirname, joinPath, pathToName, stem } from './path'
import type { Meta, Page } from './types'

interface Dir {
  path: string
  pages: Map<string, Page>
  dirs: Set<string>
  meta?: Meta
}

export interface BuildPageTreeOptions {
  name?: string
  pages: ReadonlyArray<Page>
  metas: ReadonlyArray<Meta>
}

const SEPARATOR = /^---(?:\[(?<icon>[^\]]+)\])?(?<name>.*)---$/
const LINK = /^(?<external>external:)?(?:\[(?<icon>[^\]]+)\])?\[(?<text>[^\]]+)\]\((?<url>[^)]+)\)$/
const REST = '...'
const REST_REVERSED = 'z...a'

function compareName(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

function pageItem(page: Page): Item {
  const item: Item = {
    $id: page.path,
    $ref: { file: page.path },
    type: 'page',
    name: page.data.title ?? pathToName(stem(page.path)),
    url: page.url,
  }
  if (page.data.description) {
    item.description = page.data.description
  }
  if (page.data.icon) {
    item.icon = page.data.icon
  }
  return item
}

export function buildPageTree(options: BuildPageTreeOptions): Root {
  const dirs = new Map<string, Dir>()

  function getDir(path: string): Dir {
    let dir = dirs.get(path)
    if (!dir) {
      dir = { path, pages: new Map(), dirs: new Set() }
      dirs.set(path, dir)
      if (path !== '') {
        getDir(dirname(path)).dirs.add(basename(path))
      }
    }
    return dir
  }

  for (const page of options.pages) {
    getDir(dirname(page.path)).pages.set(stem(page.path), page)
  }
  for (const meta of options.metas) {
    getDir(dirname(meta.path)).meta = meta
  }

  const root = getDir('')

  /** Resolves a `meta.json` entry (or default entry) to a page or folder path. */
  function resolveEntry(dir: Dir, name: string): Node | undefined {
    const path = joinPath(dir.path, name)
    const parent = dirs.get(dirname(path))
    const page = parent?.pages.get(basename(path))
    if (page) {
      return pageItem(page)
    }
    const sub = dirs.get(path)
    if (sub) {
      return buildFolder(sub)
    }
    return undefined
  }

  function buildChildren(dir: Dir, isRoot: boolean): { children: Array<Node>; indexUsed: boolean } {
    const pages = dir.meta?.data.pages
    const children: Array<Node> = []
    const used = new Set<string>()
    const excluded = new Set<string>()
    let indexUsed = false

    // Default ordering: every page and folder, sorted by name; `index` comes first
    // in the root and becomes the folder index elsewhere.
    const allNames = [...dir.pages.keys(), ...dir.dirs].sort(compareName)

    if (!pages) {
      if (isRoot && dir.pages.has('index')) {
        children.push(resolveEntry(dir, 'index')!)
        indexUsed = true
      }
      for (const name of allNames) {
        if (name === 'index') {
          continue
        }
        const node = resolveEntry(dir, name)
        if (node) {
          children.push(node)
        }
      }
      return { children, indexUsed }
    }

    // Pass 1: everything except rest markers, so `...` knows what is left.
    const slots: Array<Node | Array<Node> | typeof REST | typeof REST_REVERSED> = []
    for (const raw of pages) {
      const entry = raw.trim()
      if (entry === REST || entry === REST_REVERSED) {
        slots.push(entry)
        continue
      }
      if (entry.startsWith('!')) {
        excluded.add(entry.slice(1))
        continue
      }
      const separator = SEPARATOR.exec(entry)
      if (separator?.groups) {
        const node: Separator = { type: 'separator' }
        const name = separator.groups.name!.trim()
        if (name) {
          node.name = name
        }
        if (separator.groups.icon) {
          node.icon = separator.groups.icon
        }
        slots.push(node)
        continue
      }
      const link = LINK.exec(entry)
      if (link?.groups) {
        const node: Item = { type: 'page', name: link.groups.text!, url: link.groups.url! }
        if (link.groups.external) {
          node.external = true
        }
        if (link.groups.icon) {
          node.icon = link.groups.icon
        }
        slots.push(node)
        continue
      }
      if (entry.startsWith('...')) {
        const name = entry.slice(3)
        const sub = dirs.get(joinPath(dir.path, name))
        if (sub) {
          used.add(name)
          const folder = buildFolder(sub)
          slots.push(folder.index ? [folder.index, ...folder.children] : folder.children)
        }
        continue
      }
      const node = resolveEntry(dir, entry)
      if (node) {
        used.add(entry)
        if (entry === 'index') {
          indexUsed = true
        }
        slots.push(node)
      }
    }

    // Pass 2: expand rest markers with the remaining entries.
    for (const slot of slots) {
      if (slot === REST || slot === REST_REVERSED) {
        const rest = allNames.filter(
          (name) => !used.has(name) && !excluded.has(name) && (isRoot || name !== 'index'),
        )
        if (slot === REST_REVERSED) {
          rest.reverse()
        }
        for (const name of rest) {
          used.add(name)
          if (name === 'index') {
            indexUsed = true
          }
          const node = resolveEntry(dir, name)
          if (node) {
            children.push(node)
          }
        }
      } else if (Array.isArray(slot)) {
        children.push(...slot)
      } else {
        children.push(slot)
      }
    }

    return { children, indexUsed }
  }

  function buildFolder(dir: Dir): Folder {
    const meta = dir.meta?.data
    const { children, indexUsed } = buildChildren(dir, false)
    const indexPage = dir.pages.get('index')
    const index = indexPage && !indexUsed ? pageItem(indexPage) : undefined

    const folder: Folder = {
      $id: dir.path,
      type: 'folder',
      name: meta?.title ?? indexPage?.data.title ?? pathToName(basename(dir.path)),
      children,
    }
    if (dir.meta) {
      folder.$ref = { metaFile: dir.meta.path }
    }
    if (index) {
      folder.index = index
    }
    const description = meta?.description ?? indexPage?.data.description
    if (description) {
      folder.description = description
    }
    const icon = meta?.icon ?? indexPage?.data.icon
    if (icon) {
      folder.icon = icon
    }
    if (meta?.root) {
      folder.root = true
    }
    if (meta?.defaultOpen !== undefined) {
      folder.defaultOpen = meta.defaultOpen
    }
    if (meta?.collapsible !== undefined) {
      folder.collapsible = meta.collapsible
    }
    return folder
  }

  return {
    $id: 'root',
    name: root.meta?.data.title ?? options.name ?? 'Docs',
    children: buildChildren(root, true).children,
  }
}
