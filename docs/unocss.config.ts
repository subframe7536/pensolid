import { defineConfig, presetWind4, transformerVariantGroup } from '@subf/unocss'
import { presetPensolid } from 'pensolid/unocss'

export default defineConfig({
  presets: [presetWind4(), presetPensolid()],
  transformers: [transformerVariantGroup()],
  content: {
    filesystem: ['src/**/*.{ts,tsx}', 'content/**/*.{md,mdx}'],
    pipeline: {
      include: [/\.(?:ts|tsx|md|mdx)(?:\?|$)/],
    },
  },
})
