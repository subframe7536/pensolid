import { createSearchFromSource } from 'pensolid/search'

import { source } from './source'

// The index and Orama load on the first query.
export const search = createSearchFromSource(source, () =>
  import('pensolid:search').then((mod) => mod.docs),
)
