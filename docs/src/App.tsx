import '@subf/unocss/reset-tailwind-v4.css'
import 'uno.css'

import type { JSX } from '@solidjs/web'
import { RootProvider } from 'pensolid/ui'
import { announceRoutes, createFileRouter } from 'solid-file-router'

import { search } from './search'
import { source } from './source'

const Router = createFileRouter()

export default function App(): JSX.Element {
  // `/docs/*slug` is dynamic, so tell the SSG crawler about every page.
  announceRoutes(source.getPages().map((page) => page.url))
  return <Router>{(props) => <RootProvider search={search}>{props.children}</RootProvider>}</Router>
}
