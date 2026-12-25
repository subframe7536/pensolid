import type { JSX } from '@solidjs/web'
import { Breadcrumbs } from 'brace-ui/breadcrumbs'
import { For, Show, createMemo } from 'solid-js'

import { getBreadcrumbItems } from '../../breadcrumb'
import type { BreadcrumbOptions } from '../../breadcrumb'
import { useLink, usePathname } from '../base'
import { useTreeContext } from '../context'

/**
 * Breadcrumb for the current page, built from the page tree. Unlike
 * `getBreadcrumbItems()`, `includeRoot` defaults to `true` so pages directly
 * inside a sidebar tab still show where they are.
 */
export function PageBreadcrumb(props: BreadcrumbOptions): JSX.Element {
  const { tree } = useTreeContext()
  const pathname = usePathname()
  const link = useLink()
  const items = createMemo(() =>
    getBreadcrumbItems(pathname(), tree(), {
      includeRoot: props.includeRoot ?? true,
      includePage: props.includePage,
    }),
  )

  return (
    <Show when={items().length > 0}>
      <Breadcrumbs.Root class="ps-breadcrumb">
        <Breadcrumbs.List class="ps-breadcrumb-list">
          <For each={items()}>
            {(item, index) => (
              <>
                <Show when={index() > 0}>
                  <Breadcrumbs.Separator class="ps-breadcrumb-separator">
                    <span class="ps-icon-chevron" aria-hidden="true" />
                  </Breadcrumbs.Separator>
                </Show>
                <Breadcrumbs.Item class="ps-breadcrumb-item">
                  <Show when={item.url} fallback={<span>{item.name}</span>}>
                    {(url) => (
                      <Breadcrumbs.Link href={link(url())} class="ps-breadcrumb-link">
                        {item.name}
                      </Breadcrumbs.Link>
                    )}
                  </Show>
                </Breadcrumbs.Item>
              </>
            )}
          </For>
        </Breadcrumbs.List>
      </Breadcrumbs.Root>
    </Show>
  )
}
