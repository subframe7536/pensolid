import { findNeighbour, findPath, getPageTreeRoots } from '../page-tree'

import { loader } from './loader'
import { mergeSources, prefixSource } from './merge'
import type { VirtualFile } from './types'

function page(path: string, title?: string): VirtualFile {
  return { type: 'page', path, data: title ? { title } : {} }
}

function meta(path: string, data: Record<string, unknown>): VirtualFile {
  return { type: 'meta', path, data }
}

describe('loader', () => {
  it('maps files to slugs and urls', () => {
    const source = loader({
      baseUrl: '/docs',
      source: {
        files: [
          page('index.mdx'),
          page('guide/intro.mdx'),
          page('(group)/faq.md'),
          page('a/index.mdx'),
        ],
      },
    })
    expect(source.getPages().map((p) => p.url)).toEqual([
      '/docs',
      '/docs/guide/intro',
      '/docs/faq',
      '/docs/a',
    ])
    expect(source.getPage()?.path).toBe('index.mdx')
    expect(source.getPage(['guide', 'intro'])?.path).toBe('guide/intro.mdx')
    expect(source.getPageByHref('/docs/faq/#top')).toMatchObject({
      page: { path: '(group)/faq.md' },
      hash: 'top',
    })
    expect(source.generateParams()).toContainEqual({ slug: ['guide', 'intro'] })
  })

  it('rejects duplicate slugs', () => {
    expect(() =>
      loader({ baseUrl: '/', source: { files: [page('a.mdx'), page('a/index.mdx')] } }),
    ).toThrow(/Duplicate page slugs/)
  })

  it('builds a default tree with folder index pages', () => {
    const { pageTree } = loader({
      baseUrl: '/docs',
      source: {
        files: [
          page('index.mdx', 'Home'),
          page('b.mdx'),
          page('a.mdx'),
          page('guide/index.mdx', 'Guide Index'),
          page('guide/getting-started.mdx'),
        ],
      },
    })
    expect(pageTree.name).toBe('Docs')
    expect(pageTree.children.map((n) => n.name)).toEqual(['Home', 'A', 'B', 'Guide Index'])
    expect(pageTree.children[3]).toMatchObject({
      type: 'folder',
      index: { url: '/docs/guide' },
      children: [{ name: 'Getting Started' }],
    })
  })

  it('follows meta.json pages syntax', () => {
    const { pageTree } = loader({
      baseUrl: '/docs',
      source: {
        files: [
          meta('meta.json', {
            title: 'My Docs',
            pages: [
              'index',
              '---[Book]Guides---',
              'guide',
              '...',
              '!hidden',
              '...extract',
              'external:[GitHub](https://github.com)',
            ],
          }),
          page('index.mdx', 'Home'),
          page('zeta.mdx'),
          page('alpha.mdx'),
          page('hidden.mdx'),
          page('guide/one.mdx'),
          meta('guide/meta.json', {
            title: 'Guide',
            root: true,
            defaultOpen: true,
            pages: ['z...a'],
          }),
          page('guide/two.mdx'),
          page('extract/inner.mdx'),
        ],
      },
    })

    expect(pageTree.name).toBe('My Docs')
    const nodes = pageTree.children
    expect(nodes.map((n) => `${n.type}:${n.name ?? ''}`)).toEqual([
      'page:Home',
      'separator:Guides',
      'folder:Guide',
      'page:Alpha',
      'page:Zeta',
      'page:Inner',
      'page:GitHub',
    ])
    expect(nodes[1]).toMatchObject({ icon: 'Book' })
    expect(nodes[2]).toMatchObject({
      root: true,
      defaultOpen: true,
      $ref: { metaFile: 'guide/meta.json' },
    })
    expect(nodes[2]).toMatchObject({ children: [{ name: 'Two' }, { name: 'One' }] })
    expect(nodes[6]).toMatchObject({ external: true, url: 'https://github.com' })
  })

  it('works with page tree utils', () => {
    const source = loader({
      baseUrl: '/docs',
      source: {
        files: [
          page('index.mdx', 'Home'),
          page('a.mdx'),
          page('sub/index.mdx', 'Sub'),
          page('sub/b.mdx'),
          meta('sub/meta.json', { root: true }),
        ],
      },
    })
    const tree = source.pageTree
    expect(findPath(tree.children, '/docs/sub/b').map((n) => n.name)).toEqual(['Sub', 'B'])
    expect(getPageTreeRoots(tree).map((r) => r.name)).toEqual(['Docs', 'Sub'])
    expect(findNeighbour(tree, '/docs/sub/b').previous?.name).toBe('Sub')
    expect(findNeighbour(tree, '/docs/a', { separateRoot: false }).next?.name).toBe('Sub')
    const folder = tree.children.find((n) => n.type === 'folder')
    expect(folder?.type === 'folder' && source.getNodeMeta(folder)?.path).toBe('sub/meta.json')
  })
})

describe('mergeSources / prefixSource', () => {
  it('mounts one source inside another', () => {
    const local = { files: [page('index.mdx', 'Home')] }
    const remote = {
      files: [page('intro.md', 'Intro'), meta('meta.json', { title: 'API' })],
    }
    const source = loader({
      baseUrl: '/docs',
      source: mergeSources(local, prefixSource(remote, 'api')),
    })
    expect(source.getPages().map((p) => p.url)).toEqual(['/docs', '/docs/api/intro'])
    expect(source.pageTree.children.map((n) => n.name)).toEqual(['Home', 'API'])
  })
})
