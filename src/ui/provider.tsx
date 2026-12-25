import type { JSX } from '@solidjs/web'
import { Show, createSignal } from 'solid-js'

import type { SearchClient } from '../search'

import { BaseContext, normalizeBase } from './base'
import { I18nProvider } from './i18n'
import type { I18nProviderProps } from './i18n'
import { IconContext, defaultIconRenderer } from './icon'
import type { IconRenderer } from './icon'
import { SearchContext, SearchDialog } from './search'

export interface RootProviderProps {
  /** Renders icon names from frontmatter and `meta.json`. Defaults to UnoCSS icon classes. */
  icon?: IconRenderer
  /** Search client, e.g. from `createSearchFromSource()`. Omit to hide search. */
  search?: SearchClient
  /** Current language, language menu and translated UI strings. */
  i18n?: I18nProviderProps
  /**
   * Site base path when the site is not served from `/` (e.g. `/repo/` on
   * GitHub Pages). Links from the page tree and layouts get this prefix. Pass
   * `import.meta.env.BASE_URL`. @default '/'
   */
  basePath?: string
  children?: JSX.Element
}

/** Root of a pensolid app: icon renderer and search dialog. */
export function RootProvider(props: RootProviderProps): JSX.Element {
  const [open, setOpen] = createSignal(false)
  return (
    <BaseContext value={normalizeBase(props.basePath)}>
      <IconContext value={props.icon ?? defaultIconRenderer}>
        <I18nProvider i18n={props.i18n}>
          <SearchContext value={{ enabled: props.search !== undefined, open, setOpen }}>
            {props.children}
            <Show when={props.search}>
              {(client) => <SearchDialog client={client()} open={open} onOpenChange={setOpen} />}
            </Show>
          </SearchContext>
        </I18nProvider>
      </IconContext>
    </BaseContext>
  )
}
