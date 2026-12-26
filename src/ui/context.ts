import { createContext, useContext } from 'solid-js'

import type { Root } from '../page-tree/types'

export interface TreeContextValue {
  /** Page tree of the enclosing `DocsLayout`. */
  tree: () => Root
}

export const TreeContext = createContext<TreeContextValue>()

export function useTreeContext(): TreeContextValue {
  const ctx = useContext(TreeContext)
  if (!ctx) {
    throw new Error('[pensolid] Component must be used inside <DocsLayout>')
  }
  return ctx
}
