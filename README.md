# pensolid

Documentation framework for Solid 2, modeled on [Fumadocs](https://fumadocs.dev).

- UI: [brace-ui](https://github.com/subframe7536/brace-ui)
- Routing, MDX, SSG: [solid-file-router](https://github.com/subframe7536/solid-file-router)
- Styling: UnoCSS (`pensolid/unocss` preset)

Work in progress. See [PLAN.md](./PLAN.md) for the roadmap and `docs/` for a working site.

## Development

Uses pnpm 10.28.0 (`packageManager` in `package.json`).

```bash
pnpm install
pnpm build        # build the package (the docs site uses the built output)
pnpm test
pnpm qa           # lint, format, typecheck
pnpm docs:dev     # run the docs site
pnpm docs:build   # prerender the docs site to docs/dist/client
```

## License

MIT
