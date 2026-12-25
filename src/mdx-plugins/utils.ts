/*
 * Satteri types mdast as a closed union. pensolid's plugins work on a loose
 * node shape and hand plain objects back, so these two helpers are the only
 * places that cross between the shapes.
 */

export interface LooseNode {
  type: string
  value?: string
  url?: string
  alt?: string | null
  title?: string | null
  name?: string | null
  attributes?: Array<unknown>
  data?: Record<string, unknown>
  children?: Array<LooseNode>
}

export function toLoose<T extends LooseNode = LooseNode>(nodes: ReadonlyArray<unknown>): Array<T> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return nodes as Array<T>
}

export function toMdast(nodes: unknown): never {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return nodes as never
}
