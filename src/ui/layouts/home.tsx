import { useHead } from '@solidjs/web'
import type { JSX } from '@solidjs/web'

import { useLink } from '../base'
import { useI18n } from '../i18n'

import { Header } from './shared'
import type { BaseLayoutProps } from './shared'

export interface HomeLayoutProps extends BaseLayoutProps {
  children?: JSX.Element
}

/** Layout for landing and other non-docs pages, like `HomeLayout` in `fumadocs-ui`. */
export function HomeLayout(props: HomeLayoutProps): JSX.Element {
  return (
    <div class="ps-home">
      <Header nav={props.nav} links={props.links} githubUrl={props.githubUrl} />
      <main class="ps-home-main">{props.children}</main>
    </div>
  )
}

/** Page for unknown URLs. */
export function NotFound(props: {
  title?: JSX.Element
  description?: JSX.Element
  href?: string
}): JSX.Element {
  const i18n = useI18n()
  const link = useLink()
  // Keeps the page out of search engines and the generated sitemap.
  useHead({ tag: 'meta', key: 'name:robots', props: { name: 'robots', content: 'noindex' } })
  return (
    <div class="ps-not-found">
      <p class="ps-not-found-code">404</p>
      <h1 class="ps-not-found-title">{props.title ?? i18n.text().notFound}</h1>
      <p class="ps-not-found-description">{props.description ?? i18n.text().notFoundDescription}</p>
      <a href={link(props.href ?? '/')} class="ps-not-found-link">
        {i18n.text().backToHome}
      </a>
    </div>
  )
}
