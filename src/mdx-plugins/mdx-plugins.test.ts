import { mdxToJs } from 'satteri'

import { createCalloutPlugin } from './callout'
import { createCodePlugin, parseCodeTitle } from './code'
import { toPackageManagerCommands } from './package-install'

async function compile(source: string, plugins = [createCalloutPlugin()]): Promise<string> {
  const { code } = await mdxToJs(source, { mdastPlugins: plugins, features: { gfm: true } })
  return code
}

describe('callout plugin', () => {
  it('converts GitHub alerts', async () => {
    const code = await compile('> [!WARNING]\n> Be **careful**\n\n> plain quote\n')
    expect(code).toContain('_jsx(Callout, {\n            type: "warning"')
    expect(code).toContain('"Be "')
    expect(code).not.toContain('[!WARNING]')
    expect(code).toContain('_components.blockquote')
  })

  it('converts ::: blocks across paragraphs with a title', async () => {
    const code = await compile(':::tip[Pro tip]\nFirst\n\nSecond\n:::\n\nAfter 10:30\n')
    expect(code).toMatch(/type: "idea",\s+title: "Pro tip"/)
    expect(code).toContain('"First"')
    expect(code).toContain('"Second"')
    expect(code).toContain('"After 10:30"')
    expect(code).not.toContain(':::')
  })

  it('leaves unknown or unclosed markers alone', async () => {
    const code = await compile(':::unknown\nx\n:::\n\n:::note\nnever closed\n')
    expect(code).not.toContain('Callout')
  })
})

describe('code plugin', () => {
  it('parses titles from meta', () => {
    expect(parseCodeTitle('title="a b.ts" {1}')).toBe('a b.ts')
    expect(parseCodeTitle("filename='x.ts'")).toBe('x.ts')
    expect(parseCodeTitle('{1-3}')).toBeUndefined()
  })

  it('highlights fenced code into <CodeBlock>', async () => {
    const code = await compile('```ts title="x.ts" {1}\nconst a = 1 // [!code ++]\n```\n', [
      createCodePlugin({ highlight: {}, packageManagers: false }),
    ])
    expect(code).toContain('_jsx(CodeBlock')
    expect(code).toContain('title: "x.ts"')
    expect(code).toContain('--shiki-dark')
    expect(code).toContain('highlighted')
    expect(code).toContain('diff add')
  }, 20_000)

  it('turns npm fences into package manager tabs', async () => {
    const code = await compile('```npm\nnpm i -D vite\n```\n', [
      createCodePlugin({ highlight: false, packageManagers: ['npm', 'pnpm'] }),
    ])
    expect(code).toContain('items: ["npm", "pnpm"]')
    expect(code).toContain('groupId: "package-manager"')
    expect(code).toContain('code: "pnpm add -D vite"')
  })
})

describe('toPackageManagerCommands', () => {
  it('treats bare package names as installs', () => {
    expect(toPackageManagerCommands('solid-js', ['npm', 'yarn'])).toEqual([
      { manager: 'npm', command: 'npm install solid-js' },
      { manager: 'yarn', command: 'yarn add solid-js' },
    ])
  })
})
