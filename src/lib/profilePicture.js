import { PROFILE_COLORS, DEFAULT_PROFILE_COLOR } from '../constants/colors'
import { STYLE_IDS } from '../components/ui/profilePicture/styles'
import { PICTURE_COLOURS } from '../components/ui/profilePicture/colours'

export const SEED_LIMIT = 100000
export { DEFAULT_PROFILE_COLOR }
const MONOGRAM = '15'
const MAX_ATTEMPTS = 50

// First letter of a name as A-Z, accents folded ("Élan" -> "E"); null if it isn't one.
export function initialOf(name) {
  const first = String(name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase()
  return first >= 'A' && first <= 'Z' && first.length === 1 ? first : null
}

const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))]

function rollOnce(current, displayName, random) {
  const style = pick(STYLE_IDS.filter((id) => id !== current?.style), random)
  const colour = pick(PICTURE_COLOURS, random).name
  let seed = Math.min(SEED_LIMIT - 1, Math.floor(random() * SEED_LIMIT))
  const letter = style === MONOGRAM ? initialOf(displayName) : null
  if (letter) {
    seed = seed - (seed % 26) + (letter.charCodeAt(0) - 65)
    if (seed >= SEED_LIMIT) seed -= 26
  }
  return { style, seed, colour }
}

// A fresh picture that is never the current style. `isAcceptable` lets callers
// skip drawings that would come out one-colour; after 50 tries the last roll stands.
export function rollPicture({ current, displayName, random = Math.random, isAcceptable = () => true } = {}) {
  let picture
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    picture = rollOnce(current, displayName, random)
    if (isAcceptable(picture)) break
  }
  return picture
}

export function isPicture(v) {
  return !!v
    && STYLE_IDS.includes(v.style)
    && PICTURE_COLOURS.some((c) => c.name === v.colour)
    && Number.isInteger(v.seed) && v.seed >= 0 && v.seed < SEED_LIMIT
}

export const needsTeammateColour = (color) => !color || color === DEFAULT_PROFILE_COLOR

export const randomTeammateColour = (random = Math.random) => pick(PROFILE_COLORS, random).value
