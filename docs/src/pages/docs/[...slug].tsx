import { dynamic, useHead } from '@solidjs/web'
import { definePage } from 'solid-file-router'
import { Show, createMemo } from 'solid-js'

import { source } from '../../source'

export default definePage((props) => {
  const page = createMemo(() => source.getPage(props.params.slug?.split('/').filter(Boolean)))
  // Swaps the lazily loaded MDX body when the route changes. Don't wrap it in
  // another <Loading>: with Solid 2.0.6 that made hydration render the
  // prerendered body a second time.
  const Body = dynamic(() => page()?.data.body)

  useHead(() => [
    {
      tag: 'title',
      key: 'title',
      props: { children: `${page()?.data.title ?? 'Not Found'} | pensolid` },
    },
    {
      tag: 'meta',
      key: 'name:description',
      props: { name: 'description', content: page()?.data.description ?? '' },
    },
  ])

  return (
    <Show when={page()} fallback={<p class="p-8 text-[var(--ps-muted-fg)]">Page not found.</p>}>
      <Body />
    </Show>
  )
})
