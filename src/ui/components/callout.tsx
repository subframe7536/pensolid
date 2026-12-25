import type { JSX } from '@solidjs/web'
import { Show } from 'solid-js'

export type CalloutType = 'info' | 'warning' | 'warn' | 'error' | 'success' | 'idea'

export interface CalloutProps {
  /** @default 'info' */
  type?: CalloutType
  title?: JSX.Element
  children?: JSX.Element
}

export function Callout(props: CalloutProps): JSX.Element {
  const type = () => (props.type === 'warn' ? 'warning' : (props.type ?? 'info'))
  return (
    <div class="ps-callout" data-type={type()} role="note">
      <span class={['ps-callout-icon', `ps-icon-${type()}`]} aria-hidden="true" />
      <div class="ps-callout-body">
        <Show when={props.title}>
          <p class="ps-callout-title">{props.title}</p>
        </Show>
        {props.children}
      </div>
    </div>
  )
}
