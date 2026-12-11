import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import Progress from '../components/ui/Progress'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)
const bar = () => screen.getByRole('progressbar')
const fill = () => bar().querySelector('[data-progress-fill]')

describe('Progress', () => {
  it('is a progressbar with aria-valuenow / min / max', () => {
    render(<Progress value={40} aria-label="Usage" />)
    expect(bar()).toHaveAttribute('aria-valuenow', '40')
    expect(bar()).toHaveAttribute('aria-valuemin', '0')
    expect(bar()).toHaveAttribute('aria-valuemax', '100')
    expect(bar()).toHaveAccessibleName('Usage')
  })

  it('fills value / max of the track', () => {
    render(<Progress value={3} max={4} aria-label="x" />)
    expect(fill().style.width).toBe('75%')
    expect(bar()).toHaveAttribute('aria-valuemax', '4')
  })

  it('clamps out-of-range values', () => {
    render(<Progress value={140} aria-label="x" />)
    expect(fill().style.width).toBe('100%')
    expect(bar()).toHaveAttribute('aria-valuenow', '100')
    cleanup()
    render(<Progress value={-5} aria-label="x" />)
    expect(fill().style.width).toBe('0%')
  })

  it('md is claude.ai\'s 8px pill (default); sm is 4px', () => {
    render(<Progress value={50} aria-label="x" />)
    for (const k of ['h-2', 'rounded-full']) expect(cls(bar())).toContain(k)
    cleanup()
    render(<Progress value={50} size="sm" aria-label="x" />)
    expect(cls(bar())).toContain('h-1')
  })

  it('neutral: --fill-secondary track, ink bar (text tokens are never fills)', () => {
    render(<Progress value={50} aria-label="x" />)
    expect(cls(bar())).toContain('bg-[var(--fill-secondary)]')
    expect(cls(fill())).toContain('bg-[var(--ink)]')
  })

  it.each([
    ['warning', 'bg-[var(--color-honey)]'],
    ['danger', 'bg-[var(--color-red)]'],
  ])('%s fills with its meaning colour on a 12%% tint of it', (tone, fillClass) => {
    render(<Progress value={80} tone={tone} aria-label="x" />)
    expect(cls(fill())).toContain(fillClass)
    expect(bar().className).toMatch(/color-mix\(in_srgb,var\(--color-(honey|red)\)_12%,transparent\)/)
  })

  it('label renders as 13px secondary text after the bar and becomes aria-valuetext', () => {
    render(<Progress value={79} label="79%" aria-label="Weekly" />)
    const label = screen.getByText('79%')
    for (const k of ['text-footnote', 'text-[var(--text-secondary)]']) expect(cls(label)).toContain(k)
    expect(bar()).toHaveAttribute('aria-valuetext', '79%')
  })

  it.each(['neutral', 'warning', 'danger'])('%s has no hardcoded colour in the dark theme', (tone) => {
    const { theme } = renderDark(<Progress value={60} tone={tone} label="60%" aria-label="x" />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
