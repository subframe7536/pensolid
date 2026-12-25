import { createSearchFromSource, prefixSearchData } from 'pensolid/search'

import { source } from './source'

// The index and the engine load on the first query; each language gets its own index.
export const search = createSearchFromSource(
  source,
  () =>
    import('pensolid:search').then((mod) => ({
      ...mod.docs,
      ...prefixSearchData(mod.project, 'project'),
    })),
  { engine: () => import('pensolid/search/flexsearch').then((mod) => mod.flexsearchEngine()) },
)
