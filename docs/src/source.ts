import { loader, mergeSources, prefixSource } from 'pensolid/source'
import { docs, project } from 'pensolid:collections'

import { i18n } from './i18n'

export const source = loader({
  baseUrl: '/docs',
  i18n,
  // The remote `project` collection is mounted at /docs/project.
  source: mergeSources(docs, prefixSource(project, 'project')),
})
