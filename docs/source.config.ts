import { defineConfig, defineDocs } from 'pensolid/config'

export const docs = defineDocs({ dir: 'content/docs' })

export default defineConfig({
  mdxOptions: {
    codeHighlight: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
})
