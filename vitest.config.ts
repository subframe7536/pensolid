import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [solid({ solid: { hydratable: true } })],
  resolve: {
    dedupe: ['solid-js', '@solidjs/web'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    globals: true,
    passWithNoTests: true,
  },
})
