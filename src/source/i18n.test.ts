import { defineI18n, getLocaleFromPath, localizePath, parseLanguage } from './i18n'
import { loader } from './loader'
import type { VirtualFile } from './types'

const i18n = defineI18n({ languages: ['en', 'zh'], defaultLanguage: 'en' })

const page = (path: string, title: string): VirtualFile => ({ type: 'page', path, data: { title } })

describe('parseLanguage', () => {
  it('reads dot and dir conventions', () => {
    expect(parseLanguage('guide/intro.zh.mdx', i18n)).toEqual({
      language: 'zh',
      path: 'guide/intro.mdx',
    })
    expect(parseLanguage('meta.zh.json', i18n)).toEqual({ language: 'zh', path: 'meta.json' })
    expect(parseLanguage('intro.mdx', i18n)).toEqual({ path: 'intro.mdx' })
    expect(parseLanguage('v1.2.mdx', i18n)).toEqual({ path: 'v1.2.mdx' })
    expect(parseLanguage('zh/intro.mdx', { ...i18n, parser: 'dir' })).toEqual({
      language: 'zh',
      path: 'intro.mdx',
    })
  })
})

describe('localized paths', () => {
  it('adds, swaps and removes the prefix', () => {
    expect(localizePath('/docs/a', 'zh', i18n)).toBe('/zh/docs/a')
    expect(localizePath('/zh/docs/a', 'en', i18n)).toBe('/docs/a')
    expect(localizePath('/zh/docs/a', 'en', { ...i18n, hideLocale: 'never' })).toBe('/en/docs/a')
    expect(getLocaleFromPath('/zh/docs', i18n)).toBe('zh')
    expect(getLocaleFromPath('/docs', i18n)).toBe('en')
  })
})

describe('loader with i18n', () => {
  const source = loader({
    baseUrl: '/docs',
    i18n,
    source: {
      files: [
        page('index.mdx', 'Home'),
        page('index.zh.mdx', '首页'),
        page('guide.mdx', 'Guide'),
        { type: 'meta', path: 'meta.json', data: { title: 'Docs', pages: ['index', 'guide'] } },
        { type: 'meta', path: 'meta.zh.json', data: { title: '文档', pages: ['index', 'guide'] } },
      ],
    },
  })

  it('builds a tree per language with fallback pages', () => {
    expect(source.getPageTree('en').name).toBe('Docs')
    expect(source.getPageTree('zh').name).toBe('文档')
    expect(
      source.getPageTree('zh').children.map((n) => [n.name, n.type === 'page' && n.url]),
    ).toEqual([
      ['首页', '/zh/docs'],
      ['Guide', '/zh/docs/guide'],
    ])
    expect(source.pageTree).toBe(source.getPageTree('en'))
  })

  it('finds pages per language and by href', () => {
    expect(source.getPage([], 'zh')?.data.title).toBe('首页')
    expect(source.getPage(['guide'], 'zh')).toMatchObject({ locale: 'zh', url: '/zh/docs/guide' })
    expect(source.getPage(['guide'])?.url).toBe('/docs/guide')
    expect(source.getPageByHref('/zh/docs/guide#x')).toMatchObject({
      page: { locale: 'zh' },
      hash: 'x',
    })
    expect(source.getLanguages().map((l) => [l.language, l.pages.length])).toEqual([
      ['en', 2],
      ['zh', 2],
    ])
    expect(source.generateParams()).toContainEqual({ slug: ['guide'], lang: 'zh' })
  })

  it('can skip missing translations', () => {
    const strict = loader({
      baseUrl: '/docs',
      i18n: { ...i18n, fallback: false },
      source: { files: [page('a.mdx', 'A'), page('b.zh.mdx', 'B')] },
    })
    expect(strict.getPages('zh').map((p) => p.path)).toEqual(['b.mdx'])
  })
})
