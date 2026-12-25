import type { JSX } from '@solidjs/web'
import { Show, createSignal } from 'solid-js'

import type { SearchClient } from '../search'

import { IconContext, defaultIconRenderer } from './icon'
import type { IconRenderer } from './icon'
import { SearchContext, SearchDialog } from './search'

export interface RootProviderProps {
  /** Renders icon names from frontmatter and `meta.json`. Defaults to UnoCSS icon classes. */
  icon?: IconRenderer
  /** Search client, e.g. from `createSearchFromSource()`. Omit to hide search. */
  search?: SearchClient
  children?: JSX.Element
}

/** Root of a pensolid app: icon renderer and search dialog. */
export function RootProvider(props: RootProviderProps): JSX.Element {
  const [open, setOpen] = createSignal(false)
  return (
    <IconContext value={props.icon ?? defaultIconRenderer}>
      <SearchContext value={{ enabled: props.search !== undefined, open, setOpen }}>
        {props.children}
        <Show when={props.search}>
          {(client) => <SearchDialog client={client()} open={open} onOpenChange={setOpen} />}
        </Show>
      </SearchContext>
    </IconContext>
  )
}
