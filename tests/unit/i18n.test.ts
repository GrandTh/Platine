import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import fr from '../../i18n/locales/fr.json'
import en from '../../i18n/locales/en.json'

type Tree = { [k: string]: string | Tree }

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') out[key] = v
    else Object.assign(out, flatten(v, key))
  }
  return out
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : /\.(vue|ts)$/.test(name) ? [p] : []
  })
}

const FR = flatten(fr as Tree)
const EN = flatten(en as Tree)
// Variables entre accolades d'un message : {title}, {count}…
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()

describe('traductions FR / EN', () => {
  it('les deux langues ont exactement les mêmes clés', () => {
    expect(Object.keys(EN).filter(k => !(k in FR))).toEqual([])
    expect(Object.keys(FR).filter(k => !(k in EN))).toEqual([])
  })

  it('aucun texte vide', () => {
    const empty = [...Object.entries(FR), ...Object.entries(EN)].filter(([, v]) => !v.trim()).map(([k]) => k)
    expect(empty).toEqual([])
  })

  it('les mêmes variables {x} dans les deux langues', () => {
    const diff = Object.keys(FR).filter(k => k in EN && vars(FR[k]!).join() !== vars(EN[k]!).join())
    expect(diff).toEqual([])
  })

  it('chaque clé littérale utilisée dans le code existe (t(\'…\') / $t(\'…\'))', () => {
    const missing: string[] = []
    for (const file of [...walk('app'), ...walk('server')]) {
      const src = readFileSync(file, 'utf8')
      for (const m of src.matchAll(/\$?\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
        const key = m[1]!
        // Une clé qui désigne un sous-arbre (ex. pluriels) compte aussi.
        const exists = key in FR || Object.keys(FR).some(k => k.startsWith(`${key}.`))
        if (!exists) missing.push(`${file}: ${key}`)
      }
    }
    expect(missing).toEqual([])
  })
})
