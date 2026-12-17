import { describe, expect, it } from 'vitest'
import { stripTopic } from '../../shared/utils/youtube'
import { parseIsoDuration } from '../../server/utils/youtube'

describe('stripTopic', () => {
  it.each([
    ['Teddy Swims - Topic', 'Teddy Swims'],
    ['Daft Punk - topic', 'Daft Punk'],
    ['Daft Punk -Topic  ', 'Daft Punk'],
    ['DaftPunkVEVO', 'DaftPunkVEVO'],
    ['Topic Records', 'Topic Records'],
    ['  Justice  ', 'Justice']
  ])('« %s » → « %s »', (input, expected) => {
    expect(stripTopic(input)).toBe(expected)
  })
})

describe('parseIsoDuration', () => {
  it.each([
    ['PT3M42S', 222],
    ['PT1H2M3S', 3723],
    ['PT45S', 45],
    ['PT10M', 600],
    ['PT2H', 7200],
    ['PT0S', 0]
  ])('%s → %i s', (iso, seconds) => {
    expect(parseIsoDuration(iso)).toBe(seconds)
  })

  it.each([undefined, '', 'P1D', '3:42', 'PTXS'])('valeur invalide %s → undefined', (iso) => {
    expect(parseIsoDuration(iso)).toBeUndefined()
  })
})
