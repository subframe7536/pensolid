import { defineRemoteDocs } from '../config'

import { remoteSearchData, renderCollectionsModule, scanRemoteCollection } from './collections'
import {
  buildLlms,
  markdownFileName,
  ogFileName,
  ogImageSvg,
  pageMarkdown,
  stripFrontmatter,
} from './extras'
import { wrapText } from './text'

describe('remote collections', () => {
  const remote = defineRemoteDocs({
    files: async () => [
      {
        path: 'intro.md',
        content: '---\ntitle: Intro\n---\n\n## Hello\n\nWorld.\n',
        data: { icon: 'x' },
      },
      { type: 'meta', path: 'meta.json', data: { title: 'Remote' } },
    ],
  })

  it('fetches, validates and renders virtual modules', async () => {
    const scan = await scanRemoteCollection('remote', remote)
    expect(scan.files).toEqual([
      {
        type: 'page',
        path: 'intro.md',
        importId: 'pensolid-remote:remote/intro.md',
        data: { title: 'Intro', icon: 'x' },
      },
      { type: 'meta', path: 'meta.json', data: { title: 'Remote' } },
    ])
    expect(scan.contents.get('pensolid-remote:remote/intro.md')).toContain('## Hello')
    expect(renderCollectionsModule({ remote: scan.files })).toContain(
      'body: lazy(() => import("pensolid-remote:remote/intro.md"))',
    )
    expect(remoteSearchData(scan)['intro.md']).toEqual({
      headings: [{ id: 'hello', content: 'Hello' }],
      contents: [{ heading: 'hello', content: 'World.' }],
    })
  })

  it('rejects non-Markdown pages and bad data', async () => {
    await expect(
      scanRemoteCollection(
        'r',
        defineRemoteDocs({ files: () => [{ path: 'a.txt', content: '' }] }),
      ),
    ).rejects.toThrow(/must end in \.md or \.mdx/)
    await expect(
      scanRemoteCollection(
        'r',
        defineRemoteDocs({ files: () => [{ path: 'a.md', content: '---\ntitle: 1\n---\n' }] }),
      ),
    ).rejects.toThrow(/"title" must be a string/)
  })
})

describe('llms.txt', () => {
  const pages = [
    { url: '/docs', title: 'Intro', description: 'Start here', content: 'Hello.' },
    { url: '/docs/guide/a', title: 'A', content: '## Section\n\nText' },
  ]

  it('builds the index and the full file', () => {
    const { index, full } = buildLlms(pages, { title: 'pensolid', description: 'Docs for Solid' })
    expect(index).toBe(
      '# pensolid\n\n> Docs for Solid\n\n## Docs\n\n- [Intro](/docs.md): Start here\n- [A](/docs/guide/a.md)\n',
    )
    expect(full).toBe('# Intro\n\n> Start here\n\nHello.\n\n---\n\n# A\n\n## Section\n\nText\n')
  })

  it('maps urls and strips frontmatter', () => {
    expect(markdownFileName('/docs/a/')).toBe('docs/a.md')
    expect(markdownFileName('/')).toBe('index.md')
    expect(stripFrontmatter('---\ntitle: x\n---\n\nBody')).toBe('Body')
    expect(pageMarkdown(pages[1]!)).toBe('# A\n\n## Section\n\nText\n')
  })
})

describe('og images', () => {
  it('renders escaped, wrapped text', () => {
    const svg = ogImageSvg(
      { title: 'A <very> long title that needs wrapping over lines', description: 'D & more' },
      { siteName: 'pensolid' },
    )
    expect(svg).toContain('&lt;very&gt;')
    expect(svg).toContain('D &amp; more')
    expect(svg.match(/<tspan/g)?.length).toBe(3)
    expect(ogFileName('/docs/a')).toBe('og/docs/a.png')
  })

  it('wraps and truncates', () => {
    expect(wrapText('one two three four', 9, 2)).toEqual(['one two', 'three…'])
  })
})
