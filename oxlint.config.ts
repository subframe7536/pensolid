import { subfLint } from '@subf/config/oxlint'

export default subfLint({
  ignorePatterns: ['dist/**', 'node_modules/**', 'docs/dist/**', 'docs/routes.d.ts'],
  solid: true,
  typeAware: true,
})
