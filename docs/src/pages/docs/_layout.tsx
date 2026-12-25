import { DocsLayout } from 'pensolid/ui'
import { definePage } from 'solid-file-router'

import { baseOptions } from '../../layout.config'
import { source } from '../../source'

export default definePage((props) => (
  <DocsLayout tree={source.pageTree} {...baseOptions}>
    {props.children}
  </DocsLayout>
))
