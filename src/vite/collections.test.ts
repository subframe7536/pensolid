import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'

import type { StandardSchemaV1 } from '@standard-schema/spec'
import path from 'pathe'

import { defineDocs } from '../config'

import { renderCollectionsModule, renderCollectionsTypes, scanCollection } from './collections'

/** Minimal Standard Schema: requires a string `title`, adds `draft: false` by default. */
const docSchema: StandardSchemaV1<Record<string, unknown>, { title: string; draft: boolean }> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate(value) {
      if (typeof value !== 'object' || value === null || !('title' in value)) {
        return { issues: [{ message: 'Required', path: ['title'] }] }
      }
      const { title } = value
      if (typeof title !== 'string') {
        return { issues: [{ message: 'Required', path: ['title'] }] }
      }
      return { value: { title, draft: 'draft' in value && value.draft === true } }
    },
  },
}

let root: string

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'pensolid-'))
  await mkdir(path.join(root, 'content/guide'), { recursive: true })
  await writeFile(
    path.join(root, 'content/index.mdx'),
    '---\ntitle: Home\ndate: 2024-01-02\n---\n\n# Hi\n',
  )
  await writeFile(
    path.join(root, 'content/guide/meta.json'),
    '{ "title": "Guide", "pages": ["..."] }',
  )
  await writeFile(path.join(root, 'content/guide/a.md'), 'No frontmatter\n')
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('scanCollection', () => {
  it('reads frontmatter and meta files', async () => {
    const files = await scanCollection(root, defineDocs({ dir: 'content' }))
    expect(files.map((f) => [f.type, f.path])).toEqual([
      ['page', 'guide/a.md'],
      ['meta', 'guide/meta.json'],
      ['page', 'index.mdx'],
    ])
    expect(files[2]!.data).toEqual({ title: 'Home', date: '2024-01-02' })
    expect(files[0]!.data).toEqual({})
  })

  it('type-checks built-in fields without a schema', async () => {
    await writeFile(path.join(root, 'content/bad.mdx'), '---\ntitle: 1\n---\n')
    await expect(scanCollection(root, defineDocs({ dir: 'content' }))).rejects.toThrow(
      /"title" must be a string/,
    )
  })

  it('applies a Standard Schema and reports issues', async () => {
    const collection = defineDocs({ dir: 'content', docs: { schema: docSchema } })
    await expect(scanCollection(root, collection)).rejects.toThrow(/a\.md:\n {2}- title: Required/)

    await writeFile(path.join(root, 'content/guide/a.md'), '---\ntitle: A\n---\n')
    const files = await scanCollection(root, collection)
    expect(files.find((f) => f.path === 'guide/a.md')?.data).toEqual({ title: 'A', draft: false })
  })
})

describe('render', () => {
  it('renders lazy page bodies and inline data', async () => {
    const files = await scanCollection(root, defineDocs({ dir: 'content' }))
    const code = renderCollectionsModule({ docs: files })
    expect(code).toContain(`import { lazy } from 'solid-js'`)
    expect(code).toContain('export const docs = {')
    expect(code).toContain(
      `body: lazy(() => import(${JSON.stringify(path.join(root, 'content/index.mdx'))}))`,
    )
    expect(code).toContain('"pages":["..."]')
  })

  it('infers types from the config file when given', () => {
    expect(renderCollectionsTypes(['docs'], '../source.config')).toContain(
      'export const docs: InferDocsCollection<Config["docs"]>',
    )
    expect(renderCollectionsTypes(['docs'])).toContain('export const docs: DocsCollection')
  })
})
