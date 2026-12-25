import { DocsBody, DocsDescription, DocsPage, DocsTitle, defaultMdxComponents } from 'pensolid/ui'
import type { MDXComponents, MdxWrapperProps } from 'solid-file-router/mdx'
import { Show } from 'solid-js'

type Frontmatter = {
  title?: string
  description?: string
}

export function useMDXComponents(components: MDXComponents = {}): MDXComponents {
  return {
    ...defaultMdxComponents,
    // Every compiled MDX body renders inside the docs page shell, which gets
    // the page headings for the table of contents.
    wrapper: (props: MdxWrapperProps<Frontmatter>) => (
      <DocsPage toc={props.headings}>
        <Show when={props.frontmatter.title}>{(title) => <DocsTitle>{title()}</DocsTitle>}</Show>
        <Show when={props.frontmatter.description}>
          {(description) => <DocsDescription>{description()}</DocsDescription>}
        </Show>
        <DocsBody>{props.children}</DocsBody>
      </DocsPage>
    ),
    ...components,
  }
}
