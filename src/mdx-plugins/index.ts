import type { MdxOptions } from 'solid-file-router/plugin'

import type { PensolidMdxOptions } from '../config'

import { createCalloutPlugin } from './callout'
import { createCodePlugin } from './code'
import { DEFAULT_PACKAGE_MANAGERS } from './package-install'

export { createCalloutPlugin } from './callout'
export type { CalloutType } from './callout'
export { codeBlockElement, createCodePlugin, highlightCode, parseCodeTitle } from './code'
export type { CodeHighlightOptions, CodePluginOptions, HighlightedCode } from './code'
export { DEFAULT_PACKAGE_MANAGERS, toPackageManagerCommands } from './package-install'
export type { PackageManager } from './package-install'

/**
 * Merges pensolid's Satteri plugins and defaults into `solid-file-router` MDX
 * options. User plugins run after pensolid's.
 */
export function createMdxOptions(
  options: PensolidMdxOptions = {},
  user: MdxOptions = {},
): MdxOptions {
  const packageInstall = options.packageInstall ?? true
  const managers =
    packageInstall === false
      ? false
      : packageInstall === true
        ? DEFAULT_PACKAGE_MANAGERS
        : (packageInstall.managers ?? DEFAULT_PACKAGE_MANAGERS)

  return {
    ...user,
    features: {
      gfm: true,
      frontmatter: true,
      ...user.features,
    },
    headings: user.headings ?? { minDepth: 2, maxDepth: 3, injectIds: true },
    mdastPlugins: [
      createCodePlugin({ highlight: options.codeHighlight ?? {}, packageManagers: managers }),
      options.callout === false ? null : createCalloutPlugin(),
      ...(user.mdastPlugins ?? []),
    ],
  }
}
