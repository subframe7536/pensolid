/**
 * Builds `dist/style.css`: the pensolid UnoCSS preset compiled with
 * `presetWind4()`, for apps that do not use UnoCSS.
 */
import { mkdir, writeFile } from 'node:fs/promises'

import { createGenerator } from '@unocss/core'
import presetWind4 from '@unocss/preset-wind4'

import { presetPensolid } from '../src/unocss/index.ts'

const generator = await createGenerator({
  presets: [presetWind4({ preflights: { reset: true } }), presetPensolid()],
})
const { css } = await generator.generate('', { preflights: true, minify: true })

await mkdir('dist', { recursive: true })
await writeFile('dist/style.css', css)
// oxlint-disable-next-line no-console
console.log(`dist/style.css ${(css.length / 1024).toFixed(1)} kB`)
