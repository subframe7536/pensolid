import { mdxToJs } from 'satteri'
import type { MdastPluginList } from 'satteri'

import { createCalloutPlugin } from './callout'
import { createCodePlugin, parseCodeTitle } from './code'
import { createImagePlugin, isLocalImage } from './image'
import { toPackageManagerCommands } from './package-install'
import { createTypeTablePlugin, getTypeTable } from './type-table'

async function compile(
  source: string,
  plugins: MdastPluginList = [createCalloutPlugin()],
): Promise<string> {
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

describe('image plugin', () => {
  it('imports local images through @solidjs/image', async () => {
    const code = await compile(
      '![Banner](./assets/a.png "Caption")\n\nText ![inline](b.webp) and ![remote](https://x.dev/c.png)\n\n![public](/d.png)\n',
      [createImagePlugin()],
    )
    expect(code).toContain('import { Image as __PensolidImage } from "pensolid/ui/image"')
    expect(code).toContain('import __ps_image_0 from "./assets/a.png?image"')
    expect(code).toContain('import __ps_image_1 from "./b.webp?image"')
    expect(code).toMatch(
      /_jsx\(__PensolidImage, \{\s+image: __ps_image_0,\s+alt: "Banner",\s+title: "Caption"/,
    )
    // The sole image replaces its paragraph; remote and public images stay <img>.
    expect(code).not.toMatch(/_components\.p, \{ children: _jsx\(__PensolidImage/)
    expect(code).toContain('src: "https://x.dev/c.png"')
    expect(code).toContain('src: "/d.png"')
  })

  it('detects local images', () => {
    expect(isLocalImage('./a.png')).toBe(true)
    expect(isLocalImage('img/a.JPG?x=1')).toBe(true)
    expect(isLocalImage('/a.png')).toBe(false)
    expect(isLocalImage('data:image/png;base64,xx')).toBe(false)
    expect(isLocalImage('./a.svg')).toBe(false)
  })
})

describe('type table', () => {
  const fixture = new URL('./fixtures/props.ts', import.meta.url).pathname

  it('reads properties with docs, defaults and flags', async () => {
    const table = await getTypeTable(fixture, 'ButtonProps')
    expect(table).toEqual({
      label: { type: 'string', description: 'Text on the button.', required: true },
      variant: { type: '"solid" | "ghost"', description: 'Visual style.', default: "'solid'" },
      ghost: { type: 'boolean', deprecated: true },
      onClick: { type: '(event: MouseEvent) => void' },
    })
    expect(Object.keys(await getTypeTable(fixture, 'AliasProps'))).toEqual([
      'label',
      'variant',
      'ghost',
      'onClick',
    ])
  }, 30_000)

  it('replaces <AutoTypeTable> in MDX', async () => {
    const { code } = await mdxToJs(
      '<AutoTypeTable path="./fixtures/props.ts" name="ButtonProps" />\n',
      {
        mdastPlugins: [createTypeTablePlugin()],
        fileURL: new URL('./doc.mdx', import.meta.url),
      },
    )
    expect(code).toContain('_jsx(TypeTable')
    expect(code).toContain('"Text on the button."')
  }, 30_000)
})
