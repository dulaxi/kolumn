// The seven picture colours (spec order) and how a tone renders.
export const PICTURE_COLOURS = [
  { name: 'Lime', bg: 'var(--color-lime-wash)', tone: 'var(--color-lime)' },
  { name: 'Mauve', bg: 'var(--color-mauve-wash)', tone: 'var(--color-mauve)' },
  { name: 'Copper', bg: 'var(--color-copper-wash)', tone: 'var(--color-copper)' },
  { name: 'Honey', bg: 'var(--color-honey-wash)', tone: 'var(--color-honey)' },
  { name: 'Mint', bg: 'var(--color-mint-wash)', tone: 'var(--color-olive)' },
  { name: 'Blue', bg: 'var(--label-blue-bg)', tone: 'var(--label-blue-text)' },
  { name: 'Sand', bg: 'var(--surface-hover)', tone: 'var(--color-stone)' },
]
export const colourByName = (name) => PICTURE_COLOURS.find((c) => c.name === name)
export const isSand = (c) => c.name === 'Sand'
export const toneFill = (c) => (isSand(c) ? 'var(--color-stone)' : c.tone)
export const toneOpacity = (c) => (isSand(c) ? 0.4 : 0.55)
