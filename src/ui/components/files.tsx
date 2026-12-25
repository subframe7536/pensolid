import type { JSX } from '@solidjs/web'
import { Collapsible } from 'brace-ui/collapsible'

/** File tree, like `Files` in `fumadocs-ui`. */
export function Files(props: { children?: JSX.Element }): JSX.Element {
  return (
    <div class="ps-files" role="tree">
      {props.children}
    </div>
  )
}

export function File(props: { name: string }): JSX.Element {
  return (
    <div class="ps-file" role="treeitem">
      <span class="ps-icon-file" aria-hidden="true" />
      {props.name}
    </div>
  )
}

export function Folder(props: {
  name: string
  defaultOpen?: boolean
  children?: JSX.Element
}): JSX.Element {
  // Collapsible reads its root context; defer for the default MDX runtime.
  const folder = (): JSX.Element => (
    <Collapsible.Root class="ps-folder" defaultOpen={props.defaultOpen ?? false}>
      <Collapsible.Trigger class="ps-file ps-folder-trigger">
        <span class="ps-icon-folder" aria-hidden="true" />
        {props.name}
      </Collapsible.Trigger>
      <Collapsible.Panel class="ps-folder-panel">{props.children}</Collapsible.Panel>
    </Collapsible.Root>
  )
  return <>{folder}</>
}
