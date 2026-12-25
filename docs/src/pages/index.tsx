import { definePage, defineRoute } from 'solid-file-router'

export const route = defineRoute({
  metadata: { title: 'pensolid', description: 'Documentation framework for Solid 2' },
})

export default definePage(() => (
  <main class="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
    <h1 class="m-0 text-4xl font-bold tracking-tight">pensolid</h1>
    <p class="m-0 text-lg text-[var(--ps-muted-fg)]">
      Fumadocs for Solid 2, built on brace-ui and solid-file-router.
    </p>
    <a
      href="/docs"
      class="rounded-md bg-[var(--ps-primary)] px-4 py-2 text-sm font-medium text-[var(--ps-bg)] no-underline"
    >
      Read the docs
    </a>
  </main>
))
