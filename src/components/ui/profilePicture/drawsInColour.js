import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { colourByName, isSand } from './colours'
import { styleById } from './styles'

// Some frozen drawings draw no second colour for certain seeds. True when this
// picture shows its tone (styles 23 and 49, and Sand, are exempt by spec).
// Renders the drawing off-screen; client-side only.
export function drawsInColour(picture) {
  const style = styleById(picture.style)
  const colour = colourByName(picture.colour)
  if (!style || !colour) return false
  if (picture.style === '23' || picture.style === '49' || isSand(colour)) return true
  const host = document.createElement('div')
  const root = createRoot(host)
  const Draw = style.draw
  try {
    flushSync(() => {
      root.render(createElement('svg', { viewBox: '0 0 24 24' }, createElement(Draw, { n: picture.seed, colour })))
    })
    return host.innerHTML.includes(colour.tone)
  } finally {
    root.unmount()
  }
}
