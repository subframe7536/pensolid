import { useNavigate } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import { Dialog } from 'brace-ui/dialog'
import { For, Show, createContext, createSignal, onSettled, useContext } from 'solid-js'
import type { Accessor } from 'solid-js'

import type { SearchClient, SearchResult } from '../search'

import { useLink } from './base'
import { useI18n } from './i18n'

export interface SearchContextValue {
  enabled: boolean
  open: Accessor<boolean>
  setOpen: (open: boolean) => void
}

export const SearchContext = createContext<SearchContextValue>({
  enabled: false,
  open: () => false,
  setOpen: () => {},
})

export function useSearchContext(): SearchContextValue {
  return useContext(SearchContext)
}

/** Header button that opens the search dialog. Renders nothing without search. */
export function SearchToggle(props: { class?: string }): JSX.Element {
  const search = useSearchContext()
  const i18n = useI18n()
  return (
    <Show when={search.enabled}>
      <button
        type="button"
        class={['ps-search-toggle', props.class]}
        aria-label={i18n.text().search}
        onClick={() => search.setOpen(true)}
      >
        <span class="ps-icon-search" aria-hidden="true" />
        <span class="ps-search-toggle-text">{i18n.text().search}</span>
        <kbd class="ps-search-toggle-kbd">⌘K</kbd>
      </button>
    </Show>
  )
}

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

export interface SearchDialogProps {
  client: SearchClient
  open: Accessor<boolean>
  onOpenChange: (open: boolean) => void
  /** Debounce before searching, in ms. @default 100 */
  delay?: number
}

/** Search dialog with keyboard navigation, like the default dialog in `fumadocs-ui`. */
export function SearchDialog(props: SearchDialogProps): JSX.Element {
  const navigate = useNavigate()
  const link = useLink()
  const i18n = useI18n()
  const [query, setQuery] = createSignal('')
  const [results, setResults] = createSignal<Array<SearchResult>>([])
  const [active, setActive] = createSignal(0)
  const [loading, setLoading] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let latest = 0

  const update = async (value: string): Promise<void> => {
    const id = ++latest
    setLoading(true)
    const next = await props.client.search(value, { locale: i18n.locale() })
    // Drop results of queries that were typed over.
    if (id === latest) {
      setResults(next)
      setActive(0)
      setLoading(false)
    }
  }

  const run = (value: string): void => {
    setQuery(value)
    clearTimeout(timer)
    timer = setTimeout(() => {
      void update(value)
    }, props.delay ?? 100)
  }

  const go = (result: SearchResult | undefined): void => {
    if (!result) {
      return
    }
    props.onOpenChange(false)
    // Router v2 treats a leading `/` as a full document path, so add the base.
    navigate(link(result.url))
  }

  const onKeyDown = (event: KeyboardEvent): void => {
    const count = results().length
    if (event.key === 'ArrowDown' && count > 0) {
      event.preventDefault()
      setActive((active() + 1) % count)
    } else if (event.key === 'ArrowUp' && count > 0) {
      event.preventDefault()
      setActive((active() - 1 + count) % count)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      go(results()[active()])
    }
  }

  const onGlobalKey = (event: KeyboardEvent): void => {
    const mod = event.metaKey || event.ctrlKey
    if (
      (mod && event.key.toLowerCase() === 'k') ||
      (event.key === '/' && !isEditable(event.target))
    ) {
      event.preventDefault()
      props.onOpenChange(!props.open())
    }
  }

  onSettled(() => {
    document.addEventListener('keydown', onGlobalKey)
    return () => {
      document.removeEventListener('keydown', onGlobalKey)
      clearTimeout(timer)
    }
  })

  return (
    <Dialog.Root open={props.open()} onOpenChange={(open) => props.onOpenChange(open)}>
      <Dialog.Portal>
        <Dialog.Backdrop class="ps-dialog-backdrop" />
        <Dialog.Viewport class="ps-search-viewport">
          <Dialog.Popup class="ps-search-dialog" aria-label={i18n.text().search}>
            <div class="ps-search-input-row">
              <span class="ps-icon-search" aria-hidden="true" />
              <input
                class="ps-search-input"
                type="search"
                placeholder={i18n.text().search}
                aria-label={i18n.text().search}
                aria-controls="ps-search-results"
                aria-activedescendant={
                  results().length > 0 ? `ps-search-result-${active()}` : undefined
                }
                autofocus
                value={query()}
                onInput={(event) => run(event.currentTarget.value)}
                onKeyDown={onKeyDown}
              />
              <Dialog.Close class="ps-search-close">Esc</Dialog.Close>
            </div>
            <ul
              id="ps-search-results"
              class="ps-search-results"
              role="listbox"
              aria-label="Results"
            >
              <Show when={query().trim() && !loading() && results().length === 0}>
                <li class="ps-search-empty">{i18n.text().searchNoResult}</li>
              </Show>
              <For each={results()}>
                {(result, index) => (
                  <li
                    id={`ps-search-result-${index()}`}
                    role="option"
                    aria-selected={active() === index() ? 'true' : 'false'}
                    class="ps-search-result"
                    data-type={result.type}
                    data-ps-active={active() === index() ? '' : undefined}
                    onPointerMove={() => {
                      setActive(index())
                    }}
                    onClick={() => go(result)}
                  >
                    <span
                      class={[
                        'ps-search-result-icon',
                        `ps-icon-${result.type === 'page' ? 'file' : result.type === 'heading' ? 'hash' : 'text'}`,
                      ]}
                      aria-hidden="true"
                    />
                    <span class="ps-search-result-text">{result.content}</span>
                  </li>
                )}
              </For>
            </ul>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
