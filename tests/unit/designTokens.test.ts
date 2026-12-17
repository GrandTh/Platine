import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Garde-fou de la refonte : toute couleur passe par un token. Chaque
// var(--color-…) utilisée doit être définie dans main.css (@theme), sinon la
// couleur tombe silencieusement (transparent / héritée).
const css = readFileSync('app/assets/css/main.css', 'utf8')
const defined = new Set([...css.matchAll(/(--color-[a-z0-9-]+)\s*:/g)].map(m => m[1]))

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : /\.(vue|ts|css)$/.test(name) ? [p] : []
  })
}

describe('tokens de couleur', () => {
  it('les tokens de base de la refonte sont définis', () => {
    for (const t of ['ground', 'surface', 'surface-2', 'surface-3', 'line', 'line-strong', 'ink', 'ink-2', 'ink-3', 'album', 'caution']) {
      expect(defined.has(`--color-${t}`), `--color-${t}`).toBe(true)
    }
  })

  it('chaque var(--color-…) utilisée dans app/ est définie', () => {
    const missing: string[] = []
    for (const file of walk('app')) {
      for (const m of readFileSync(file, 'utf8').matchAll(/var\((--color-[a-z0-9-]+)/g)) {
        if (!defined.has(m[1]!)) missing.push(`${file}: ${m[1]}`)
      }
    }
    expect(missing).toEqual([])
  })
})
