import type { JSX } from '@solidjs/web'

/** Numbered steps. Put a heading at the start of each `<Step>`. */
export function Steps(props: { children?: JSX.Element }): JSX.Element {
  return <div class="ps-steps">{props.children}</div>
}

export function Step(props: { children?: JSX.Element }): JSX.Element {
  return <div class="ps-step">{props.children}</div>
}
