import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Tabs from '../components/ui/Tabs'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

const ITEMS = [
  { value: 'active', label: 'Active' },
  { value: 'shared', label: 'Shared', count: 3 },
  { value: 'archived', label: 'Archived' },
]

function Harness({ initial = 'active', onValueChange = () => {} }) {
  const [value, setValue] = useState(initial)
  return (
    <Tabs
      ariaLabel="Boards"
      items={ITEMS}
      value={value}
      onValueChange={(v) => { setValue(v); onValueChange(v) }}
    />
  )
}

describe('Tabs', () => {
  it('is a labelled tablist of tabs; the current one is aria-selected', () => {
    render(<Harness />)
    expect(screen.getByRole('tablist', { name: 'Boards' })).toBeInTheDocument()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(3)
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
  })

  it('tabs are claude.ai underline tabs: 28px, 12px sides, 14px w450, rounded top', () => {
    render(<Harness />)
    const c = cls(screen.getByRole('tab', { name: 'Active' }))
    for (const k of ['h-control', 'px-3', 'text-body', 'font-[450]', 'rounded-t-lg']) expect(c).toContain(k)
  })

  it('active is primary text with a 2px ink underline; inactive is secondary with none', () => {
    render(<Harness />)
    const active = screen.getByRole('tab', { name: 'Active' })
    const idle = screen.getByRole('tab', { name: /Shared/ })
    expect(cls(active)).toContain('text-[var(--text-primary)]')
    expect(cls(idle)).toContain('text-[var(--text-secondary)]')
    const bar = active.querySelector('[data-tab-underline]')
    expect(bar).not.toBeNull()
    for (const k of ['h-0.5', 'bg-[var(--ink)]']) expect(cls(bar)).toContain(k)
    expect(idle.querySelector('[data-tab-underline]')).toBeNull()
  })

  it('renders an optional count muted after the label', () => {
    render(<Harness />)
    const count = screen.getByText('3')
    expect(cls(count)).toContain('text-[var(--text-secondary)]')
    expect(screen.getByRole('tab', { name: /Shared/ })).toContainElement(count)
  })

  it('roving tabindex: only the current tab is in the tab order', () => {
    render(<Harness initial="shared" />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((t) => t.tabIndex)).toEqual([-1, 0, -1])
  })

  it('click selects', async () => {
    const onValueChange = vi.fn()
    render(<Harness onValueChange={onValueChange} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Archived' }))
    expect(onValueChange).toHaveBeenCalledWith('archived')
    expect(screen.getByRole('tab', { name: 'Archived' })).toHaveAttribute('aria-selected', 'true')
  })

  it('ArrowRight / ArrowLeft move selection and focus, wrapping at the ends', () => {
    render(<Harness />)
    const tabs = () => screen.getAllByRole('tab')
    tabs()[0].focus()
    fireEvent.keyDown(tabs()[0], { key: 'ArrowRight' })
    expect(tabs()[1]).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tabs()[1])
    fireEvent.keyDown(tabs()[1], { key: 'ArrowLeft' })
    fireEvent.keyDown(tabs()[0], { key: 'ArrowLeft' })
    expect(tabs()[2]).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tabs()[2])
  })

  it('Home / End jump to the first / last tab', () => {
    render(<Harness initial="shared" />)
    const tabs = () => screen.getAllByRole('tab')
    fireEvent.keyDown(tabs()[1], { key: 'End' })
    expect(tabs()[2]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tabs()[2], { key: 'Home' })
    expect(tabs()[0]).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tabs()[0])
  })

  it('focus is the blue flush ring, never the selected look', () => {
    render(<Harness />)
    const c = cls(screen.getByRole('tab', { name: 'Active' }))
    expect(c).toContain('focus-visible:outline-[var(--fill-accent)]')
    expect(c).toContain('focus-visible:shadow-[var(--focus-halo)]')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<Tabs ariaLabel="x" items={ITEMS} value="shared" onValueChange={() => {}} />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
