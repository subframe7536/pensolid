import type { Root } from '../page-tree/types'
import { findPath } from '../page-tree/utils'

export interface BreadcrumbItem {
  name: string
  /** Link target; `undefined` for folders without an index page. */
  url?: string
}

export interface BreadcrumbOptions {
  /** Include the nearest `root: true` folder and its ancestors. @default false */
  includeRoot?: boolean
  /** Include the current page as the last item. @default false */
  includePage?: boolean
}

/** Breadcrumb trail for `url`, like `getBreadcrumbItems()` in `fumadocs-core/breadcrumb`. */
export function getBreadcrumbItems(
  url: string,
  tree: Root,
  options: BreadcrumbOptions = {},
): Array<BreadcrumbItem> {
  const path = findPath(tree.children, url)
  if (path.length === 0) {
    return []
  }

  let start = 0
  if (!options.includeRoot) {
    const rootIndex = path.findLastIndex((node) => node.type === 'folder' && node.root)
    start = rootIndex + 1
  }

  const items: Array<BreadcrumbItem> = []
  for (let i = start; i < path.length; i++) {
    const node = path[i]!
    const isLast = i === path.length - 1
    if (node.type === 'page') {
      if (options.includePage) {
        items.push({ name: node.name, url: node.url })
      }
      continue
    }
    // A folder is last when the url points at its index page.
    if (isLast && !options.includePage) {
      continue
    }
    items.push(node.index ? { name: node.name, url: node.index.url } : { name: node.name })
  }
  return items
}
