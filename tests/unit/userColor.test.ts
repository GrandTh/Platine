import { describe, expect, it } from 'vitest'
import { COLOR_PALETTE, shortId, userColor } from '~/composables/useUserColor'

describe('userColor (couleur fixe par personne)', () => {
  it('donne toujours la même couleur pour un même uid', () => {
    const uid = '3f2a9c10-1111-4222-8333-444455556666'
    expect(userColor(uid)).toBe(userColor(uid))
  })

  it('renvoie une couleur de la palette, au format #rrggbb', () => {
    for (let i = 0; i < 200; i++) {
      const c = userColor(`uid-${i}`)
      expect(COLOR_PALETTE).toContain(c)
      expect(c).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('répartit les membres sur la palette (pas une seule couleur)', () => {
    const colors = new Set(Array.from({ length: 100 }, (_, i) => userColor(crypto.randomUUID() + i)))
    expect(colors.size).toBeGreaterThan(10)
  })

  it('palette au format #rrggbb, sans doublon', () => {
    expect(new Set(COLOR_PALETTE).size).toBe(COLOR_PALETTE.length)
    for (const c of COLOR_PALETTE) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('shortId', () => {
  it('nom de repli « User-XXXX » à partir des 4 premiers caractères', () => {
    expect(shortId('ab12cd34-...')).toBe('User-AB12')
  })
})
