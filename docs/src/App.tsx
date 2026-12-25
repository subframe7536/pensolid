import '@subf/unocss/reset-tailwind-v4.css'
import 'uno.css'

import { useLocation } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import { getLocaleFromPath } from 'pensolid/source'
import { RootProvider } from 'pensolid/ui'
import { announceRoutes, createFileRouter } from 'solid-file-router'
import type { FileRouterOptions } from 'solid-file-router'

import { i18n, locales, translations } from './i18n'
import { search } from './search'
import { source } from './source'

const BASE = import.meta.env.BASE_URL

// Prerendering requests base-less paths, so only the client router uses the base.
const Router = createFileRouter({
  // `routes` is filled in by `createFileRouter()`; the option type still lists it.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  router: { base: import.meta.env.SSR ? '/' : BASE } as FileRouterOptions['router'],
})

function Providers(props: { children?: JSX.Element }): JSX.Element {
  const location = useLocation()
  const locale = () => getLocaleFromPath(location.pathname, i18n)
  return (
    <RootProvider
      search={search}
      basePath={BASE}
      i18n={{
        get locale() {
          return locale()
        },
        get translations() {
          return translations[locale()]
        },
        locales,
        config: i18n,
      }}
    >
      {props.children}
    </RootProvider>
  )
}

export default function App(): JSX.Element {
  // `/docs/*slug` is dynamic, so tell the SSG crawler about every page in every language.
  announceRoutes(source.getLanguages().flatMap((entry) => entry.pages.map((page) => page.url)))
  return <Router>{(props) => <Providers>{props.children}</Providers>}</Router>
}
