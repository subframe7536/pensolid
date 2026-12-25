import solid from '@solidjs/vite-plugin'
import uno from '@subf/unocss/vite'
import { defineDocs, pensolid } from 'pensolid/vite'
import { defineConfig } from 'vite'

import unocfg from './unocss.config.ts'

export default defineConfig({
  plugins: [
    uno(unocfg),
    solid({ start: true, ssr: true }),
    pensolid({
      collections: {
        docs: defineDocs({ dir: 'content/docs' }),
      },
      router: {
        output: 'routes.d.ts',
        eager: ['/'],
        ssg: { enable: true },
      },
    }),
  ],
  resolve: {
    dedupe: ['solid-js', '@solidjs/web', '@solidjs/router'],
  },
})
