import type { JSX } from '@solidjs/web'
import { Show, createSignal, onSettled } from 'solid-js'

export interface BannerProps {
  /** Makes the banner dismissible and remembers the choice under this id. */
  id?: string
  children?: JSX.Element
}

const storageKey = (id: string): string => `pensolid-banner:${id}`

/**
 * Bar above the header, like `Banner` in `fumadocs-ui`. With an `id`, a
 * dismissed banner stays hidden; an inline script hides it before paint.
 */
export function Banner(props: BannerProps): JSX.Element {
  const [open, setOpen] = createSignal(true)
  onSettled(() => {
    if (props.id && localStorage.getItem(storageKey(props.id)) === 'closed') {
      setOpen(false)
    }
  })
  return (
    <Show when={open()}>
      <div class="ps-banner" id={props.id ? `ps-banner-${props.id}` : undefined}>
        <Show when={props.id}>
          {(id) => (
            <script>{`try{localStorage.getItem(${JSON.stringify(storageKey(id()))})==='closed'&&document.currentScript.parentElement.setAttribute('hidden','')}catch(e){}`}</script>
          )}
        </Show>
        <div class="ps-banner-content">{props.children}</div>
        <Show when={props.id}>
          {(id) => (
            <button
              type="button"
              class="ps-banner-close"
              aria-label="Close banner"
              onClick={() => {
                localStorage.setItem(storageKey(id()), 'closed')
                setOpen(false)
              }}
            >
              <span class="ps-icon-close" aria-hidden="true" />
            </button>
          )}
        </Show>
      </div>
    </Show>
  )
}
