// Shared check for the Task 6 primitives: rendered inside a
// data-theme="dark" wrapper, no element may carry a hardcoded colour — no
// hex / rgb() / named Tailwind palette class, and every arbitrary colour
// class must read a token (`bg-[var(--…)]`). Theme-awareness then comes
// from index.css alone.
import { render } from '@testing-library/react'
import { findColours } from './designSystemScan'

const COLOUR_CLASS = /^(?:[\w-]+:)*!?(?:bg|text|border(?:-[xytrbl])?|fill|stroke|ring|outline|shadow|divide|placeholder|caret|accent|decoration)-\[(.+)\](?:\/\d+)?$/
// Arbitrary values that are not colours: sizes and keywords.
const NOT_COLOUR = /^(?:[\d.]+(?:px|rem|em|%)?|inherit|initial|unset|auto)$/

export function hardcodedColours(root) {
  const out = []
  for (const el of [root, ...root.querySelectorAll('*')]) {
    const cls = el.getAttribute('class') || ''
    const style = el.getAttribute('style') || ''
    for (const { value } of findColours(`${cls} ${style}`)) out.push(`${el.tagName} ${value}`)
    for (const c of cls.split(/\s+/)) {
      const m = c.match(COLOUR_CLASS)
      if (m && !NOT_COLOUR.test(m[1]) && !m[1].includes('var(--')) out.push(`${el.tagName} ${c}`)
    }
  }
  return out
}

export function renderDark(ui) {
  const utils = render(<div data-theme="dark">{ui}</div>)
  return { ...utils, theme: utils.container.firstChild }
}
