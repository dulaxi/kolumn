import { describe, test, expect, vi, afterEach, beforeEach } from 'vitest'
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
// The open submenu's panel (the top-level panel is a role="menu" as well).
const subPanel = () => document.querySelector('[data-submenu-panel]')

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

describe('Menu.Sub — vertical clamp', () => {
  const rect = (top) => ({ top, bottom: top + 32, left: 10, right: 210, width: 200, height: 32, x: 10, y: top, toJSON() {} })
  const open = async (rowTop, panelHeight) => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect(rowTop))
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(panelHeight)
    render(<SubHarness />)
    await userEvent.click(screen.getByRole('menuitem', { name: /Move to/ }))
    return document.querySelector('[data-submenu-panel]')
  }
  afterEach(() => vi.restoreAllMocks())

  test('stays aligned to the row (6px up) when it fits', async () => {
    const panel = await open(200, 100)
    expect(panel.style.top).toBe('194px')
  })

  test('a panel taller than the viewport scrolls inside a viewport-high cap', async () => {
    const panel = await open(300, window.innerHeight + 400)
    expect(panel.style.maxHeight).toBe('calc(100vh - 12px)')
    expect(panel.style.overflowY).toBe('auto')
    expect(panel.style.top).toBe('6px')
  })

  test('shifts up so its bottom stays inside the viewport near the bottom edge', async () => {
    const panel = await open(window.innerHeight - 40, 300)
    expect(parseFloat(panel.style.top) + 300).toBeLessThanOrEqual(window.innerHeight - 6)
    expect(parseFloat(panel.style.top)).toBeLessThan(window.innerHeight - 40 - 6)
  })
})

describe('Menu.Sub', () => {
  const subTrigger = () => screen.getByRole('menuitem', { name: /Move to/ })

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
    expect(screen.getByText('Rename').closest('[role="menu"]').className).toMatch(/animate-dropdown-out/)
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
    expect(subPanel()).toHaveAttribute('data-side', 'right')
    expect(tokens(subPanel())).toContain('origin-top-left')
    cleanup()
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: window.innerWidth - 100, right: window.innerWidth - 10, top: 0, bottom: 28, width: 90, height: 28, x: 0, y: 0,
    })
    try {
      render(<SubHarness />)
      fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
      expect(subPanel()).toHaveAttribute('data-side', 'left')
      expect(tokens(subPanel())).toContain('origin-top-right')
    } finally {
      spy.mockRestore()
    }
  })

  test('the submenu panel is the menu surface: popover fill, 14px radius, ring + overlay shadow', () => {
    render(<SubHarness />)
    fireEvent.keyDown(subTrigger(), { key: 'ArrowRight' })
    const c = tokens(subPanel())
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
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /More/ }), { key: 'ArrowRight' })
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
      const row = screen.getByRole('menuitem', { name: /Label/ })
      fireEvent.mouseEnter(row.parentElement)
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS * 3) })
      expect(subPanel()).toBeNull()
      expect(screen.queryByText('Red')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  test('a disabled Sub ignores ArrowRight and click', () => {
    render(<DisabledSub />)
    const row = screen.getByRole('menuitem', { name: /Label/ })
    expect(row).toBeDisabled()
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    fireEvent.click(row)
    expect(subPanel()).toBeNull()
  })

  test('submenu rows are menuitems, and so are top-level rows', () => {
    render(<SubHarness />)
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Move to/ }), { key: 'ArrowRight' })
    expect(within(subPanel()).getAllByRole('menuitem').map((el) => el.textContent)).toEqual(['To do', 'Done'])
    expect(screen.getByText('Rename').closest('button')).toHaveAttribute('role', 'menuitem')
  })

  test('the Sub row points at its open panel with aria-controls', () => {
    render(<SubHarness />)
    const row = screen.getByRole('menuitem', { name: /Move to/ })
    expect(row).toHaveAttribute('aria-haspopup', 'menu')
    expect(row).not.toHaveAttribute('aria-controls')
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    expect(row).toHaveAttribute('aria-expanded', 'true')
    const id = row.getAttribute('aria-controls')
    expect(id).toBeTruthy()
    expect(document.getElementById(id)).toBe(subPanel())
  })
})

// ---- Design debt 2026-12-10: menu roles, portalled submenus ---------------
describe('Menu roles', () => {
  test('the panel is a menu and every kind of row says what it is', () => {
    render(
      <MenuHarness
        panel={
          <>
            <Menu.Label>Sort</Menu.Label>
            <Menu.Item onSelect={() => {}}>Rename</Menu.Item>
            <Menu.Item selected onSelect={() => {}}>Name</Menu.Item>
            <Menu.Item selected={false} onSelect={() => {}}>Date</Menu.Item>
            <Menu.Divider />
            <Menu.Item checkbox selected onSelect={() => {}}>High</Menu.Item>
            <Menu.Item checkbox selected={false} onSelect={() => {}}>Low</Menu.Item>
          </>
        }
      />,
    )
    const menu = screen.getByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: 'Rename' })).not.toHaveAttribute('aria-checked')
    expect(within(menu).getByRole('menuitemradio', { name: 'Name' })).toHaveAttribute('aria-checked', 'true')
    expect(within(menu).getByRole('menuitemradio', { name: 'Date' })).toHaveAttribute('aria-checked', 'false')
    expect(within(menu).getByRole('menuitemcheckbox', { name: 'High' })).toHaveAttribute('aria-checked', 'true')
    expect(within(menu).getByRole('menuitemcheckbox', { name: 'Low' })).toHaveAttribute('aria-checked', 'false')
    expect(within(menu).getByRole('separator')).toBeInTheDocument()
  })

  test('a falsy non-boolean selected still makes a radio, unchecked', () => {
    render(<MenuHarness panel={<Menu.Item selected={''} onSelect={() => {}}>Name</Menu.Item>} />)
    expect(screen.getByRole('menuitemradio', { name: 'Name' })).toHaveAttribute('aria-checked', 'false')
  })

  test("a caller's own role wins (Select's options) and gets no aria-checked", () => {
    render(<MenuHarness panel={<Menu.Item role="option" selected aria-selected onSelect={() => {}}>A</Menu.Item>} />)
    const opt = screen.getByRole('option', { name: 'A' })
    expect(opt).not.toHaveAttribute('aria-checked')
  })

  test('panelRole lets a non-menu panel stay a dialog', () => {
    render(
      <Menu open onOpenChange={() => {}} panelRole="dialog" panel={<ul><li>Ana</li></ul>}>
        <button type="button">t</button>
      </Menu>,
    )
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('dialog')).toHaveTextContent('Ana')
  })
})

describe('Menu.Sub — portalled panel', () => {
  const row = () => screen.getByRole('menuitem', { name: /Move to/ })
  const subPanel = () => document.querySelector('[data-submenu-panel]')
  const rect = (r) => ({ ...r, width: r.right - r.left, height: r.bottom - r.top, x: r.left, y: r.top, toJSON() {} })

  test('renders in a body-level portal, outside a scrolling parent, fixed to the row', () => {
    render(
      <div style={{ overflow: 'auto', height: 40 }} data-testid="scroller">
        <SubHarness />
      </div>,
    )
    const wrap = row().parentElement
    vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue(rect({ left: 100, right: 300, top: 50, bottom: 78 }))
    fireEvent.keyDown(row(), { key: 'ArrowRight' })
    const panel = subPanel()
    expect(panel.parentElement).toBe(document.body)
    expect(screen.getByTestId('scroller').contains(panel)).toBe(false)
    expect(panel.closest('[role="menu"]')).toBe(panel)
    expect(panel).toHaveAttribute('data-menu-root')
    expect(panel.style.position).toBe('fixed')
    expect(panel.style.top).toBe('44px') // 6px above the row
    expect(panel.style.left).toBe('306px') // 6px past the row's right edge
  })

  test('flipped, it sits 6px left of the row', () => {
    render(<SubHarness />)
    const wrap = row().parentElement
    vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue(rect({ left: window.innerWidth - 150, right: window.innerWidth - 10, top: 20, bottom: 48 }))
    fireEvent.keyDown(row(), { key: 'ArrowRight' })
    expect(subPanel()).toHaveAttribute('data-side', 'left')
    expect(subPanel().style.left).toBe('')
    expect(subPanel().style.right).toBe(`${document.documentElement.clientWidth - (window.innerWidth - 150) + 6}px`)
  })

  test('follows the row when an ancestor scrolls', () => {
    render(<SubHarness />)
    const wrap = row().parentElement
    const spy = vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue(rect({ left: 0, right: 200, top: 100, bottom: 128 }))
    fireEvent.keyDown(row(), { key: 'ArrowRight' })
    expect(subPanel().style.top).toBe('94px')
    spy.mockReturnValue(rect({ left: 0, right: 200, top: 60, bottom: 88 }))
    act(() => { fireEvent.scroll(document.body) })
    expect(subPanel().style.top).toBe('54px')
  })

  test('hover-intent spans the row and the portalled panel', () => {
    vi.useFakeTimers()
    try {
      render(<SubHarness />)
      fireEvent.mouseEnter(row().parentElement)
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS) })
      const toDo = screen.getByText('To do').closest('button')
      // Pointer moves from the row straight into the portalled panel: React's
      // enter/leave follow the component tree, so the Sub is not left.
      fireEvent.mouseOut(row(), { relatedTarget: toDo })
      fireEvent.mouseOver(toDo, { relatedTarget: row() })
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS * 2) })
      expect(screen.getByText('To do')).toBeInTheDocument()
      // Leaving the panel for the page closes it after the delay.
      fireEvent.mouseOut(toDo, { relatedTarget: document.body })
      act(() => { vi.advanceTimersByTime(SUBMENU_HOVER_MS) })
      expect(screen.queryByText('To do')).toBeNull()
      expect(screen.getByText('Rename')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  test('a click inside the portalled submenu does not close the parent menu; outside does', async () => {
    const onPick = vi.fn()
    render(<SubHarness onPick={onPick} />)
    await userEvent.click(row())
    fireEvent.mouseDown(subPanel())
    expect(screen.getByText('Rename').closest('[role="menu"]').className).not.toMatch(/animate-dropdown-out/)
    await userEvent.click(screen.getByText('Done'))
    expect(onPick).toHaveBeenCalledWith('done')
    expect(screen.getByText('Rename').closest('[role="menu"]').className).not.toMatch(/animate-dropdown-out/)
    fireEvent.mouseDown(document.body)
    expect(screen.getByText('Rename').closest('[role="menu"]').className).toMatch(/animate-dropdown-out/)
  })

  test('a nested submenu is portalled too and still counts as inside', () => {
    function Nested() {
      const [open, setOpen] = useState(true)
      return (
        <Menu open={open} onOpenChange={setOpen} panel={
          <Menu.Sub label="Move to">
            <Menu.Sub label="Board B">
              <Menu.Item onSelect={() => {}}>Backlog</Menu.Item>
            </Menu.Sub>
          </Menu.Sub>
        }>
          <button type="button">t</button>
        </Menu>
      )
    }
    render(<Nested />)
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Move to/ }), { key: 'ArrowRight' })
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Board B/ }), { key: 'ArrowRight' })
    const inner = screen.getByText('Backlog').closest('[data-submenu-panel]')
    expect(inner.parentElement).toBe(document.body)
    expect(document.activeElement).toBe(screen.getByText('Backlog').closest('button'))
    fireEvent.mouseDown(inner)
    expect(screen.getByRole('menuitem', { name: /Move to/ }).closest('[role="menu"]').className).not.toMatch(/animate-dropdown-out/)
    // Escape closes the innermost only and returns focus to its row.
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(screen.queryByText('Backlog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: /Board B/ }))
  })

  test('closing the parent menu removes the portalled panel', () => {
    function Closable() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button type="button" onClick={() => setOpen(false)}>close</button>
          <Menu open={open} onOpenChange={setOpen} panel={
            <Menu.Sub label="Move to"><Menu.Item onSelect={() => {}}>To do</Menu.Item></Menu.Sub>
          }>
            <span>t</span>
          </Menu>
        </>
      )
    }
    vi.useFakeTimers()
    try {
      render(<Closable />)
      fireEvent.keyDown(screen.getByRole('menuitem', { name: /Move to/ }), { key: 'ArrowRight' })
      expect(subPanel()).not.toBeNull()
      fireEvent.click(screen.getByText('close'))
      act(() => { vi.advanceTimersByTime(1000) })
      expect(subPanel()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

// ---- Fix round 1: the ARIA menu keyboard pattern on top-level menus --------
describe('Menu keyboard', () => {
  const rows = (
    <>
      <Menu.Label>Board</Menu.Label>
      <Menu.Item onSelect={() => {}}>Rename</Menu.Item>
      <Menu.Item disabled onSelect={() => {}}>Archive</Menu.Item>
      <Menu.Divider />
      <Menu.Item onSelect={() => {}}>Pin</Menu.Item>
      <Menu.Item destructive onSelect={() => {}}>Delete</Menu.Item>
    </>
  )
  const row = (name) => screen.getByRole('menuitem', { name })
  const trigger = () => screen.getByRole('button', { name: 'Trigger' })

  test('↓ ↑ move between rows, skip disabled ones and wrap; Home / End jump', () => {
    render(<MenuHarness panel={rows} />)
    row('Rename').focus()
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(row('Pin')) // Archive is disabled
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(row('Delete'))
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(row('Rename')) // wraps
    fireEvent.keyDown(document.activeElement, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(row('Delete')) // wraps back
    fireEvent.keyDown(document.activeElement, { key: 'Home' })
    expect(document.activeElement).toBe(row('Rename'))
    fireEvent.keyDown(document.activeElement, { key: 'End' })
    expect(document.activeElement).toBe(row('Delete'))
  })

  test('Enter on the trigger opens the menu with its first row focused', async () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    expect(document.activeElement).toBe(row('Rename'))
  })

  test('Space on the trigger does too', async () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    trigger().focus()
    await userEvent.keyboard(' ')
    expect(document.activeElement).toBe(row('Rename'))
  })

  test('↓ on a closed trigger opens the menu on its first row', () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    trigger().focus()
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' })
    expect(document.activeElement).toBe(row('Rename'))
  })

  test('a pointer open leaves focus where it was', async () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    await userEvent.click(trigger())
    expect(row('Rename')).toBeInTheDocument()
    expect(document.activeElement).toBe(trigger())
  })

  test('a keyboard-opened portalled menu focuses its first row once placed', async () => {
    function Portalled() {
      const [open, setOpen] = useState(false)
      return (
        <Menu open={open} onOpenChange={setOpen} portal panel={rows}>
          <button type="button" onClick={() => setOpen((v) => !v)}>Trigger</button>
        </Menu>
      )
    }
    render(<Portalled />)
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    expect(row('Rename').closest('[role="menu"]').parentElement).toBe(document.body)
    expect(document.activeElement).toBe(row('Rename'))
  })

  test('Escape from a row closes the menu and returns focus to the trigger', async () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(document.activeElement).toBe(trigger())
    expect(row('Rename').closest('[role="menu"]').className).toMatch(/animate-dropdown-out/)
  })

  test('Tab from a row closes the menu and continues from the trigger', async () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    fireEvent.keyDown(document.activeElement, { key: 'Tab' })
    expect(document.activeElement).toBe(trigger())
    expect(row('Rename').closest('[role="menu"]').className).toMatch(/animate-dropdown-out/)
  })

  // jsdom has no default Tab action, so this pins the contract the browser
  // relies on: an open panel is not inert; the moment Tab closes it (same
  // render, before the default action) the fading panel is inert, so the
  // browser's Tab from the trigger skips it instead of landing on a row that
  // is about to unmount (which would drop focus to <body>).
  test('a closing panel is inert, so the browser\'s Tab moves on past it', async () => {
    render(<MenuHarness panel={rows} initialOpen={false} />)
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    const panel = row('Rename').closest('[role="menu"]')
    expect(panel.hasAttribute('inert')).toBe(false)
    const tab = fireEvent.keyDown(document.activeElement, { key: 'Tab' })
    expect(tab).toBe(true) // not preventDefault-ed: the browser's Tab still runs
    expect(panel.hasAttribute('inert')).toBe(true)
    expect(panel.className).toMatch(/animate-dropdown-out/)
    expect(document.activeElement).toBe(trigger())
  })

  test('a closing portalled panel is inert too', async () => {
    function Portalled() {
      const [open, setOpen] = useState(false)
      return (
        <Menu open={open} onOpenChange={setOpen} portal panel={rows}>
          <button type="button" onClick={() => setOpen((v) => !v)}>Trigger</button>
        </Menu>
      )
    }
    render(<Portalled />)
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    const panel = row('Rename').closest('[role="menu"]')
    expect(panel.hasAttribute('inert')).toBe(false)
    fireEvent.keyDown(document.activeElement, { key: 'Tab' })
    expect(panel.hasAttribute('inert')).toBe(true)
  })

  test('↓ inside a submenu stays in the submenu (the parent does not also move)', () => {
    render(<SubHarness />)
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Move to/ }), { key: 'ArrowRight' })
    fireEvent.keyDown(document.activeElement, { key: 'End' })
    expect(document.activeElement).toBe(screen.getByText('Done').closest('button'))
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByText('To do').closest('button'))
  })

  test('non-button rows: Enter activates; a search box keeps Home / End and ↓ steps into the rows', () => {
    const pick = vi.fn()
    render(
      <MenuHarness panel={
        <>
          <input aria-label="Search" />
          <div role="menuitem" tabIndex={-1} onClick={pick}>Ana</div>
          <div role="menuitem" tabIndex={-1} onClick={() => {}}>Ben</div>
        </>
      } />,
    )
    const search = screen.getByRole('textbox', { name: 'Search' })
    search.focus()
    fireEvent.keyDown(search, { key: 'Home' })
    expect(document.activeElement).toBe(search)
    fireEvent.keyDown(search, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByText('Ana'))
    fireEvent.keyDown(document.activeElement, { key: 'Enter' })
    expect(pick).toHaveBeenCalledTimes(1)
  })

  test('a dialog-role Popover gets none of this', () => {
    render(
      <Menu open onOpenChange={() => {}} panelRole="dialog" panel={<><button type="button">A</button><button type="button">B</button></>}>
        <button type="button">t</button>
      </Menu>,
    )
    screen.getByRole('button', { name: 'A' }).focus()
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'A' }))
  })
})

// A touch phone: every Menu is a bottom sheet (Popover), and a Menu.Sub in
// it drills in instead of opening a side panel.
describe('Menu.Sub — inside a phone bottom sheet', () => {
  const realMatchMedia = window.matchMedia
  beforeEach(() => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('pointer: coarse') || query.includes('max-width'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  })
  afterEach(() => { window.matchMedia = realMatchMedia })

  const onPick = vi.fn()
  const panel = (
    <>
      <Menu.Label>2 cards</Menu.Label>
      <Menu.Sub label="Set due date">
        <Menu.Item onSelect={onPick}>Today</Menu.Item>
        <Menu.Item onSelect={() => {}}>Tomorrow</Menu.Item>
      </Menu.Sub>
      <Menu.Item onSelect={() => {}}>Clear selection</Menu.Item>
    </>
  )
  const sheet = () => document.querySelector('[data-sheet]')
  const visible = (el) => !el.closest('[hidden]')
  const back = () => screen.queryByRole('menuitem', { name: /^Back/ })

  test('tapping a Sub row shows its items under a back row and hides the parent rows', () => {
    render(<MenuHarness panel={panel} />)
    expect(sheet()).not.toBeNull()
    const row = screen.getByRole('menuitem', { name: 'Set due date' })
    fireEvent.click(row)
    expect(back()).toHaveTextContent('Set due date')
    expect(document.activeElement).toBe(back())
    expect(visible(screen.getByRole('menuitem', { name: 'Today' }))).toBe(true)
    expect(visible(screen.getByText('Clear selection'))).toBe(false)
    expect(visible(row)).toBe(false)
    // Inside the sheet: no portalled, fixed-position side panel.
    expect(document.querySelector('[data-submenu-panel]')).toBeNull()
    expect(sheet().contains(screen.getByRole('menuitem', { name: 'Today' }))).toBe(true)
  })

  test('the back row restores the parent list and focuses the Sub row', () => {
    render(<MenuHarness panel={panel} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    fireEvent.click(back())
    expect(back()).toBeNull()
    expect(screen.queryByText('Today')).toBeNull()
    const row = screen.getByRole('menuitem', { name: 'Set due date' })
    expect(visible(row)).toBe(true)
    expect(document.activeElement).toBe(row)
  })

  test('Escape and ← go back one level; a second Escape closes the menu', () => {
    render(<MenuHarness panel={panel} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(screen.queryByText('Today')).toBeNull()
    expect(sheet()).not.toHaveAttribute('inert')
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' })
    expect(screen.queryByText('Today')).toBeNull()
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(sheet()).toHaveAttribute('inert')
  })

  test('↑↓ move among the drilled rows only', () => {
    render(<MenuHarness panel={panel} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Today' }))
    fireEvent.keyDown(document.activeElement, { key: 'End' })
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Tomorrow' }))
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(back())
  })

  test('closing resets the drill: a quick reopen shows the parent list', () => {
    render(<MenuHarness panel={panel} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    const trigger = screen.getByRole('button', { name: 'Trigger' })
    fireEvent.click(trigger) // close
    fireEvent.click(trigger) // reopen, inside the exit animation
    expect(back()).toBeNull()
    expect(screen.queryByText('Today')).toBeNull()
    expect(visible(screen.getByRole('menuitem', { name: 'Set due date' }))).toBe(true)
  })

  test('leaving sheet mode while drilled clears the drill; Escape then closes', () => {
    const listeners = new Set()
    let phone = true
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      get matches() { return phone && (query.includes('pointer: coarse') || query.includes('max-width')) },
      media: query,
      addEventListener: (_, fn) => listeners.add({ fn, query }),
      removeEventListener: () => {},
    }))
    render(<MenuHarness panel={panel} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    expect(back()).not.toBeNull()
    act(() => {
      phone = false
      for (const l of listeners) l.fn({ matches: false })
    })
    expect(sheet()).toBeNull()
    expect(back()).toBeNull()
    const row = screen.getByRole('menuitem', { name: 'Set due date' })
    expect(visible(row)).toBe(true)
    row.focus()
    fireEvent.keyDown(row, { key: 'Escape' })
    expect(screen.getByRole('menu')).toHaveAttribute('inert')
  })

  test('picking a drilled item runs it', () => {
    onPick.mockClear()
    render(<MenuHarness panel={panel} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set due date' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Today' }))
    expect(onPick).toHaveBeenCalledTimes(1)
  })
})
