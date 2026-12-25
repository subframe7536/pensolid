import { useLocation } from '@solidjs/router'
import { createContext, useContext } from 'solid-js'

/** Normalizes a base to `/` or `/path/`. */
export function normalizeBase(base: string | undefined): string {
  if (!base || base === '/') {
    return '/'
  }
  const leading = base.startsWith('/') ? base : `/${base}`
  return leading.endsWith('/') ? leading : `${leading}/`
}

/** Prefixes a root-relative path (`/docs`) with `base`. Other URLs are returned as is. */
export function withBase(path: string, base: string): string {
  const normalized = normalizeBase(base)
  if (normalized === '/' || !path.startsWith('/') || path.startsWith('//')) {
    return path
  }
  if (path === normalized || path.startsWith(normalized)) {
    return path
  }
  return path === '/' ? normalized : `${normalized}${path.slice(1)}`
}

/** Removes `base` from a pathname (`/pensolid/docs` → `/docs`). */
export function stripBase(pathname: string, base: string): string {
  const normalized = normalizeBase(base)
  if (normalized === '/') {
    return pathname || '/'
  }
  const prefix = normalized.slice(0, -1)
  if (pathname === prefix || pathname === normalized) {
    return '/'
  }
  return pathname.startsWith(normalized) ? pathname.slice(prefix.length) : pathname || '/'
}

export const BaseContext = createContext<string>('/')

/** Site base path from `RootProvider basePath`. */
export function useBase(): string {
  return useContext(BaseContext)
}

/** Prefixes root-relative links with the site base. */
export function useLink(): (path: string) => string {
  const base = useBase()
  return (path) => withBase(path, base)
}

/**
 * Current pathname without the site base. The client router reports the full
 * URL path while prerendering runs at `/`, so comparisons use this.
 */
export function usePathname(): () => string {
  const location = useLocation()
  const base = useBase()
  return () => stripBase(location.pathname, base)
}
