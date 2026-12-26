import type { JSX } from '@solidjs/web'
import { For, Show } from 'solid-js'

export interface TypeNode {
  /** Type as written, e.g. `string | number`. */
  type: string
  description?: JSX.Element
  default?: string
  required?: boolean
  deprecated?: boolean
}

/** Renders `code` spans in plain-text descriptions (as read from JSDoc). */
function Description(props: { value: JSX.Element }): JSX.Element {
  return (
    <Show when={typeof props.value === 'string' && props.value} fallback={props.value}>
      {(text) => (
        <For each={text().split(/(`[^`]+`)/)}>
          {(part) => (
            <Show when={part.startsWith('`') && part.endsWith('`')} fallback={part}>
              <code>{part.slice(1, -1)}</code>
            </Show>
          )}
        </For>
      )}
    </Show>
  )
}

export interface TypeTableProps {
  /** Property name to its type, like `TypeTable` in `fumadocs-ui`. */
  type: Record<string, TypeNode>
}

/** Table of properties. `<AutoTypeTable>` in MDX fills it from TypeScript at build time. */
export function TypeTable(props: TypeTableProps): JSX.Element {
  return (
    <div class="ps-type-table">
      <table>
        <thead>
          <tr>
            <th>Prop</th>
            <th>Type</th>
            <th>Default</th>
          </tr>
        </thead>
        <tbody>
          <For each={Object.entries(props.type)}>
            {([name, node]) => (
              <tr data-deprecated={node.deprecated ? '' : undefined}>
                <td>
                  <code class="ps-type-table-name">
                    {name}
                    <Show when={node.required}>
                      <span class="ps-type-table-required" title="Required">
                        *
                      </span>
                    </Show>
                  </code>
                  <Show when={node.description}>
                    <div class="ps-type-table-description">
                      <Description value={node.description} />
                    </div>
                  </Show>
                </td>
                <td>
                  <code class="ps-type-table-type">{node.type}</code>
                </td>
                <td>
                  <Show when={node.default} fallback={<span class="ps-type-table-empty">-</span>}>
                    <code>{node.default}</code>
                  </Show>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  )
}
