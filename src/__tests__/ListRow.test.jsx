import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Folder } from '@phosphor-icons/react'
import ListRow from '../components/ui/ListRow'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('ListRow', () => {
  it('is a 32px-min, 8px-radius row that hovers to --fill-ghost-hover', () => {
    render(<ListRow title="Roadmap" onClick={() => {}} />)
    const c = cls(screen.getByRole('button', { name: /Roadmap/ }))
    for (const k of ['min-h-8', 'rounded-lg', 'hover:bg-[var(--fill-ghost-hover)]', 'text-body']) expect(c).toContain(k)
  })

  it('with onClick it is a button that fires', async () => {
    const onClick = vi.fn()
    render(<ListRow title="Roadmap" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalled()
  })

  it('without onClick it is not a button', () => {
    render(<ListRow title="Roadmap" />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('Roadmap')).toBeInTheDocument()
  })

  it('selected is mauve-cream, never blue, and keeps it on hover', () => {
    render(<ListRow title="Roadmap" onClick={() => {}} selected />)
    const row = screen.getByRole('button')
    const c = cls(row)
    expect(c).toContain('bg-[var(--color-mauve-cream)]')
    expect(c).not.toContain('hover:bg-[var(--fill-ghost-hover)]')
    // Blue is focus only: no accent outside the focus-visible ring.
    expect(c.filter((k) => !k.startsWith('focus-visible:')).join(' ')).not.toMatch(/accent/)
    expect(row).toHaveAttribute('aria-current', 'true')
  })

  it('renders icon (16px slot), description and trailing', () => {
    render(
      <ListRow icon={<Folder size={16} />} title="Roadmap" description="3 boards" trailing={<span>⋯</span>} />,
    )
    expect(screen.getByText('3 boards')).toHaveClass('text-caption')
    expect(screen.getByText('⋯')).toBeInTheDocument()
    expect(document.querySelector('svg')).not.toBeNull()
  })

  it.each([false, true])('selected=%s has no hardcoded colour in the dark theme', (selected) => {
    const { theme } = renderDark(
      <ListRow icon={<Folder size={16} />} title="t" description="d" trailing="x" selected={selected} onClick={() => {}} />,
    )
    expect(hardcodedColours(theme)).toEqual([])
  })
})
