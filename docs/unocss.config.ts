import lucide from '@iconify-json/lucide/icons.json' with { type: 'json' }
import { defineConfig, presetIcons, presetWind4, transformerVariantGroup } from '@subf/unocss'
import { presetPensolid } from 'pensolid/unocss'

export default defineConfig({
  presets: [
    presetWind4(),
    presetIcons({ collections: { lucide: () => lucide } }),
    presetPensolid(),
  ],
  transformers: [transformerVariantGroup()],
  content: {
    // `meta.json` and frontmatter hold icon class names.
    filesystem: ['src/**/*.{ts,tsx}', 'content/**/*.{md,mdx,json}', 'source.config.ts'],
    pipeline: {
      include: [/\.(?:ts|tsx|md|mdx|json)(?:\?|$)/],
    },
  },
})
