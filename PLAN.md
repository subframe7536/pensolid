# pensolid plan

Re-implementation of [Fumadocs](https://fumadocs.dev) for Solid 2.

- UI primitives: [`brace-ui`](https://github.com/subframe7536/brace-ui) (Base UI semantics, same as `fumadocs-ui` 17 which is built on `@base-ui/react`)
- Routing, MDX compilation, SSG: [`solid-file-router`](https://github.com/subframe7536/solid-file-router) (Satteri MDX, prerender crawler)
- Styling: UnoCSS

## Decisions

| Topic           | Decision                                                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Packaging       | One `pensolid` package with subpath exports. Split into `@pensolid/*` later if needed.                                             |
| Styling         | UnoCSS. Ship a preset (`pensolid/unocss`) with theme tokens and shortcuts, plus a prebuilt `pensolid/style.css` for non-Uno users. |
| Content sources | Local collections (MDX in `content/`) and remote/dynamic sources, both through one `loader()` API.                                 |
| i18n            | In v1.                                                                                                                             |
| API             | Follow Fumadocs names and shapes. Diverge where Solid conventions are better (accessors, stores, no React context re-renders).     |

## Fumadocs to pensolid mapping

| Fumadocs                                    | pensolid                              | Notes                                                                                       |
| ------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| `fumadocs-core/source` `loader()`           | `pensolid/source` `loader()`          | Same output shape: `getPage`, `getPages`, `pageTree`, `getPageTree(lang)`, `generateParams` |
| `fumadocs-core/page-tree`                   | `pensolid/page-tree`                  | Same node types (`page`, `folder`, `separator`), utils (`findNeighbour`, `flattenTree`)     |
| `fumadocs-core/breadcrumb`, `toc`           | `pensolid/breadcrumb`, `pensolid/toc` | TOC scroll-spy as a Solid primitive returning accessors                                     |
| `fumadocs-mdx` `defineDocs` + Vite plugin   | `pensolid/config` + `pensolid/vite`   | `pensolid()` wraps `fileRouter({ mdx, ssg })` and adds `pensolid:collections`               |
| `fumadocs-core/mdx-plugins` (remark/rehype) | `pensolid/mdx-plugins` (Satteri)      | Rewritten as Satteri mdast/hast plugins (async visitors are supported)                      |
| `fumadocs-core/search`                      | `pensolid/search`                     | Build-time Orama index emitted as a static asset; client search in the dialog               |
| `fumadocs-ui/layouts/{docs,home}`           | `pensolid/ui/layouts/{docs,home}`     | brace-ui based                                                                              |
| `fumadocs-ui/components/*`                  | `pensolid/ui/components/*`            | Callout, Card, Tabs, Steps, Accordion, Files, CodeBlock, TypeTable, ImageZoom, Banner       |
| `fumadocs-ui/provider`                      | `pensolid/ui/provider` `RootProvider` | Theme, search, i18n context                                                                 |

## Content architecture

Fumadocs' model is kept: content lives outside the route tree, a `loader()` turns a source into a page tree, and one catch-all route renders pages.

```
content/docs/**/*.mdx, meta.json   ─┐
remote source (fetch at build)     ─┼─► pensolid:collections ─► loader() ─► pageTree / getPage(slugs)
custom Source object               ─┘                                         │
                                                              src/pages/docs/[...slug].tsx renders page
```

- **Local collections.** The Vite plugin scans `content/**`, parses frontmatter and `meta.json` at build time, and emits a virtual module. Frontmatter and meta are inlined as JSON. Each page body is a lazy `() => import('./x.mdx')`, compiled by solid-file-router's Satteri transform (it compiles any imported `.md`/`.mdx`, not only files under `pagesDir`). Page bodies stay code-split.
- **Remote sources.** A config entry returns files (`{ path, content | data }`) from any async function. Markdown/MDX strings are served as virtual `.mdx` modules so they go through the same Satteri pipeline (Shiki, components, headings).
- **Custom sources.** Anything implementing `Source` (`{ files: VirtualFile[] }`, same as Fumadocs) works with `loader()`. Page data may carry `body` or `load()`.
- **SSG.** The plugin passes every page URL from the loader into `ssg.routes`, so the catch-all route is prerendered without relying on the crawler.

## Phases

1. **Scaffold** (done in this PR)
   - pnpm workspace: root `pensolid` package and `docs/` site
   - tooling: tsdown, vitest, oxlint, oxfmt, tsrs (same as brace-ui / solid-file-router)
   - `pensolid/source`: `loader()`, page tree builder, `meta.json` handling, unit tests
   - `pensolid/vite`: `pensolid()` plugin with `pensolid:collections` for local content
   - minimal `DocsLayout` (sidebar), `DocsPage` (TOC), UnoCSS preset
   - goal: `docs` builds to static HTML with a sidebar from `meta.json` and MDX content
2. **Core completion** (done)
   - `source.config.ts` with `defineDocs()` / `defineConfig()`, loaded through Vite's `runnerImport`; dev server restarts when it changes
   - frontmatter and `meta.json` validation with any Standard Schema library, or built-in type checks; generated types infer `page.data` from the schema
   - `pensolid/breadcrumb` (`getBreadcrumbItems`) and `PageBreadcrumb`
   - icons: names from frontmatter / `meta.json` render as UnoCSS icon classes by default (`RootProvider` `icon` to override)
   - sidebar tabs for `root: true` folders
3. **MDX plugins** (done)
   - Shiki code blocks: dual theme, `title="..."`, `{1,3-4}` meta highlights, `// [!code highlight|++|--|focus|word]` notation, copy button
   - callouts from `> [!NOTE]` and `:::note[Title]` ... `:::`
   - ` ```npm ` fences become npm/pnpm/yarn/bun tabs, synced and remembered across the site
   - MDX components: `Callout`, `CodeBlock`, `Tabs`/`Tab`, `Steps`/`Step`, `Cards`/`Card`
   - local Markdown images import through `@solidjs/image` (`./a.png?image`): resized variants, reserved aspect ratio, blurred preview, zoom dialog. `pensolid()` adds `imagePlugin()` when `@solidjs/image` is installed
4. **UI v1** (done)
   - `DocsLayout`: header links, GitHub link, search toggle, mobile menu (brace-ui Dialog)
   - `DocsPage`: mobile TOC popover (brace-ui Popover), edit on GitHub, last update (`lastModifiedTime: 'git'`)
   - `HomeLayout`, `NotFound`
   - `Accordions`/`Accordion` (brace-ui Accordion), `Files`/`Folder`/`File`
   - prebuilt `pensolid/style.css` (preset compiled with `presetWind4()`) for apps without UnoCSS
5. **Search** (done)
   - build-time structured data per page (`pensolid:search`), heading ids match the rendered ones
   - `pensolid/search`: `createSearchFromSource()` / `createStaticSearch()` over the static index, loaded on the first query, results grouped by page
   - pluggable engines: `pensolid/search/orama` (default), `pensolid/search/flexsearch` (optional `flexsearch` peer), or any `SearchEngine` function
   - custom clients: any `{ search(query) }` object (hosted service, own API) works with `RootProvider`
   - `SearchDialog` with ⌘K / Ctrl+K / `/`, arrow keys and Enter; `RootProvider search={...}`
6. **Remote sources** (done)
   - `defineRemoteDocs({ files })` in `source.config.ts`: pages come from a function (CMS, API, another repo), are validated like local files and compile as virtual `pensolid-remote:` MDX modules
   - `mergeSources()` / `prefixSource()` mount collections together; `prefixSearchData()` does the same for search
7. **i18n** (done)
   - `defineI18n()`; `dot` (`page.zh.mdx`) and `dir` (`zh/page.mdx`) parsers; `hideLocale`; fallback to the default language
   - `loader()`: `getPageTree(lang)`, `getPage(slugs, lang)`, `getPages(lang)`, `getLanguages()`, `generateParams()` with `lang`; `page.locale`, `page.sourcePath`
   - UI: `RootProvider i18n`, translated strings, `LanguageToggle`, per-language search index
8. **Extras** (done)
   - `pensolid({ llms, og, sitemap })`: `llms.txt`, `llms-full.txt`, per-page `.md`, OG images (sharp), `sitemap.xml`; also served by the dev server
   - `TypeTable` and `<AutoTypeTable path name />` (TypeScript compiler at build time)
   - `NotebookLayout` (`DocsLayout variant="notebook"`), `Banner`
9. **Release** (done, `create-pensolid` skipped)
   - CI: QA (lint, format, typecheck), tests, docs build on every push and pull request
   - docs deploy to GitHub Pages under `/pensolid/`: `RootProvider basePath` prefixes page-tree and layout links, the client router gets the base while prerendering stays at `/`; `scripts/pages.mjs` adds `.nojekyll` and `x/index.html` copies
   - release: `pnpm release` (bumpp) tags `v*`, the Release workflow publishes to npm with provenance and writes the changelog

## Risks

- Solid 2 + brace-ui under SSR/hydration (portals, floating-ui on the server, `Loading` boundaries in prerendered HTML).
- solid-file-router `?pick=` splitting: `route` and component exports are separate module instances, so state must live in imported modules.
- Interactive JSX inside MDX: default `jsx: false` mode needs accessors passed as `{count}`; evaluate `jsx: true`.
- Nesting an extra `<Loading>` around the lazy MDX body in the catch-all route made hydration render the prerendered body a second time (Solid 2.0.6). The route renders the body without it for now; revisit for loading states.
- Satteri 0.11.7 `features.directive` also enables text directives, which eat text like `10:30` and `a:b`. The callout plugin parses `:::` blocks itself instead of enabling directives.
- The default MDX runtime (`jsx: false`) creates children before their parent, so components that read a parent's context (like `Tab` inside `Tabs`) must defer rendering by returning a function.
- Page bodies are `lazy()` imports from a virtual module, so Solid's dev SSR warns `LAZY_ASSET_UNMAPPED` and the body chunk loads during hydration instead of being preloaded. Passing the module path as `lazy()`'s `moduleUrl` made hydration render an empty body (Solid 2.0.6), so it is left out for now.
- Satteri `^0.11` is what solid-file-router peers on; Satteri `0.12` exists but is not yet supported upstream.
