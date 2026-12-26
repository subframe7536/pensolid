// Prepares dist/client for GitHub Pages.
// - `.nojekyll`: serve files starting with `_` (route chunks like `_.slug_-x.js`).
// - `x.html` next to a folder `x/`: Pages may resolve `/x` to `x/index.html`,
//   so copy the page there too.
import { copyFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../dist/client')
const entries = await readdir(root, { recursive: true, withFileTypes: true })
const dirs = new Set(
  entries.filter((e) => e.isDirectory()).map((e) => path.join(e.parentPath, e.name)),
)

await Promise.all([
  writeFile(path.join(root, '.nojekyll'), ''),
  ...entries
    .filter((e) => e.isFile() && e.name.endsWith('.html'))
    .map((e) => path.join(e.parentPath, e.name))
    .filter((file) => dirs.has(file.slice(0, -'.html'.length)))
    .map((file) => copyFile(file, path.join(file.slice(0, -'.html'.length), 'index.html'))),
])
