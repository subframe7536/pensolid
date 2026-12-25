import { loader } from 'pensolid/source'
import { docs } from 'pensolid:collections'

export const source = loader({
  baseUrl: '/docs',
  source: docs,
})
