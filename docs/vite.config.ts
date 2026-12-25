import solid from '@solidjs/vite-plugin'
import uno from '@subf/unocss/vite'
import { pensolid } from 'pensolid/vite'
import { defineConfig } from 'vite'

import unocfg from './unocss.config.ts'

export default defineConfig({
  plugins: [
    uno(unocfg),
    solid({ start: true, ssr: true }),
    // Collections and MDX options come from `source.config.ts`.
    pensolid({
      router: {
        output: 'routes.d.ts',
        eager: ['/'],
        ssg: { enable: true },
      },
      llms: { title: 'pensolid', description: 'Documentation framework for Solid 2.' },
      og: { siteName: 'pensolid' },
      sitemap: { hostname: 'https://pensolid.example.com' },
    }),
  ],
  resolve: {
    dedupe: ['solid-js', '@solidjs/web', '@solidjs/router'],
  },
})
