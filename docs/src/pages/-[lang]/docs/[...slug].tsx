import { dynamic, useHead } from '@solidjs/web'
import { getOgImageUrl, localizePath } from 'pensolid/source'
import { NotFound, withBase } from 'pensolid/ui'
import { definePage } from 'solid-file-router'
import { Show, createMemo } from 'solid-js'

import { i18n } from '../../../i18n'
import { source } from '../../../source'

export default definePage((props) => {
  const lang = () => props.params.lang ?? 'en'
  const page = createMemo(() =>
    source.getPage(props.params.slug?.split('/').filter(Boolean), lang()),
  )
  // Swaps the lazily loaded MDX body when the route changes. Don't wrap it in
  // another <Loading>: with Solid 2.0.6 that made hydration render the
  // prerendered body a second time.
  const Body = dynamic(() => page()?.data.body)

  useHead(() => {
    const current = page()
    const title = `${current?.data.title ?? 'Not Found'} | pensolid`
    const tags = [
      { tag: 'title' as const, key: 'title', props: { children: title } },
      {
        tag: 'meta' as const,
        key: 'name:description',
        props: { name: 'description', content: current?.data.description ?? '' },
      },
      {
        tag: 'meta' as const,
        key: 'property:og:title',
        props: { property: 'og:title', content: title },
      },
    ]
    if (current) {
      // OG images are generated for the default language.
      const image = withBase(
        getOgImageUrl(localizePath(current.url, i18n.defaultLanguage, i18n)),
        import.meta.env.BASE_URL,
      )
      tags.push({
        tag: 'meta' as const,
        key: 'property:og:image',
        props: { property: 'og:image', content: image },
      })
    }
    return tags
  })

  return (
    <Show when={page()} fallback={<NotFound href="/docs" />}>
      <Body />
    </Show>
  )
})
