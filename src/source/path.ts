export function normalizePath(path: string): string {
  return path
    .replaceAll('\\', '/')
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.')
    .join('/')
}

export function dirname(path: string): string {
  const idx = path.lastIndexOf('/')
  return idx === -1 ? '' : path.slice(0, idx)
}

export function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/** File name without its extension (`intro.mdx` → `intro`). */
export function stem(path: string): string {
  const name = basename(path)
  const dot = name.lastIndexOf('.')
  return dot <= 0 ? name : name.slice(0, dot)
}

export function joinPath(...parts: Array<string>): string {
  const out: Array<string> = []
  for (const segment of parts.join('/').split('/')) {
    if (segment === '' || segment === '.') {
      continue
    }
    if (segment === '..') {
      out.pop()
    } else {
      out.push(segment)
    }
  }
  return out.join('/')
}

/** `getting-started` → `Getting Started` */
export function pathToName(name: string): string {
  return name
    .replace(/^\((.+)\)$/, '$1')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join(' ')
}

const GROUP_SEGMENT = /^\(.+\)$/

/** Default slug mapping: drops the extension, `(group)` folders and a trailing `index`. */
export function getSlugs(path: string): Array<string> {
  const segments = normalizePath(path).split('/')
  const last = segments.length - 1
  segments[last] = stem(segments[last]!)
  const slugs = segments.filter((segment) => !GROUP_SEGMENT.test(segment))
  if (slugs.at(-1) === 'index') {
    slugs.pop()
  }
  return slugs
}

export function joinUrl(base: string, slugs: Array<string>): string {
  const segments = [...base.split('/'), ...slugs].filter(Boolean)
  return `/${segments.map((segment) => encodeURI(segment)).join('/')}`
}

/**
 * URL of the Open Graph image `pensolid({ og })` writes for a page URL
 * (`/docs/a` → `/og/docs/a.png`).
 */
export function getOgImageUrl(url: string, dir = 'og'): string {
  return `/${dir}/${url.replaceAll(/^\/+|\/+$/g, '') || 'index'}.png`
}
