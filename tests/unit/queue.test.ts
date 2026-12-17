import { describe, expect, it } from 'vitest'
import { compareQueue, seededRank, skipQuorum, type QueueSortKey, withVoteIntent } from '../../shared/utils/queue'

const t = (id: string, votes: number, createdAt: number): QueueSortKey => ({ id, votes, createdAt })
const order = (list: QueueSortKey[], seed?: string | null) =>
  [...list].sort((a, b) => compareQueue(a, b, seed)).map(x => x.id)

describe('seededRank', () => {
  it('est déterministe pour un même id et une même graine', () => {
    expect(seededRank('abc', 'seed')).toBe(seededRank('abc', 'seed'))
  })
  it('change avec la graine', () => {
    expect(seededRank('abc', 'seed-1')).not.toBe(seededRank('abc', 'seed-2'))
  })
  it('renvoie un entier non signé 32 bits', () => {
    const r = seededRank('track-42', 'xyz')
    expect(Number.isInteger(r)).toBe(true)
    expect(r).toBeGreaterThanOrEqual(0)
    expect(r).toBeLessThan(2 ** 32)
  })
})

describe('compareQueue (tri de la file, partagé client/serveur)', () => {
  it('place les morceaux les plus votés en premier', () => {
    expect(order([t('a', 1, 1), t('b', 3, 2), t('c', 2, 3)])).toEqual(['b', 'c', 'a'])
  })

  it('à égalité de votes, le plus ancien passe d’abord (FIFO)', () => {
    expect(order([t('late', 2, 300), t('early', 2, 100), t('mid', 2, 200)])).toEqual(['early', 'mid', 'late'])
  })

  it('sans shuffle, les morceaux à 0 vote restent en FIFO', () => {
    expect(order([t('z2', 0, 20), t('z1', 0, 10), t('z3', 0, 30)])).toEqual(['z1', 'z2', 'z3'])
  })

  it('avec shuffle, les 0-vote suivent seededRank, les votés gardent la priorité', () => {
    const zeros = ['z1', 'z2', 'z3', 'z4', 'z5'].map((id, i) => t(id, 0, i))
    const list = [...zeros, t('voted', 1, 99)]
    const seed = 'room-seed'
    const result = order(list, seed)
    expect(result[0]).toBe('voted')
    const expected = [...zeros].sort((a, b) => seededRank(a.id, seed) - seededRank(b.id, seed)).map(x => x.id)
    expect(result.slice(1)).toEqual(expected)
  })

  it('le même seed donne le même ordre (tous les clients et le serveur)', () => {
    const list = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => t(id, 0, i))
    expect(order(list, 's1')).toEqual(order([...list].reverse(), 's1'))
  })

  it('le shuffle ne touche pas aux égalités entre morceaux votés', () => {
    expect(order([t('b', 1, 200), t('a', 1, 100)], 'seed')).toEqual(['a', 'b'])
  })
})

describe('skipQuorum (vote pour passer)', () => {
  it.each([
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 2],
    [5, 3],
    [10, 5],
    [11, 6]
  ])('%i membre(s) → %i vote(s) requis', (members, quorum) => {
    expect(skipQuorum(members)).toBe(quorum)
  })
})

describe('withVoteIntent', () => {
  const base = ['a', 'b']
  it('sans intention : état serveur tel quel', () => {
    expect(withVoteIntent(base, 'me', undefined)).toBe(base)
  })
  it('intention de voter : ajoute le votant une seule fois', () => {
    expect(withVoteIntent(base, 'me', true)).toEqual(['a', 'b', 'me'])
    expect(withVoteIntent(['me'], 'me', true)).toEqual(['me'])
  })
  it('intention de dévoter : retire le votant, sans toucher aux autres', () => {
    expect(withVoteIntent(['a', 'me', 'b'], 'me', false)).toEqual(['a', 'b'])
    expect(withVoteIntent(base, 'me', false)).toEqual(base)
  })
})
