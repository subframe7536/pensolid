import { useLocation } from '@solidjs/router'
import { DocsBody, DocsDescription, DocsPage, DocsTitle, defaultMdxComponents } from 'pensolid/ui'
import type { MDXComponents, MdxWrapperProps } from 'solid-file-router/mdx'
import { Show, createMemo } from 'solid-js'

import { source } from './source'

type Frontmatter = {
  title?: string
  description?: string
}

function DocsWrapper(props: MdxWrapperProps<Frontmatter>) {
  const location = useLocation()
  const page = createMemo(() => source.getPageByHref(location.pathname)?.page)
  const lastModified = () => {
    const value = page()?.data.lastModified
    return typeof value === 'string' ? value : undefined
  }
  return (
    <DocsPage
      toc={props.headings}
      lastUpdate={lastModified()}
      editOnGithub={
        page()
          ? {
              owner: 'subframe7536',
              repo: 'pensolid',
              path: page()!.absolutePath ? `docs/content/docs/${page()!.sourcePath}` : 'PLAN.md',
            }
          : undefined
      }
    >
      {/* Page data also covers remote pages, whose title is not in their frontmatter. */}
      <Show when={page()?.data.title ?? props.frontmatter.title}>
        {(title) => <DocsTitle>{title()}</DocsTitle>}
      </Show>
      <Show when={page()?.data.description ?? props.frontmatter.description}>
        {(description) => <DocsDescription>{description()}</DocsDescription>}
      </Show>
      <DocsBody>{props.children}</DocsBody>
    </DocsPage>
  )
}

export function useMDXComponents(components: MDXComponents = {}): MDXComponents {
  return {
    ...defaultMdxComponents,
    // Every compiled MDX body renders inside the docs page shell, which gets
    // the page headings for the table of contents.
    wrapper: DocsWrapper,
    ...components,
  }
}
