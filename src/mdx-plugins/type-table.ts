import { fileURLToPath } from 'node:url'

import path from 'pathe'
import { defineMdastPlugin } from 'satteri'
import type { MdastPluginEntry } from 'satteri'

import { importOptional } from '../vite/optional'

import { toMdast } from './utils'

export interface TypeTableEntry {
  type: string
  description?: string
  default?: string
  required?: boolean
  deprecated?: boolean
}

type TS = typeof import('typescript')

let tsPromise: Promise<TS> | undefined

function loadTypeScript(): Promise<TS> {
  tsPromise ??= importOptional<TS & { default?: TS }>('typescript').then(
    (mod: TS & { default?: TS }) => mod.default ?? mod,
    (error: unknown) => {
      throw new Error(
        '[pensolid] <AutoTypeTable> needs `typescript`. Install it with `pnpm add -D typescript`.',
        {
          cause: error,
        },
      )
    },
  )
  return tsPromise
}

/**
 * Reads the properties of an exported interface or type alias with the
 * TypeScript compiler, for `<AutoTypeTable path="./props.ts" name="Props" />`.
 */
export async function getTypeTable(
  file: string,
  name: string,
): Promise<Record<string, TypeTableEntry>> {
  const ts = await loadTypeScript()
  const program = ts.createProgram([file], {
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.Preserve,
  })
  const checker = program.getTypeChecker()
  const sourceFile = program.getSourceFile(file)
  const moduleSymbol = sourceFile ? checker.getSymbolAtLocation(sourceFile) : undefined
  if (!moduleSymbol) {
    throw new Error(`[pensolid] <AutoTypeTable>: cannot read ${file}`)
  }
  let symbol = checker.getExportsOfModule(moduleSymbol).find((entry) => entry.name === name)
  if (!symbol) {
    throw new Error(`[pensolid] <AutoTypeTable>: ${file} has no export named "${name}"`)
  }
  if (symbol.flags & ts.SymbolFlags.Alias) {
    symbol = checker.getAliasedSymbol(symbol)
  }
  const type = checker.getDeclaredTypeOfSymbol(symbol)
  const entries: Record<string, TypeTableEntry> = {}

  for (const prop of checker.getPropertiesOfType(type)) {
    const declaration = prop.valueDeclaration ?? prop.declarations?.[0]
    const optional = (prop.flags & ts.SymbolFlags.Optional) !== 0
    let propType = declaration
      ? checker.getTypeOfSymbolAtLocation(prop, declaration)
      : checker.getTypeOfSymbol(prop)
    if (optional) {
      propType = checker.getNonNullableType(propType)
    }
    const tags = prop.getJsDocTags(checker)
    const tag = (tagName: string): string | undefined => {
      const found = tags.find((entry) => entry.name === tagName)
      return found ? ts.displayPartsToString(found.text).trim() : undefined
    }
    const entry: TypeTableEntry = {
      type: checker.typeToString(propType, declaration, ts.TypeFormatFlags.NoTruncation),
    }
    const description = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim()
    if (description) {
      entry.description = description
    }
    const defaultValue = tag('default') ?? tag('defaultValue')
    if (defaultValue) {
      entry.default = defaultValue
    }
    if (!optional) {
      entry.required = true
    }
    if (tags.some((item) => item.name === 'deprecated')) {
      entry.deprecated = true
    }
    entries[prop.name] = entry
  }
  return entries
}

interface JsxAttribute {
  type: string
  name?: string
  value?: unknown
}

/**
 * Replaces `<AutoTypeTable path="./file.ts" name="Props" />` with a filled
 * `<TypeTable type={...} />` at build time, like `AutoTypeTable` in Fumadocs.
 * `path` is relative to the MDX file.
 */
export function createTypeTablePlugin(): MdastPluginEntry {
  return (ctx) => {
    const fileURL = ctx.fileURL
    return defineMdastPlugin({
      name: 'pensolid:type-table',
      async mdxJsxFlowElement(node) {
        if (node.name !== 'AutoTypeTable') {
          return undefined
        }
        // Satteri types attributes as a closed union; only name/value are read.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        const attrs = node.attributes as unknown as Array<JsxAttribute>
        const read = (key: string): string | undefined => {
          const value = attrs.find(
            (attr) => attr.type === 'mdxJsxAttribute' && attr.name === key,
          )?.value
          return typeof value === 'string' ? value : undefined
        }
        const file = read('path')
        const name = read('name')
        if (!file || !name) {
          throw new Error('[pensolid] <AutoTypeTable> needs string `path` and `name` attributes')
        }
        if (
          !fileURL ||
          fileURL.protocol !== 'file:' ||
          fileURL.pathname.includes('pensolid-remote:')
        ) {
          throw new Error('[pensolid] <AutoTypeTable> only works in local files')
        }
        const absolute = path.resolve(path.dirname(fileURLToPath(fileURL)), file)
        const table = await getTypeTable(absolute, name)
        return toMdast({
          type: 'mdxJsxFlowElement',
          name: 'TypeTable',
          attributes: [
            {
              type: 'mdxJsxAttribute',
              name: 'type',
              value: { type: 'mdxJsxAttributeValueExpression', value: JSON.stringify(table) },
            },
          ],
          children: [],
        })
      },
    })
  }
}
