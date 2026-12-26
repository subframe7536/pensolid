import type { MdxOptions } from 'solid-file-router/plugin'

import type { PensolidMdxOptions } from '../config'

import { createCalloutPlugin } from './callout'
import { createCodePlugin } from './code'
import { createImagePlugin } from './image'
import { DEFAULT_PACKAGE_MANAGERS } from './package-install'
import { createTypeTablePlugin } from './type-table'

export { createCalloutPlugin } from './callout'
export type { CalloutType } from './callout'
export { codeBlockElement, createCodePlugin, highlightCode, parseCodeTitle } from './code'
export type { CodeHighlightOptions, CodePluginOptions, HighlightedCode } from './code'
export { createImagePlugin, isLocalImage } from './image'
export type { ImagePluginOptions } from './image'
export { createTypeTablePlugin, getTypeTable } from './type-table'
export type { TypeTableEntry } from './type-table'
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
      options.image ? createImagePlugin(options.image === true ? {} : options.image) : null,
      options.typeTable === false ? null : createTypeTablePlugin(),
      ...(user.mdastPlugins ?? []),
    ],
  }
}
