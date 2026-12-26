import type { JSX } from '@solidjs/web'
import { Show } from 'solid-js'

import { useLink } from '../base'
import { Icon } from '../icon'

export function Cards(props: { children?: JSX.Element }): JSX.Element {
  return <div class="ps-cards">{props.children}</div>
}

export interface CardProps {
  title: JSX.Element
  description?: JSX.Element
  href?: string
  /** Icon name (see `RootProvider` `icon`). */
  icon?: string
  external?: boolean
  children?: JSX.Element
}

export function Card(props: CardProps): JSX.Element {
  const link = useLink()
  const body = (): JSX.Element => (
    <>
      <Show when={props.icon}>
        <span class="ps-card-icon">
          <Icon name={props.icon} />
        </span>
      </Show>
      <p class="ps-card-title">{props.title}</p>
      <Show when={props.description}>
        <p class="ps-card-description">{props.description}</p>
      </Show>
      <Show when={props.children}>
        <div class="ps-card-description">{props.children}</div>
      </Show>
    </>
  )
  return (
    <Show when={props.href} fallback={<div class="ps-card">{body()}</div>}>
      {(href) => (
        <a
          href={props.external ? href() : link(href())}
          class="ps-card"
          data-link=""
          target={props.external ? '_blank' : undefined}
          rel={props.external ? 'noreferrer noopener' : undefined}
        >
          {body()}
        </a>
      )}
    </Show>
  )
}
