import { defineMdastPlugin } from 'satteri'
import type { MdastPluginDefinition, MdxJsxAttributeUnion } from 'satteri'

export type CalloutType = 'info' | 'warning' | 'error' | 'success' | 'idea'

/** Maps GitHub alert names and `:::name` markers to callout types. */
const TYPES: Record<string, CalloutType> = {
  note: 'info',
  info: 'info',
  important: 'info',
  tip: 'idea',
  idea: 'idea',
  warn: 'warning',
  warning: 'warning',
  caution: 'error',
  danger: 'error',
  error: 'error',
  success: 'success',
  check: 'success',
}

const ALERT = /^\[!(\w+)\][ \t]*(?:\r?\n)?/
const OPEN = /^:::(\w+)(?:\[([^\]\n]*)\])?[ \t]*(?:\r?\n|$)/
const CLOSE = /(?:^|\r?\n):::[ \t]*$/

/*
 * Satteri types mdast as a closed union. This plugin works on a loose node
 * shape and hands the same plain objects back, so the two conversions below
 * are the only places that cross between the shapes.
 */
function toLoose(nodes: ReadonlyArray<unknown>): Array<MdNode> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return structuredClone(nodes) as Array<MdNode>
}

function toMdast(nodes: MdNode | Array<MdNode>): never {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return nodes as never
}

interface MdNode {
  type: string
  value?: string
  name?: string | null
  attributes?: Array<unknown>
  data?: Record<string, unknown>
  children?: Array<MdNode>
}

function callout(type: CalloutType, title: string | undefined, children: Array<MdNode>): MdNode {
  const attributes: Array<MdxJsxAttributeUnion> = [
    { type: 'mdxJsxAttribute', name: 'type', value: type },
  ]
  if (title) {
    attributes.push({ type: 'mdxJsxAttribute', name: 'title', value: title })
  }
  return { type: 'mdxJsxFlowElement', name: 'Callout', attributes, children }
}

/** Removes the leading text matched by `pattern` from a paragraph; drops it if empty. */
function stripStart(paragraph: MdNode, length: number): MdNode | undefined {
  const children = [...(paragraph.children ?? [])]
  const first = children[0]!
  const value = first.value!.slice(length)
  if (value) {
    children[0] = { ...first, value }
  } else {
    children.shift()
  }
  return children.length > 0 ? { ...paragraph, children } : undefined
}

function stripEnd(paragraph: MdNode, match: RegExpExecArray): MdNode | undefined {
  const children = [...(paragraph.children ?? [])]
  const last = children.at(-1)!
  const value = last.value!.slice(0, match.index)
  if (value) {
    children[children.length - 1] = { ...last, value }
  } else {
    children.pop()
  }
  return children.length > 0 ? { ...paragraph, children } : undefined
}

function closeMatch(node: MdNode): RegExpExecArray | null {
  if (node.type !== 'paragraph') {
    return null
  }
  const last = node.children?.at(-1)
  return last?.type === 'text' ? CLOSE.exec(last.value ?? '') : null
}

/**
 * Rewrites `:::type[Title]` ... `:::` runs inside a list of block nodes.
 * Returns `undefined` when nothing changed.
 */
export function transformAdmonitions(blocks: Array<MdNode>): Array<MdNode> | undefined {
  let changed = false
  const out: Array<MdNode> = []

  for (let i = 0; i < blocks.length; i++) {
    const node = blocks[i]!
    const first = node.type === 'paragraph' ? node.children?.[0] : undefined
    const open = first?.type === 'text' ? OPEN.exec(first.value ?? '') : null
    const type = open ? TYPES[open[1]!.toLowerCase()] : undefined
    if (!open || !type) {
      const nested =
        node.children && node.type !== 'paragraph' ? transformAdmonitions(node.children) : undefined
      if (nested) {
        changed = true
        out.push({ ...node, children: nested })
      } else {
        out.push(node)
      }
      continue
    }

    // Find the closing marker, starting with the opening paragraph itself.
    let end = -1
    for (let j = i; j < blocks.length; j++) {
      const candidate = j === i ? stripStart(node, open[0].length) : blocks[j]!
      if (candidate && closeMatch(candidate)) {
        end = j
        break
      }
    }
    if (end === -1) {
      out.push(node)
      continue
    }

    const body: Array<MdNode> = []
    for (let j = i; j <= end; j++) {
      let block: MdNode | undefined = j === i ? stripStart(node, open[0].length) : blocks[j]!
      if (block && j === end) {
        block = stripEnd(block, closeMatch(block)!)
      }
      if (block) {
        body.push(block)
      }
    }
    out.push(callout(type, open[2]?.trim() || undefined, transformAdmonitions(body) ?? body))
    changed = true
    i = end
  }

  return changed ? out : undefined
}

/**
 * `> [!NOTE]` (GitHub alerts) and `:::note[Title]` ... `:::` blocks become
 * `<Callout type="info">`, like `remark-admonition` in Fumadocs. Unknown names
 * are left untouched.
 */
export function createCalloutPlugin(): MdastPluginDefinition {
  return defineMdastPlugin({
    name: 'pensolid:callout',
    before(root, ctx) {
      const blocks = toLoose(root.children)
      const next = transformAdmonitions(blocks)
      if (!next) {
        return
      }
      const [head, ...rest] = root.children
      if (!head) {
        return
      }
      ctx.replaceNode(head, toMdast(next))
      for (const node of rest) {
        ctx.removeNode(node)
      }
    },
    blockquote(node) {
      const children = toLoose(node.children)
      const first = children[0]
      const text = first?.type === 'paragraph' ? first.children?.[0] : undefined
      const match = text?.type === 'text' ? ALERT.exec(text.value ?? '') : null
      const type = match ? TYPES[match[1]!.toLowerCase()] : undefined
      if (!match || !type || !first) {
        return undefined
      }
      const stripped = stripStart(first, match[0].length)
      return toMdast(
        callout(type, undefined, stripped ? [stripped, ...children.slice(1)] : children.slice(1)),
      )
    },
  })
}
