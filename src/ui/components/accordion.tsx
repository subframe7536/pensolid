import type { JSX } from '@solidjs/web'
import { Accordion as BaseAccordion } from 'brace-ui/accordion'

export interface AccordionsProps {
  /** Allow several items open at once. @default false */
  multiple?: boolean
  children?: JSX.Element
}

/** Group of `<Accordion>` items, like `Accordions` in `fumadocs-ui`. */
export function Accordions(props: AccordionsProps): JSX.Element {
  return (
    <BaseAccordion.Root class="ps-accordions" multiple={props.multiple ?? false}>
      {props.children}
    </BaseAccordion.Root>
  )
}

export interface AccordionProps {
  title: JSX.Element
  /** Item value; defaults to a generated id. */
  value?: string
  children?: JSX.Element
}

export function Accordion(props: AccordionProps): JSX.Element {
  // Like `Tab`, defer rendering so the item runs inside `<Accordions>` even
  // with the default MDX runtime, which creates children first.
  const item = (): JSX.Element => (
    <BaseAccordion.Item class="ps-accordion" value={props.value}>
      <BaseAccordion.Header class="ps-accordion-header">
        <BaseAccordion.Trigger class="ps-accordion-trigger">
          {props.title}
          <span class="ps-icon-chevron ps-accordion-chevron" aria-hidden="true" />
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel class="ps-accordion-panel" keepMounted>
        <div class="ps-accordion-content">{props.children}</div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  )
  return <>{item}</>
}
