import { HomeLayout, NotFound } from 'pensolid/ui'
import { definePage, defineRoute } from 'solid-file-router'

import { baseOptions } from '../layout.config'

export const route = defineRoute({ metadata: { title: 'Not Found | pensolid' } })

export default definePage(() => (
  <HomeLayout {...baseOptions}>
    <NotFound />
  </HomeLayout>
))
