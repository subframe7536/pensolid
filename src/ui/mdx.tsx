import { dynamic } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { Show, omit } from 'solid-js'

import { Accordion, Accordions } from './components/accordion'
import { Callout } from './components/callout'
import { Card, Cards } from './components/card'
import { CodeBlock } from './components/codeblock'
import { File, Files, Folder } from './components/files'
import { Step, Steps } from './components/steps'
import { Tab, Tabs } from './components/tabs'
import { TypeTable } from './components/type-table'

type HeadingTag = 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
type HeadingProps = JSX.HTMLAttributes<HTMLHeadingElement>

/** Heading that links to itself when it has an `id`. */
function anchored(tag: HeadingTag) {
  const Heading = dynamic(() => tag)
  return (props: HeadingProps): JSX.Element => {
    const rest = omit(props, 'children')
    return (
      <Heading {...rest}>
        <Show when={typeof props.id === 'string' && props.id} fallback={props.children}>
          {(id) => (
            <a href={`#${id()}`} class="ps-heading-anchor">
              {props.children}
            </a>
          )}
        </Show>
      </Heading>
    )
  }
}

/**
 * Default MDX component overrides, like `fumadocs-ui/mdx`. Spread into
 * `useMDXComponents()` in `mdx-components.tsx`.
 */
export const defaultMdxComponents = {
  Accordion,
  Accordions,
  Callout,
  File,
  Files,
  Folder,
  Card,
  Cards,
  CodeBlock,
  Step,
  Steps,
  Tab,
  Tabs,
  TypeTable,
  h2: anchored('h2'),
  h3: anchored('h3'),
  h4: anchored('h4'),
  h5: anchored('h5'),
  h6: anchored('h6'),
  table: (props: JSX.HTMLAttributes<HTMLTableElement>) => (
    <div class="ps-table-wrapper">
      <table {...props} />
    </div>
  ),
}
