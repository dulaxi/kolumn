import { describe, it, expect } from 'vitest'
import { drawsInColour } from '../components/ui/profilePicture/drawsInColour'

const KNOWN_ONE_COLOUR = {
  '5b': [0, 10], '5c': [0, 10], '24': [13, 16], '29': [2, 12, 13, 14, 15], '43': [8, 9, 13, 17],
}

describe('drawsInColour', () => {
  it('is false for the known one-colour pairs', () => {
    for (const [style, seeds] of Object.entries(KNOWN_ONE_COLOUR)) {
      for (const seed of seeds) expect(drawsInColour({ style, seed, colour: 'Lime' })).toBe(false)
    }
  })
  it('is true for the same styles at another seed', () => {
    for (const style of Object.keys(KNOWN_ONE_COLOUR)) {
      expect(drawsInColour({ style, seed: 1, colour: 'Lime' })).toBe(true)
    }
  })
  it('exempts styles 23 and 49 and the Sand colour', () => {
    expect(drawsInColour({ style: '23', seed: 0, colour: 'Lime' })).toBe(true)
    expect(drawsInColour({ style: '49', seed: 0, colour: 'Lime' })).toBe(true)
    expect(drawsInColour({ style: '29', seed: 2, colour: 'Sand' })).toBe(true)
  })
})
