# pensolid

Documentation framework for Solid 2, modeled on [Fumadocs](https://fumadocs.dev).

- UI: [brace-ui](https://github.com/subframe7536/brace-ui)
- Routing, MDX, SSG: [solid-file-router](https://github.com/subframe7536/solid-file-router)
- Styling: UnoCSS (`pensolid/unocss` preset)

Work in progress. Docs: https://subframe7536.github.io/pensolid/. See [PLAN.md](./PLAN.md) for the roadmap.

## Development

Uses pnpm 10.28.0 (`packageManager` in `package.json`).

```bash
pnpm install
pnpm build        # build the package (the docs site uses the built output)
pnpm test
pnpm prepare:docs # build the package and docs (needed once before qa)
pnpm qa           # lint, format, typecheck
pnpm docs:dev     # run the docs site
pnpm docs:build   # prerender the docs site to docs/dist/client
```

## Deploy and release

- Pushes to `main` deploy the docs to GitHub Pages (`.github/workflows/Pages.yml`). The site is built under the repository path: `DOCS_BASE=/pensolid/ pnpm docs:build:pages` reproduces it locally.
- `pnpm release` runs the checks and bumps the version with bumpp; the pushed `v*` tag publishes to npm (`.github/workflows/Release.yml`).

## License

MIT
