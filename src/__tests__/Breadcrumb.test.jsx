import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Breadcrumb from '../components/ui/Breadcrumb'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('Breadcrumb', () => {
  it('is a labelled nav with an ordered list of crumbs', () => {
    render(<Breadcrumb items={[{ label: 'Projects', href: '/projects' }, { label: 'Klay FM' }]} />)
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(nav).getAllByRole('listitem')).toHaveLength(2)
  })

  it('href crumbs are links, onClick crumbs are buttons, in secondary text', async () => {
    const onClick = vi.fn()
    render(<Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Team', onClick }, { label: 'Board' }]} />)
    const link = screen.getByRole('link', { name: 'Home' })
    expect(link).toHaveAttribute('href', '/')
    expect(cls(link)).toContain('text-[var(--text-secondary)]')
    const btn = screen.getByRole('button', { name: 'Team' })
    expect(cls(btn)).toContain('text-[var(--text-secondary)]')
    await userEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('the last crumb is the current page in primary text, never a link', () => {
    render(<Breadcrumb items={[{ label: 'Projects', href: '/p' }, { label: 'Klay FM', href: '/p/1' }]} />)
    const current = screen.getByText('Klay FM')
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current.tagName).toBe('SPAN')
    expect(cls(current)).toContain('text-[var(--text-primary)]')
  })

  it('separates crumbs with an aria-hidden "/" in secondary text', () => {
    const { container } = render(<Breadcrumb items={[{ label: 'A', href: '/a' }, { label: 'B', href: '/b' }, { label: 'C' }]} />)
    const seps = container.querySelectorAll('[data-breadcrumb-sep]')
    expect(seps).toHaveLength(2)
    for (const s of seps) {
      expect(s).toHaveTextContent('/')
      expect(s).toHaveAttribute('aria-hidden', 'true')
      expect(cls(s)).toContain('text-[var(--text-secondary)]')
    }
  })

  it('text is 14px body; a trailing slot follows the last crumb', () => {
    render(<Breadcrumb items={[{ label: 'Board' }]} trailing={<button type="button">More</button>} />)
    const nav = screen.getByRole('navigation')
    expect(cls(nav)).toContain('text-body')
    expect(within(nav).getByRole('button', { name: 'More' })).toBeInTheDocument()
  })

  it('crumb actions take the blue flush focus ring', () => {
    render(<Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Now' }]} />)
    expect(cls(screen.getByRole('link'))).toContain('focus-visible:outline-[var(--fill-accent)]')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<Breadcrumb items={[{ label: 'A', href: '/' }, { label: 'B', onClick: () => {} }, { label: 'C' }]} />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
