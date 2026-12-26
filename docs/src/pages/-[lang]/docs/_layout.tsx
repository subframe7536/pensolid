import { Banner, DocsLayout } from 'pensolid/ui'
import { definePage, defineRoute } from 'solid-file-router'

import { baseOptions } from '../../../layout.config'
import { source } from '../../../source'

// Only `zh` is a prefix; English docs live at /docs.
export const route = defineRoute({ matchFilters: { lang: ['zh'] } })

export default definePage((props) => (
  <DocsLayout
    tree={source.getPageTree(props.params.lang ?? 'en')}
    banner={<Banner id="early">pensolid is in early development. APIs may change.</Banner>}
    {...baseOptions}
  >
    {props.children}
  </DocsLayout>
))
