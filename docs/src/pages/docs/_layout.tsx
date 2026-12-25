import { DocsLayout } from 'pensolid/ui'
import { definePage } from 'solid-file-router'

import { source } from '../../source'

export default definePage((props) => (
  <DocsLayout tree={source.pageTree} nav={{ title: 'pensolid' }}>
    {props.children}
  </DocsLayout>
))
