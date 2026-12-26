import { defineMdastPlugin } from 'satteri'
import type { MdastPluginEntry, MdxJsxAttributeUnion } from 'satteri'

import { toLoose, toMdast } from './utils'

export interface ImagePluginOptions {
  /** Module exporting the `Image` component. @default 'pensolid/ui/image' */
  component?: string
}

const LOCAL_IMAGE = /\.(?:png|jpe?g|jfif|webp|gif|avif|tiff?)$/i
const HAS_SCHEME = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i

/**
 * Local images go through `@solidjs/image`, so they get resized variants and a
 * reserved aspect ratio. Absolute paths (served from `public/`) and remote URLs
 * stay plain `<img>`.
 */
export function isLocalImage(url: string): boolean {
  const path = url.split(/[?#]/)[0] ?? ''
  return !HAS_SCHEME.test(url) && !url.startsWith('/') && LOCAL_IMAGE.test(path)
}

function toSpecifier(url: string): string {
  const path = url.split(/[?#]/)[0]!
  const relative = path.startsWith('./') || path.startsWith('../') ? path : `./${path}`
  return `${decodeURI(relative)}?image`
}

interface ImageNode {
  type: string
  url?: string
  alt?: string | null
  title?: string | null
  value?: string
}

/** The local image when it is a paragraph's only content. */
function soleImage(children: ReadonlyArray<unknown>): ImageNode | undefined {
  const nodes = toLoose(children).filter(
    (child) => !(child.type === 'text' && !child.value?.trim()),
  )
  const only = nodes.length === 1 ? nodes[0] : undefined
  return only?.type === 'image' && only.url && isLocalImage(only.url) ? only : undefined
}

/**
 * Replaces `![alt](./image.png)` with `<Image image={import} alt>`, like
 * `remark-image` in Fumadocs. A paragraph holding only an image becomes the
 * image itself, so the `<picture>` is not nested in `<p>`.
 */
export function createImagePlugin(options: ImagePluginOptions = {}): MdastPluginEntry {
  const component = options.component ?? 'pensolid/ui/image'

  // A factory runs once per document, so names and imports stay per file.
  return (ctx) => {
    // Remote pages (`pensolid-remote:` modules) have no folder to resolve
    // relative images against; leave them as plain `<img>`.
    if (ctx.fileURL?.pathname.includes('pensolid-remote:')) {
      return null
    }
    const names = new Map<string, string>()
    const nameFor = (url: string): string => {
      const specifier = toSpecifier(url)
      let name = names.get(specifier)
      if (!name) {
        name = `__ps_image_${names.size}`
        names.set(specifier, name)
      }
      return name
    }
    const element = (type: 'mdxJsxFlowElement' | 'mdxJsxTextElement', node: ImageNode) => {
      const attributes: Array<MdxJsxAttributeUnion> = [
        {
          type: 'mdxJsxAttribute',
          name: 'image',
          value: { type: 'mdxJsxAttributeValueExpression', value: nameFor(node.url!) },
        },
        { type: 'mdxJsxAttribute', name: 'alt', value: node.alt ?? '' },
      ]
      if (node.title) {
        attributes.push({ type: 'mdxJsxAttribute', name: 'title', value: node.title })
      }
      return { type, name: '__PensolidImage', attributes, children: [] }
    }

    return defineMdastPlugin({
      name: 'pensolid:image',
      paragraph(node) {
        const only = soleImage(node.children)
        return only ? toMdast(element('mdxJsxFlowElement', only)) : undefined
      },
      image(node, ctx) {
        const parent = ctx.parent(node)
        // Handled by the paragraph visitor above.
        if (parent?.type === 'paragraph' && soleImage(parent.children)) {
          return undefined
        }
        return isLocalImage(node.url) ? toMdast(element('mdxJsxTextElement', node)) : undefined
      },
      after(root, ctx) {
        if (names.size === 0) {
          return
        }
        const imports = [
          `import { Image as __PensolidImage } from ${JSON.stringify(component)}`,
          ...[...names].map(
            ([specifier, name]) => `import ${name} from ${JSON.stringify(specifier)}`,
          ),
        ]
        ctx.prependChild(root, toMdast({ type: 'mdxjsEsm', value: imports.join('\n') }))
      },
    })
  }
}
