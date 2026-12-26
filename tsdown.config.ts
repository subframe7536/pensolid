import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'tsdown'

const nodeEntries = {
  'breadcrumb/index': './src/breadcrumb/index.ts',
  'config/index': './src/config/index.ts',
  'mdx-plugins/index': './src/mdx-plugins/index.ts',
  'page-tree/index': './src/page-tree/index.ts',
  'search/flexsearch': './src/search/flexsearch.ts',
  'search/index': './src/search/index.ts',
  'search/orama': './src/search/orama.ts',
  'source/index': './src/source/index.ts',
  'unocss/index': './src/unocss/index.ts',
  'vite/index': './src/vite/index.ts',
}

const uiEntries = {
  'ui/index': './src/ui/index.ts',
  'ui/image': './src/ui/image.tsx',
}

export default defineConfig([
  {
    entry: { ...nodeEntries, ...uiEntries },
    plugins: [solid()],
    unbundle: true,
    root: 'src',
    clean: true,
    dts: { generator: 'tsrs' },
  },
  {
    // Untransformed JSX for the `solid` export condition, so apps compile it
    // for their own target (DOM or SSR).
    entry: uiEntries,
    unbundle: true,
    root: 'src',
    clean: false,
    platform: 'neutral',
    outExtensions: () => ({ js: '.jsx' }),
    dts: false,
  },
])
