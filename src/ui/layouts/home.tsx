import type { JSX } from '@solidjs/web'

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
  return (
    <div class="ps-not-found">
      <p class="ps-not-found-code">404</p>
      <h1 class="ps-not-found-title">{props.title ?? 'Page not found'}</h1>
      <p class="ps-not-found-description">
        {props.description ?? 'The page you are looking for does not exist.'}
      </p>
      <a href={props.href ?? '/'} class="ps-not-found-link">
        Back to home
      </a>
    </div>
  )
}
