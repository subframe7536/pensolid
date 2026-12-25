import { defaultSlugify, structure } from './structure'

import { buildSearchDocuments, createStaticSearch } from './index'

describe('structure', () => {
  it('extracts headings and text with page ids', async () => {
    const data = structure(
      '---\ntitle: T\n---\n\n# Title\n\nIntro **text**.\n\n## Getting Started\n\n:::note\nSee `pnpm add`.\n:::\n\n```ts\nconst hidden = 1\n```\n\n## Getting Started\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n<Callout>Inside JSX</Callout>\n',
      { format: 'mdx' },
    )
    expect(data.headings).toEqual([
      { id: 'getting-started', content: 'Getting Started' },
      { id: 'getting-started-2', content: 'Getting Started' },
    ])
    expect(data.contents).toEqual([
      { content: 'Intro text.' },
      { heading: 'getting-started', content: 'See pnpm add.' },
      { heading: 'getting-started-2', content: 'a | b' },
      { heading: 'getting-started-2', content: '1 | 2' },
      { heading: 'getting-started-2', content: 'Inside JSX' },
    ])
  })

  it('slugifies like solid-file-router', () => {
    expect(defaultSlugify('loader() API')).toBe('loader-api')
    expect(defaultSlugify('getPageTree')).toBe('get-page-tree')
  })
})

describe('static search', () => {
  it('groups hits under their page', async () => {
    const docs = buildSearchDocuments([
      {
        url: '/docs/install',
        title: 'Installation',
        structured: {
          headings: [{ id: 'vite', content: 'Configure Vite' }],
          contents: [{ heading: 'vite', content: 'Add the pensolid plugin to Vite.' }],
        },
      },
      { url: '/docs/other', title: 'Other', description: 'Nothing here' },
    ])
    const client = createStaticSearch(async () => docs)
    const results = await client.search('vite')
    expect(results[0]).toEqual({
      id: '/docs/install',
      type: 'page',
      url: '/docs/install',
      content: 'Installation',
    })
    expect(results.slice(1).map((r) => [r.type, r.url])).toEqual(
      expect.arrayContaining([
        ['heading', '/docs/install#vite'],
        ['text', '/docs/install#vite'],
      ]),
    )
    expect(results.some((r) => r.url === '/docs/other')).toBe(false)
    expect(await client.search('  ')).toEqual([])
  })
})
