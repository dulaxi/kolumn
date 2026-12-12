import { describe, it, expect, afterEach } from 'vitest'
import { createRef } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import Textarea from '../components/ui/Textarea'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('Textarea', () => {
  it('default follows Input: --fill-field, no rest border, 14px, 8px radius, blue focus + halo', () => {
    render(<Textarea aria-label="d" />)
    const c = cls(screen.getByRole('textbox'))
    for (const k of ['bg-[var(--fill-field)]', 'border-transparent', 'text-body', 'rounded-lg',
      'focus:border-[var(--fill-accent)]', 'focus:shadow-[var(--focus-halo)]', 'resize-none']) {
      expect(c).toContain(k)
    }
  })

  it('filled is the same field fill', () => {
    render(<Textarea variant="filled" aria-label="d" />)
    expect(cls(screen.getByRole('textbox'))).toContain('bg-[var(--fill-field)]')
  })

  it('bare drops box, fill and focus border (inline editors, DESIGN.md §5)', () => {
    render(<Textarea variant="bare" aria-label="d" />)
    const c = cls(screen.getByRole('textbox'))
    expect(c).toContain('bg-transparent')
    expect(c).not.toContain('bg-[var(--fill-field)]')
    expect(c).not.toContain('focus:border-[var(--fill-accent)]')
  })

  it('error draws the danger border, which survives focus, and no blue', () => {
    render(<Textarea error aria-label="d" />)
    const c = cls(screen.getByRole('textbox'))
    expect(c).toContain('border-[var(--text-danger)]')
    expect(c).toContain('focus:border-[var(--text-danger)]')
    expect(c).not.toContain('focus:border-[var(--fill-accent)]')
  })

  it('forwards its ref', () => {
    const ref = createRef()
    render(<Textarea ref={ref} aria-label="d" />)
    expect(ref.current).toBe(screen.getByRole('textbox'))
  })

  it('autoGrow sets its height from scrollHeight as the value changes', () => {
    const { rerender } = render(<Textarea autoGrow value="a" onChange={() => {}} aria-label="d" />)
    const el = screen.getByRole('textbox')
    Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 96 })
    rerender(<Textarea autoGrow value={'a\nb\nc'} onChange={() => {}} aria-label="d" />)
    expect(el.style.height).toBe('96px')
  })

  it('autoGrow also grows on typing when uncontrolled', () => {
    render(<Textarea autoGrow aria-label="d" />)
    const el = screen.getByRole('textbox')
    Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 60 })
    fireEvent.input(el, { target: { value: 'x\ny' } })
    expect(el.style.height).toBe('60px')
  })

  it.each(['default', 'filled', 'bare'])('%s has no hardcoded colour in the dark theme', (variant) => {
    const { theme } = renderDark(<Textarea variant={variant} aria-label="d" />)
    expect(hardcodedColours(theme)).toEqual([])
  })

  it('error has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<Textarea error aria-label="d" />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
