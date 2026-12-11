import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import Badge from '../components/ui/Badge'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('Badge', () => {
  it('is an 18px pill in text-micro w500 (claude.ai "Preview" badge)', () => {
    render(<Badge>New</Badge>)
    const c = cls(screen.getByText('New'))
    for (const k of ['h-[18px]', 'rounded-full', 'text-micro', 'font-medium']) expect(c).toContain(k)
  })

  it('neutral is the default tone: secondary fill, secondary text', () => {
    render(<Badge>3</Badge>)
    const c = cls(screen.getByText('3'))
    expect(c).toContain('bg-[var(--fill-secondary)]')
    expect(c).toContain('text-[var(--text-secondary)]')
  })

  it('accent is the blue upsell tone', () => {
    render(<Badge tone="accent">Pro</Badge>)
    const c = cls(screen.getByText('Pro'))
    expect(c).toContain('bg-[var(--label-blue-bg)]')
    expect(c).toContain('text-[var(--text-accent)]')
  })

  it.each(['neutral', 'accent'])('%s has no hardcoded colour in the dark theme', (tone) => {
    const { theme } = renderDark(<Badge tone={tone}>x</Badge>)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
