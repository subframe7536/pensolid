import { readFile } from 'node:fs/promises'

import { defineConfig, defineDocs, defineRemoteDocs } from 'pensolid/config'

import { i18n } from './src/i18n'

export const docs = defineDocs({ dir: 'content/docs' })

// Content from a function instead of a folder. A CMS or another repository
// works the same way; here it is the roadmap at the repository root.
export const project = defineRemoteDocs({
  files: async () => [
    {
      path: 'roadmap.md',
      // Drop the file's own `# heading`; the page title comes from `data`.
      content: (await readFile(new URL('../PLAN.md', import.meta.url), 'utf8')).replace(
        /^# .*\n/,
        '',
      ),
      data: {
        title: 'Roadmap',
        description: 'What is built and what comes next.',
        icon: 'i-lucide-map',
      },
    },
    {
      type: 'meta',
      path: 'meta.json',
      data: { title: 'Project', icon: 'i-lucide-folder-git-2', root: true },
    },
  ],
})

export default defineConfig({
  lastModifiedTime: 'git',
  i18n,
  mdxOptions: {
    codeHighlight: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
})
