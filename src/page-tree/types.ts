/**
 * Page tree node types, aligned with `fumadocs-core/page-tree`.
 *
 * Names are plain strings and icons are icon identifiers so the tree can be
 * serialized from the server render into the client without loss.
 */

export interface Root {
  $id?: string
  name: string
  children: Array<Node>
  /** Another tree to fall back to when a page cannot be found in this one. */
  fallback?: Root
}

export type Node = Item | Separator | Folder

export interface Item {
  $id?: string
  /** Source file the item was created from. */
  $ref?: { file: string }
  type: 'page'
  name: string
  url: string
  /** Opens in a new tab and is excluded from navigation helpers. */
  external?: boolean
  description?: string
  icon?: string
}

export interface Separator {
  $id?: string
  type: 'separator'
  name?: string
  icon?: string
}

export interface Folder {
  $id?: string
  /** Source meta file the folder was created from. */
  $ref?: { metaFile?: string }
  type: 'folder'
  name: string
  description?: string
  /** Marks the folder as a root of its own sidebar (sidebar tabs). */
  root?: boolean
  defaultOpen?: boolean
  collapsible?: boolean
  index?: Item
  icon?: string
  children: Array<Node>
}
