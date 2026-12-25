import type { StandardSchemaV1 } from '@standard-schema/spec'

type FieldType = 'string' | 'boolean' | 'string[]'

const PAGE_FIELDS: Record<string, FieldType> = {
  title: 'string',
  description: 'string',
  icon: 'string',
}

const META_FIELDS: Record<string, FieldType> = {
  title: 'string',
  description: 'string',
  icon: 'string',
  root: 'boolean',
  defaultOpen: 'boolean',
  collapsible: 'boolean',
  pages: 'string[]',
}

function matches(value: unknown, type: FieldType): boolean {
  switch (type) {
    case 'string[]':
      return Array.isArray(value) && value.every((item) => typeof item === 'string')
    case 'string':
      return typeof value === 'string'
    default:
      return typeof value === 'boolean'
  }
}

function checkFields(
  data: Record<string, unknown>,
  fields: Record<string, FieldType>,
  file: string,
): Record<string, unknown> {
  const problems = Object.entries(fields)
    .filter(([key, type]) => data[key] !== undefined && !matches(data[key], type))
    .map(
      ([key, type]) =>
        `  - "${key}" must be ${type === 'string[]' ? 'an array of strings' : `a ${type}`}`,
    )
  if (problems.length > 0) {
    throw new TypeError(`[pensolid] Invalid data in ${file}:\n${problems.join('\n')}`)
  }
  return data
}

function formatIssues(issues: ReadonlyArray<StandardSchemaV1.Issue>): string {
  return issues
    .map((issue) => {
      const path = (issue.path ?? [])
        .map((segment) => String(typeof segment === 'object' ? segment.key : segment))
        .join('.')
      return `  - ${path ? `${path}: ` : ''}${issue.message}`
    })
    .join('\n')
}

async function runSchema(
  schema: StandardSchemaV1,
  data: Record<string, unknown>,
  file: string,
): Promise<Record<string, unknown>> {
  const result = await schema['~standard'].validate(data)
  if (result.issues) {
    throw new TypeError(`[pensolid] Invalid data in ${file}:\n${formatIssues(result.issues)}`)
  }
  const value = result.value
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`[pensolid] Schema for ${file} must return an object`)
  }
  return { ...value }
}

/**
 * Validates frontmatter with the collection schema, or type-checks the built-in
 * fields when there is no schema.
 */
export function validatePage(
  data: Record<string, unknown>,
  file: string,
  schema?: StandardSchemaV1,
): Promise<Record<string, unknown>> | Record<string, unknown> {
  return schema ? runSchema(schema, data, file) : checkFields(data, PAGE_FIELDS, file)
}

export function validateMeta(
  data: Record<string, unknown>,
  file: string,
  schema?: StandardSchemaV1,
): Promise<Record<string, unknown>> | Record<string, unknown> {
  return schema ? runSchema(schema, data, file) : checkFields(data, META_FIELDS, file)
}
