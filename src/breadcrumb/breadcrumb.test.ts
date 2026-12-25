import type { Root } from '../page-tree/types'

import { getBreadcrumbItems } from './index'

const tree: Root = {
  name: 'Docs',
  children: [
    { type: 'page', name: 'Home', url: '/docs' },
    {
      type: 'folder',
      name: 'API',
      root: true,
      index: { type: 'page', name: 'API', url: '/docs/api' },
      children: [
        {
          type: 'folder',
          name: 'Core',
          children: [{ type: 'page', name: 'loader', url: '/docs/api/core/loader' }],
        },
      ],
    },
  ],
}

describe('getBreadcrumbItems', () => {
  it('skips root folders and the page by default', () => {
    expect(getBreadcrumbItems('/docs/api/core/loader', tree)).toEqual([{ name: 'Core' }])
  })

  it('includes root and page when asked', () => {
    expect(
      getBreadcrumbItems('/docs/api/core/loader', tree, { includeRoot: true, includePage: true }),
    ).toEqual([
      { name: 'API', url: '/docs/api' },
      { name: 'Core' },
      { name: 'loader', url: '/docs/api/core/loader' },
    ])
  })

  it('returns [] for unknown urls', () => {
    expect(getBreadcrumbItems('/nope', tree)).toEqual([])
  })
})
