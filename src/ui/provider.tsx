import type { JSX } from '@solidjs/web'

export interface RootProviderProps {
  children?: JSX.Element
}

/**
 * Root of a pensolid app. Holds app-wide providers (search and i18n land here
 * in later versions); theme state lives on `<html class="dark">`.
 */
export function RootProvider(props: RootProviderProps): JSX.Element {
  return <>{props.children}</>
}
