import type { JSX } from '@solidjs/web'

import { IconContext, defaultIconRenderer } from './icon'
import type { IconRenderer } from './icon'

export interface RootProviderProps {
  /** Renders icon names from frontmatter and `meta.json`. Defaults to UnoCSS icon classes. */
  icon?: IconRenderer
  children?: JSX.Element
}

/**
 * Root of a pensolid app. Theme state lives on `<html class="dark">`; search
 * and i18n providers land here in later versions.
 */
export function RootProvider(props: RootProviderProps): JSX.Element {
  return <IconContext value={props.icon ?? defaultIconRenderer}>{props.children}</IconContext>
}
