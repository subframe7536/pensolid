import { defineConfig, defineDocs } from 'pensolid/config'

export const docs = defineDocs({ dir: 'content/docs' })

export default defineConfig({
  lastModifiedTime: 'git',
  mdxOptions: {
    codeHighlight: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
})
