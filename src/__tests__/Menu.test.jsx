import { describe, test, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent, act, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Menu from '../components/ui/Menu'
import { SUBMENU_HOVER_MS } from '../constants/motion'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())

function MenuHarness({ panel, initialOpen = true }) {
  const [open, setOpen] = useState(initialOpen)
  return (
    <Menu open={open} onOpenChange={setOpen} panel={panel}>
      <button type="button" onClick={() => setOpen((v) => !v)}>Trigger</button>
    </Menu>
  )
}

describe('Menu', () => {
  test('Menu.Item fires onSelect when clicked', async () => {
    const onSelect = vi.fn()
    render(
      <MenuHarness
        panel={<Menu.Item onSelect={onSelect}>Settings</Menu.Item>}
      />,
    )
    await userEvent.click(screen.getByText('Settings'))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  test('Menu.Item destructive applies red styling', () => {
    render(
      <MenuHarness
        panel={<Menu.Item destructive onSelect={() => {}}>Delete</Menu.Item>}
      />,
    )
    const item = screen.getByText('Delete').closest('button')
    expect(item.className).toMatch(/text-\[var\(--label-red-text\)\]/)
  })

  test('Menu.Item selected (single-select) shows a trailing checkmark', () => {
    const { container } = render(
      <MenuHarness
        panel={<Menu.Item selected onSelect={() => {}}>Sort by date</Menu.Item>}
      />,
    )
    // The trailing check has weight="bold" w-3.5 h-3.5
    const svgs = container.querySelectorAll('svg')
    expect(svgs.length).toBeGreaterThan(0)
  })

  test('Menu.Item checkbox renders a leading checkbox glyph', () => {
    const { container } = render(
      <MenuHarness
        panel={<Menu.Item checkbox selected={false} onSelect={() => {}}>High</Menu.Item>}
      />,
    )
    // The checkbox span gets a 14px square with a border
    const checkbox = container.querySelector('.w-3\\.5.h-3\\.5.rounded-md.border')
    expect(checkbox).toBeTruthy()
  })

  test('Menu.Divider renders a 1px divider', () => {
    const { container } = render(
      <MenuHarness
        panel={
          <>
            <Menu.Item onSelect={() => {}}>One</Menu.Item>
            <Menu.Divider />
            <Menu.Item onSelect={() => {}}>Two</Menu.Item>
          </>
        }
      />,
    )
    const divider = container.querySelector('.h-px')
    expect(divider).toBeTruthy()
  })

  test('Menu.Label renders a section heading', () => {
    render(
      <MenuHarness
        panel={
          <>
            <Menu.Label>Section</Menu.Label>
            <Menu.Item onSelect={() => {}}>Item</Menu.Item>
          </>
        }
      />,
    )
    expect(screen.getByText('Section')).toBeTruthy()
  })
})

// ---- Task 6b: two-line items (claude.ai model picker) and submenus --------
// Appended; the tests above are unchanged.
const tokens = (el) => el.className.split(/\s+/)

describe('Menu.Item description', () => {
  test('without description the row is the 28px one-line row', () => {
    render(<MenuHarness panel={<Menu.Item onSelect={() => {}}>Plain</Menu.Item>} />)
    const row = screen.getByText('Plain').closest('button')
    expect(tokens(row)).toContain('h-control')
    expect(row).not.toHaveAttribute('data-has-description')
  })

  test('description adds a 13px (text-footnote) secondary second line and lets the row grow', () => {
    render(
      <MenuHarness
        panel={<Menu.Item description="For complex work" onSelect={() => {}}>Opus</Menu.Item>}
      />,
    )
    const row = screen.getByText('Opus').closest('button')
    expect(tokens(row)).not.toContain('h-control')
    expect(tokens(row)).toContain('min-h-control')
    expect(row).toHaveAttribute('data-has-description')
    const desc = screen.getByText('For complex work')
    for (const k of ['text-footnote', 'text-[var(--text-secondary)]']) expect(tokens(desc)).toContain(k)
    expect(tokens(desc)).not.toContain('text-caption')
    expect(row).toContainElement(desc)
  })
})

function SubHarness({ onPick = () => {} }) {
  const [open, setOpen] = useState(true)
  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      panel={
        <>
          <Menu.Item onSelect={() => {}}>Rename</Menu.Item>
          <Menu.Sub label="Move to">
            <Menu.Item onSelect={() => onPick('todo')}>To do</Menu.Item>
            <Menu.Item onSelect={() => onPick('done')}>Done</Menu.Item>
          </Menu.Sub>
        </>
      }
    >
      <button type="button">Trigger</button>
    </Menu>
  )
}

describe('Menu.Sub', () => {
  const subTrigger = () => screen.getByRole('button', { name: /Move to/ })

  test('is a menu row with a trailing caret that announces a submenu, closed at rest', () => {
    render(<SubHarness />)
    const t = subTrigger()
    expect(t).toHaveAttribute('aria-haspopup', 'menu')
    expect(t).toHaveAttribute('aria-expanded', 'false')
    expect(tokens(t)).toContain('h-control')
    expect(t.querySelector('svg')).not.toBeNull()
    expect(screen.queryByText('To do')).toBeNull()
  })

  test('hover opens after the hover delay, leaving closes', () => {
    vi.useFakeTimers()
    try {
      render(<SubHarness />)
      fireEvent.mouseEnter(subTrigger().parentElement)
      expect(screen.queryByText('To do')).toBeNull()
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS) })
      expect(screen.getByText('To do')).toBeInTheDocument()
      expect(subTrigger()).toHaveAttribute('aria-expanded', 'true')
      fireEvent.mouseLeave(subTrigger().parentElement)
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS) })
      expect(screen.queryByText('To do')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  test('click opens it (and a second click keeps it open)', async () => {
    render(<SubHarness />)
    await userEvent.click(subTrigger())
    expect(screen.getByText('To do')).toBeInTheDocument()
    await userEvent.click(subTrigger())
    expect(screen.getByText('To do')).toBeInTheDocument()
  })

  test('ArrowRight opens it and focuses its first item', () => {
    render(<SubHarness />)
    subTrigger().focus()
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(screen.getByText('To do').closest('button'))
  })

  test('ArrowDown / ArrowUp move inside the submenu', () => {
    render(<SubHarness />)
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByText('Done').closest('button'))
    fireEvent.keyDown(document.activeElement, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(screen.getByText('To do').closest('button'))
  })

  test('ArrowLeft closes only the submenu and returns focus to its row', () => {
    render(<SubHarness />)
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' })
    expect(screen.queryByText('To do')).toBeNull()
    expect(screen.getByText('Rename')).toBeInTheDocument()
    expect(document.activeElement).toBe(subTrigger())
  })

  test('Escape closes only the submenu; a second Escape closes the menu', () => {
    render(<SubHarness />)
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(screen.queryByText('To do')).toBeNull()
    expect(screen.getByText('Rename')).toBeInTheDocument()
    expect(document.activeElement).toBe(subTrigger())
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    // Popover's deferred unmount: the panel is on its way out.
    expect(screen.getByText('Rename').closest('[role="dialog"]').className).toMatch(/animate-dropdown-out/)
  })

  test('an item in the submenu fires its onSelect', async () => {
    const onPick = vi.fn()
    render(<SubHarness onPick={onPick} />)
    await userEvent.click(subTrigger())
    await userEvent.click(screen.getByText('Done'))
    expect(onPick).toHaveBeenCalledWith('done')
  })

  test('opens to the right, flipping left when the viewport has no room', () => {
    render(<SubHarness />)
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    expect(tokens(screen.getByRole('menu'))).toContain('left-full')
    cleanup()
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: window.innerWidth - 100, right: window.innerWidth - 10, top: 0, bottom: 28, width: 90, height: 28, x: 0, y: 0,
    })
    try {
      render(<SubHarness />)
      fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
      expect(tokens(screen.getByRole('menu'))).toContain('right-full')
    } finally {
      spy.mockRestore()
    }
  })

  test('the submenu panel is the menu surface: popover fill, 14px radius, ring + overlay shadow', () => {
    render(<SubHarness />)
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    const c = tokens(screen.getByRole('menu'))
    for (const k of ['bg-[var(--surface-popover)]', 'rounded-menu', 'shadow-[var(--overlay-ring),var(--shadow-overlay)]']) expect(c).toContain(k)
  })

  test('description and submenu have no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(
      <Menu open onOpenChange={() => {}} panel={
        <>
          <Menu.Item description="d" onSelect={() => {}}>A</Menu.Item>
          <Menu.Sub label="More" icon={<span />}><Menu.Item onSelect={() => {}}>B</Menu.Item></Menu.Sub>
        </>
      }>
        <button type="button">t</button>
      </Menu>,
    )
    fireEvent.keyDown(screen.getByRole('button', { name: /More/ }), { key: 'ArrowRight' })
    expect(hardcodedColours(theme)).toEqual([])
  })
})

// ---- Task 6b fix round 1: disabled Sub, submenu roles ---------------------
describe('Menu.Sub — disabled and roles', () => {
  function DisabledSub() {
    return (
      <Menu open onOpenChange={() => {}} panel={
        <Menu.Sub label="Label" disabled><Menu.Item onSelect={() => {}}>Red</Menu.Item></Menu.Sub>
      }>
        <button type="button">t</button>
      </Menu>
    )
  }

  test('a disabled Sub never opens on hover', () => {
    vi.useFakeTimers()
    try {
      render(<DisabledSub />)
      const row = screen.getByRole('button', { name: /Label/ })
      fireEvent.mouseEnter(row.parentElement)
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS * 3) })
      expect(screen.queryByRole('menu')).toBeNull()
      expect(screen.queryByText('Red')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  test('a disabled Sub ignores ArrowRight and click', () => {
    render(<DisabledSub />)
    const row = screen.getByRole('button', { name: /Label/ })
    expect(row).toBeDisabled()
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    fireEvent.click(row)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  test('submenu rows are menuitems; top-level rows are unchanged buttons', () => {
    render(<SubHarness />)
    fireEvent.keyDown(screen.getByRole('button', { name: /Move to/ }), { key: 'ArrowRight' })
    const menu = screen.getByRole('menu')
    expect(within(menu).getAllByRole('menuitem').map((el) => el.textContent)).toEqual(['To do', 'Done'])
    expect(screen.getByText('Rename').closest('button')).not.toHaveAttribute('role')
  })

  test('the Sub row points at its open panel with aria-controls', () => {
    render(<SubHarness />)
    const row = screen.getByRole('button', { name: /Move to/ })
    expect(row).toHaveAttribute('aria-haspopup', 'menu')
    expect(row).not.toHaveAttribute('aria-controls')
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    expect(row).toHaveAttribute('aria-expanded', 'true')
    const id = row.getAttribute('aria-controls')
    expect(id).toBeTruthy()
    expect(document.getElementById(id)).toBe(screen.getByRole('menu'))
  })
})
