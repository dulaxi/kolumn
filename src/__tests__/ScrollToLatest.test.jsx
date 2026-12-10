import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ScrollToLatest from '../components/ui/ScrollToLatest'
import { OVERLAY_EXIT_MS } from '../constants/motion'
import { renderDark, hardcodedColours } from './uiDarkTheme'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const css = readFileSync(join(resolve(__dirname, '..'), 'index.css'), 'utf8')

afterEach(() => { cleanup(); vi.useRealTimers() })
const cls = (el) => el.className.split(/\s+/)

describe('ScrollToLatest', () => {
  it('renders nothing while hidden', () => {
    render(<ScrollToLatest visible={false} onClick={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('is a labelled 36px round floating button with an arrow-down icon', () => {
    render(<ScrollToLatest visible onClick={() => {}} />)
    const b = screen.getByRole('button', { name: 'Jump to latest' })
    for (const k of ['size-9', 'rounded-full', 'bg-[var(--surface-popover)]', 'shadow-[var(--overlay-ring),var(--shadow-overlay)]']) {
      expect(cls(b)).toContain(k)
    }
    expect(b.querySelector('svg')).not.toBeNull()
  })

  it('takes a custom label and fires onClick', async () => {
    const onClick = vi.fn()
    render(<ScrollToLatest visible onClick={onClick} label="New messages" />)
    await userEvent.click(screen.getByRole('button', { name: 'New messages' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('fades in with an animation class that the reduced-motion guard lists', () => {
    render(<ScrollToLatest visible onClick={() => {}} />)
    expect(cls(screen.getByRole('button'))).toContain('animate-fade-in-overlay')
  })

  it('both reduced-motion selector lists name the fade classes (DESIGN.md §7)', () => {
    // The OS media-query list and the data-motion="reduced" list.
    const blocks = [css.match(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation: none !important/)[0],
      css.match(/:root\[data-motion="reduced"\] :is\([\s\S]*?animation: none !important/)[0]]
    for (const b of blocks) {
      expect(b).toContain('.animate-fade-in-overlay')
      expect(b).toContain('.animate-fade-out-overlay')
    }
  })

  it('fades out, inert, then unmounts after the overlay exit duration', () => {
    vi.useFakeTimers()
    const { rerender } = render(<ScrollToLatest visible onClick={() => {}} />)
    rerender(<ScrollToLatest visible={false} onClick={() => {}} />)
    const b = screen.getByRole('button', { hidden: true })
    expect(cls(b)).toContain('animate-fade-out-overlay')
    expect(cls(b)).toContain('pointer-events-none')
    expect(b).toHaveAttribute('tabindex', '-1')
    act(() => { vi.advanceTimersByTime(OVERLAY_EXIT_MS) })
    expect(screen.queryByRole('button', { hidden: true })).toBeNull()
  })

  it('has the blue flush focus ring', () => {
    render(<ScrollToLatest visible onClick={() => {}} />)
    expect(cls(screen.getByRole('button'))).toContain('focus-visible:outline-[var(--fill-accent)]')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<ScrollToLatest visible onClick={() => {}} />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
