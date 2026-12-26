/**
 * Imports an optional dependency at runtime. The specifier is a variable so
 * bundlers (including Vite's config bundler for linked packages) leave it to
 * Node instead of inlining the package.
 */
export function importOptional<T>(id: string): Promise<T> {
  // The caller names the module's type; nothing to check at runtime.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return import(/* @vite-ignore */ id) as Promise<T>
}
