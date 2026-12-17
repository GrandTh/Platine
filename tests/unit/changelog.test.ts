import { describe, expect, it } from 'vitest'
import { APP_VERSION, CHANGELOG } from '~/utils/changelog'

const semver = (v: string) => v.split('.').map(Number)
const cmp = (a: string, b: string) => {
  const [x, y] = [semver(a), semver(b)]
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! - y[i]!
  return 0
}

describe('changelog', () => {
  it('APP_VERSION est la première entrée', () => {
    expect(APP_VERSION).toBe(CHANGELOG[0]!.version)
  })

  it('versions semver, dates ISO valides', () => {
    for (const e of CHANGELOG) {
      expect(e.version).toMatch(/^\d+\.\d+\.\d+$/)
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(e.date))).toBe(false)
    }
  })

  it('du plus récent au plus ancien, sans doublon', () => {
    for (let i = 1; i < CHANGELOG.length; i++) {
      expect(cmp(CHANGELOG[i - 1]!.version, CHANGELOG[i]!.version)).toBeGreaterThan(0)
      expect(CHANGELOG[i - 1]!.date >= CHANGELOG[i]!.date).toBe(true)
    }
  })

  it('chaque entrée a des nouveautés ou des corrections', () => {
    for (const e of CHANGELOG) {
      expect((e.features?.length ?? 0) > 0 || e.fixes === true).toBe(true)
      for (const f of e.features ?? []) expect(f.fr.trim()).not.toBe('')
    }
  })
})
