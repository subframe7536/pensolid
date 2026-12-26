import { normalizeBase, stripBase, withBase } from './base'

describe('base helpers', () => {
  it('normalizes', () => {
    expect(normalizeBase(undefined)).toBe('/')
    expect(normalizeBase('repo')).toBe('/repo/')
    expect(normalizeBase('/repo')).toBe('/repo/')
  })

  it('adds the base to root-relative paths only', () => {
    expect(withBase('/docs', '/repo/')).toBe('/repo/docs')
    expect(withBase('/', '/repo/')).toBe('/repo/')
    expect(withBase('/repo/docs', '/repo/')).toBe('/repo/docs')
    expect(withBase('#x', '/repo/')).toBe('#x')
    expect(withBase('https://x.dev/a', '/repo/')).toBe('https://x.dev/a')
    expect(withBase('//cdn.dev/a', '/repo/')).toBe('//cdn.dev/a')
    expect(withBase('/docs', '/')).toBe('/docs')
  })

  it('strips the base', () => {
    expect(stripBase('/repo/docs/a', '/repo/')).toBe('/docs/a')
    expect(stripBase('/repo', '/repo/')).toBe('/')
    expect(stripBase('/docs', '/')).toBe('/docs')
  })
})
