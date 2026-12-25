import convert from 'npm-to-yarn'

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun'

export const DEFAULT_PACKAGE_MANAGERS: Array<PackageManager> = ['npm', 'pnpm', 'yarn', 'bun']

/**
 * Converts an npm command into the same command for each package manager.
 * A bare package list (`solid-js vite`) is treated as `npm install ...`.
 */
export function toPackageManagerCommands(
  input: string,
  managers: Array<PackageManager> = DEFAULT_PACKAGE_MANAGERS,
): Array<{ manager: PackageManager; command: string }> {
  const npm = input
    .trim()
    .split('\n')
    .map((line) =>
      /^(?:npm|npx)\s/.test(line.trim()) ? line.trim() : `npm install ${line.trim()}`,
    )
    .join('\n')
  return managers.map((manager) => ({
    manager,
    command: manager === 'npm' ? npm : convert(npm, manager),
  }))
}
