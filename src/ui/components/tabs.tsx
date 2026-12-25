import type { JSX } from '@solidjs/web'
import { Tabs as BaseTabs } from 'brace-ui/tabs'
import { For, createSignal, onSettled } from 'solid-js'
import type { Accessor, Setter } from 'solid-js'

type Signal = [Accessor<string | undefined>, Setter<string | undefined>]

// Shared per `groupId`, so every tab group with the same id switches together.
const groups = new Map<string, Signal>()

function groupSignal(id: string): Signal {
  let signal = groups.get(id)
  if (!signal) {
    const [value, setValue] = createSignal<string | undefined>(undefined)
    signal = [value, setValue]
    groups.set(id, signal)
  }
  return signal
}

const storageKey = (id: string): string => `pensolid-tabs:${id}`

export interface TabsProps {
  /** Tab labels; each `<Tab value>` must match one of them. */
  items: Array<string>
  /** @default 0 */
  defaultIndex?: number
  /** Tabs with the same id stay in sync. */
  groupId?: string
  /** Remember the selection in `localStorage` (needs `groupId`). */
  persist?: boolean
  children?: JSX.Element
}

/** Tabs for MDX, like `Tabs` in `fumadocs-ui`. Panels stay mounted so content is in the HTML. */
export function Tabs(props: TabsProps): JSX.Element {
  const [local, setLocal] = createSignal<string>()
  // `groupId` and `persist` are read once: a tab group does not change groups.
  // oxlint-disable-next-line subf/solid-reactivity
  const shared = props.groupId ? groupSignal(props.groupId) : undefined
  const selected = (): string | undefined => {
    const value = shared?.[0]() ?? local()
    return value !== undefined && props.items.includes(value)
      ? value
      : props.items[props.defaultIndex ?? 0]
  }
  const select = (value: string): void => {
    setLocal(value)
    shared?.[1](value)
    if (props.persist && props.groupId) {
      try {
        localStorage.setItem(storageKey(props.groupId), value)
      } catch {
        // Ignore unavailable storage.
      }
    }
  }

  onSettled(() => {
    if (!props.persist || !props.groupId || shared?.[0]() !== undefined) {
      return
    }
    try {
      const stored = localStorage.getItem(storageKey(props.groupId))
      if (stored && props.items.includes(stored)) {
        shared?.[1](stored)
      }
    } catch {
      // Ignore unavailable storage.
    }
  })

  return (
    <BaseTabs.Root
      class="ps-tabs"
      value={selected()}
      onValueChange={(value) => select(String(value))}
    >
      <BaseTabs.List class="ps-tabs-list">
        <For each={props.items}>
          {(item) => (
            <BaseTabs.Tab value={item} class="ps-tabs-trigger">
              {item}
            </BaseTabs.Tab>
          )}
        </For>
      </BaseTabs.List>
      {props.children}
    </BaseTabs.Root>
  )
}

export interface TabProps {
  value: string
  children?: JSX.Element
}

export function Tab(props: TabProps): JSX.Element {
  // The default MDX runtime creates children before their parent, so this
  // component runs outside `<Tabs>`. Returning a function defers the panel until
  // `<Tabs>` inserts it, where the tabs context is available.
  const panel = (): JSX.Element => (
    <BaseTabs.Panel value={props.value} keepMounted class="ps-tabs-panel">
      {props.children}
    </BaseTabs.Panel>
  )
  return <>{panel}</>
}
