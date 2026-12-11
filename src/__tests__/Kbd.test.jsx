import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import Kbd from '../components/ui/Kbd'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('Kbd', () => {
  it('renders a <kbd> chip: 22px, --fill-secondary, 6px radius, 12px sans secondary (DESIGN.md key chips)', () => {
    render(<Kbd>Esc</Kbd>)
    const el = screen.getByText('Esc')
    expect(el.tagName).toBe('KBD')
    const c = cls(el)
    for (const k of ['h-[22px]', 'min-w-[22px]', 'rounded-md', 'bg-[var(--fill-secondary)]', 'text-caption', 'font-sans', 'text-[var(--text-secondary)]']) {
      expect(c).toContain(k)
    }
    expect(c).not.toContain('font-mono')
  })

  it('passes className through', () => {
    render(<Kbd className="ml-1">K</Kbd>)
    expect(cls(screen.getByText('K'))).toContain('ml-1')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<Kbd>⌘</Kbd>)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
