import type { JSX } from '@solidjs/web'
import { Show, createContext, useContext } from 'solid-js'

/** Turns an icon name from frontmatter or `meta.json` into an element. */
export type IconRenderer = (name: string) => JSX.Element

/**
 * Default renderer: the icon name is used as a class, so UnoCSS icon classes
 * like `i-lucide-book` work out of the box with `presetIcons()`.
 */
export const defaultIconRenderer: IconRenderer = (name) => (
  <span class={['ps-icon-slot', name]} aria-hidden="true" />
)

export const IconContext = createContext<IconRenderer>(defaultIconRenderer)

export function Icon(props: { name?: string }): JSX.Element {
  const render = useContext(IconContext)
  return <Show when={props.name}>{(name) => render(name())}</Show>
}
