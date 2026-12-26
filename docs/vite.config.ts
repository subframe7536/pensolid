import solid from '@solidjs/vite-plugin'
import uno from '@subf/unocss/vite'
import { pensolid } from 'pensolid/vite'
import { defineConfig } from 'vite'

import unocfg from './unocss.config.ts'

// GitHub Pages serves the site under `/<repo>/`; CI sets DOCS_BASE.
const base = process.env.DOCS_BASE || '/'
const site = process.env.DOCS_SITE || 'https://subframe7536.github.io/pensolid/'

export default defineConfig({
  base,
  plugins: [
    uno(unocfg),
    solid({ start: true, ssr: true }),
    // Collections and MDX options come from `source.config.ts`.
    pensolid({
      router: {
        output: 'routes.d.ts',
        eager: ['/'],
        // Prerendering runs base-less; links carry the base, so crawling them would miss.
        // Every page is announced in `App.tsx` instead.
        ssg: { enable: true, crawlLinks: false },
      },
      llms: { title: 'pensolid', description: 'Documentation framework for Solid 2.' },
      og: { siteName: 'pensolid' },
      sitemap: { hostname: site },
    }),
  ],
  resolve: {
    dedupe: ['solid-js', '@solidjs/web', '@solidjs/router'],
  },
})
