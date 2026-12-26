import { joinPath } from './path'
import type { MetaData, PageData, Source, VirtualFile } from './types'

/** Combines sources into one, e.g. local docs plus a remote collection. */
export function mergeSources<P extends PageData, M extends MetaData>(
  ...sources: ReadonlyArray<Source<P, M>>
): Source<P, M> {
  return { files: sources.flatMap((source) => source.files) }
}

/**
 * Moves every file of a source under `dir`, so `intro.md` becomes
 * `dir/intro.md` (and the URL gains the folder). Explicit slugs gain it too.
 */
export function prefixSource<P extends PageData, M extends MetaData>(
  source: Source<P, M>,
  dir: string,
): Source<P, M> {
  const prefix = dir.split('/').filter(Boolean)
  return {
    files: source.files.map((file): VirtualFile<P, M> =>
      file.type === 'page' && file.slugs
        ? { ...file, path: joinPath(dir, file.path), slugs: [...prefix, ...file.slugs] }
        : { ...file, path: joinPath(dir, file.path) },
    ),
  }
}
