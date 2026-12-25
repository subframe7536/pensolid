import type { Folder, Item, Node, Root } from './types'

function normalizeUrl(url: string): string {
  return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url
}

/**
 * Flattens the tree into its page items in reading order, including folder
 * index pages. Separators are dropped.
 */
export function flattenTree(nodes: Array<Node>): Array<Item> {
  const out: Array<Item> = []
  for (const node of nodes) {
    if (node.type === 'page') {
      out.push(node)
    } else if (node.type === 'folder') {
      if (node.index) {
        out.push(node.index)
      }
      out.push(...flattenTree(node.children))
    }
  }
  return out
}

/**
 * Finds the previous and next pages of `url`, skipping external links.
 */
export function findNeighbour(
  tree: Root,
  url: string,
  options: { separateRoot?: boolean } = {},
): { previous?: Item; next?: Item } {
  const { separateRoot = true } = options
  const target = normalizeUrl(url)
  const roots = separateRoot ? getPageTreeRoots(tree) : [tree]

  for (const root of roots) {
    const list = flattenTree(root.children).filter((item) => !item.external)
    const idx = list.findIndex((item) => normalizeUrl(item.url) === target)
    if (idx !== -1) {
      return { previous: list[idx - 1], next: list[idx + 1] }
    }
  }
  return {}
}

/**
 * Returns the trail of folders leading to `url`, from the top-most folder to the
 * direct parent, followed by the matched item. Returns `[]` when not found.
 */
export function findPath(nodes: Array<Node>, url: string): Array<Folder | Item> {
  const target = normalizeUrl(url)
  for (const node of nodes) {
    if (node.type === 'page') {
      if (normalizeUrl(node.url) === target) {
        return [node]
      }
    } else if (node.type === 'folder') {
      if (node.index && normalizeUrl(node.index.url) === target) {
        return [node]
      }
      const sub = findPath(node.children, url)
      if (sub.length > 0) {
        return [node, ...sub]
      }
    }
  }
  return []
}

/**
 * Returns the tree itself plus every folder marked with `root: true`.
 */
export function getPageTreeRoots(tree: Root | Folder): Array<Root | Folder> {
  const result: Array<Root | Folder> = [tree]
  function visit(nodes: Array<Node>): void {
    for (const node of nodes) {
      if (node.type !== 'folder') {
        continue
      }
      if (node.root) {
        result.push(node)
      }
      visit(node.children)
    }
  }
  visit(tree.children)
  return result
}

/**
 * Finds the nearest `root` folder that contains `url`, or the tree itself.
 */
export function findRoot(tree: Root, url: string): Root | Folder {
  const roots = getPageTreeRoots(tree)
  for (let i = roots.length - 1; i > 0; i--) {
    const root = roots[i]!
    const index = 'index' in root ? root.index : undefined
    if (
      (index && normalizeUrl(index.url) === normalizeUrl(url)) ||
      findPath(root.children, url).length > 0
    ) {
      return root
    }
  }
  return tree
}
