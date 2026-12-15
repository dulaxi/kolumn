// Owner-picked global details and claude.ai parity rows 1–34 of pick sheet 2
// (Task 8a, 2026-12-10; DESIGN.md §4, §5, §7). One test pins each built row.
import { describe, test, expect, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Textarea from '../components/ui/Textarea'
import Select from '../components/ui/Select'
import Menu from '../components/ui/Menu'
import Modal from '../components/ui/Modal'
import Skeleton from '../components/ui/Skeleton'
import useScrollEdges from '../hooks/useScrollEdges'
import { DIALOG_PANEL, DIALOG_TITLE } from '../constants/dialogStyles'
import { COMPOSER_TEXT } from '../constants/composer'

afterEach(() => cleanup())

const src = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')
const css = src('index.css')

// Bodies of every top-level block whose selector matches `selRe`.
function blocks(selRe) {
  const out = []
  const re = /(^|\n)([^\n{}]+)\{/g
  let m
  while ((m = re.exec(css))) {
    if (!selRe.test(m[2])) continue
    let depth = 1
    let i = re.lastIndex
    while (depth && i < css.length) {
      if (css[i] === '{') depth++
      else if (css[i] === '}') depth--
      i++
    }
    out.push(css.slice(re.lastIndex, i - 1))
  }
  return out
}
const decl = (bodies, name) => {
  let val = null
  const re = new RegExp(`(?:^|[\\s;{])${name.replace(/-/g, '\\-')}\\s*:\\s*([^;]+);`, 'g')
  for (const b of bodies) for (const m of b.matchAll(re)) val = m[1].trim().replace(/\s+/g, ' ')
  return val
}
const light = (n) => decl(blocks(/^:root, \[data-theme="light"\]\s*$/), n) ?? decl(blocks(/^@theme\s*$/), n)
const dark = (n) => decl(blocks(/^\[data-theme="dark"\]\s*$/), n)
const theme = (n) => decl(blocks(/^@theme\s*$/), n)

// The two reduced-motion selector lists (OS query + in-app setting).
const reducedLists = () => {
  const os = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
  const osList = os.slice(0, os.indexOf('animation: none'))
  const app = css.slice(css.indexOf(':root[data-motion="reduced"] :is('))
  const appList = app.slice(0, app.indexOf('animation: none'))
  return [osList, appList]
}

describe('A · global details', () => {
  test('1 · text is antialiased, like claude.ai', () => {
    const body = blocks(/^html, body\s*$/)
    expect(decl(body, '-webkit-font-smoothing')).toBe('antialiased')
    expect(decl(body, '-moz-osx-font-smoothing')).toBe('grayscale')
  })

  test('3 · a zero-specificity :focus-visible fallback draws Kolumn’s ring in the base layer', () => {
    const base = blocks(/^@layer base\s*$/).join('\n')
    expect(base).toMatch(/:where\(:focus-visible:not\(\[class\*="outline-none"\], \[class\*="outline-hidden"\]\)\)\s*\{[^}]*outline: 1px solid var\(--border-focus\);[^}]*outline-offset: 0;[^}]*box-shadow: var\(--focus-halo\);/)
    // The board card's wrapper takes the ring, so it needs the card's 16px radius.
    expect(src('components/board/SortableCard.jsx')).toMatch(/className="rounded-2xl /)
  })

  test('4 · the page does not rubber-band', () => {
    expect(decl(blocks(/^html, body\s*$/), 'overscroll-behavior-y')).toBe('none')
  })

  test('5 · headings balance and body text wraps pretty (style longhand only)', () => {
    const base = blocks(/^@layer base\s*$/).join('\n')
    expect(base).toMatch(/body \{ text-wrap-style: pretty; \}/)
    expect(base).toMatch(/:where\(h1, h2, h3, h4, \.text-hero, \.text-page-title\) \{ text-wrap-style: balance; \}/)
    expect(base).not.toMatch(/text-wrap:/)
  })

  test('6 · changing counts use tabular numbers', () => {
    expect(src('components/board/Column.jsx')).toContain("'text-caption tabular-nums text-[var(--text-muted)]'")
    expect(src('components/board/CardVisual.jsx')).toMatch(/\$\{CARD_CHIP\} tabular-nums/)
    expect(src('components/layout/SidebarChecklist.jsx')).toContain('font-mono tabular-nums')
    expect(src('components/ui/Progress.jsx')).toContain('tabular-nums')
  })

  test('7 · a column list fades the edge that has more past it', () => {
    expect(css).toMatch(/\.scroll-fade:is\(\[data-fade-top\], \[data-fade-bottom\]\):not\(:has\(:focus-visible:not\(input, textarea, \[contenteditable\]\)\)\) \{[^}]*mask-image: linear-gradient\(to bottom, transparent, black var\(--fade-top\), black calc\(100% - var\(--fade-bottom\)\), transparent\);/)
    expect(css).toContain('.scroll-fade[data-fade-top] { --fade-top: 20px; }')
    expect(css).toContain('.scroll-fade[data-fade-bottom] { --fade-bottom: 20px; }')
    const col = src('components/board/Column.jsx')
    expect(col).toContain('className="scroll-fade flex-1 overflow-y-auto')
    expect(col).toMatch(/data-fade-top=\{edges\.top \? '' : undefined\}/)
    expect(col).toMatch(/data-fade-bottom=\{edges\.bottom \? '' : undefined\}/)
  })

  test('7, 8 · useScrollEdges reports content past the top and bottom', () => {
    let edges
    function Harness() {
      const [ref, e] = useScrollEdges()
      edges = e
      return <div ref={ref} data-testid="s" />
    }
    render(<Harness />)
    const el = screen.getByTestId('s')
    Object.defineProperty(el, 'clientHeight', { value: 100, configurable: true })
    Object.defineProperty(el, 'scrollHeight', { value: 300, configurable: true })
    act(() => { el.scrollTop = 0; fireEvent.scroll(el) })
    expect(edges).toEqual({ top: false, bottom: true })
    act(() => { el.scrollTop = 100; fireEvent.scroll(el) })
    expect(edges).toEqual({ top: true, bottom: true })
    act(() => { el.scrollTop = 200; fireEvent.scroll(el) })
    expect(edges).toEqual({ top: true, bottom: false })
  })

  test('8 · the card dialog’s header hairline shows only once the body scrolls', () => {
    const panel = src('components/board/CardDetailPanel.jsx')
    expect(panel).toContain('<div ref={setBodyRef} className="flex-1 min-h-0 overflow-y-auto')
    expect(panel).toContain("sticky top-0 z-10 h-0 -mx-2 -mb-px border-t ${bodyEdges.top ? 'border-[var(--border-default)]' : 'border-transparent'}")
  })

  test('9, 33 · a skeleton waits 500ms, then breathes 1 → 0.6 over 2s', () => {
    const { container } = render(<Skeleton />)
    const cn = container.firstChild.className
    expect(cn).toContain('animate-skeleton')
    expect(cn).not.toContain('animate-pulse')
    expect(theme('--dur-skeleton-wait')).toBe('500ms')
    expect(theme('--dur-skeleton-breathe')).toBe('2s')
    expect(css).toMatch(/@keyframes skeletonWait \{\s*from, to \{ opacity: 0; \}/)
    expect(css).toMatch(/@keyframes skeletonBreathe \{\s*0%, 100% \{ opacity: 1; \}\s*50% \{ opacity: 0\.6; \}/)
    expect(css).toMatch(/\.animate-skeleton \{\s*animation:\s*skeletonWait var\(--skeleton-wait, var\(--dur-skeleton-wait\)\) linear,\s*skeletonBreathe var\(--dur-skeleton-breathe\) ease-in-out var\(--skeleton-wait, var\(--dur-skeleton-wait\)\) infinite;/)
  })

  test('10 · the dashboard greeting fades in over 350ms, ease-in-out (claude.ai, 2026-12-14)', () => {
    expect(theme('--dur-greeting-in')).toBe('350ms')
    expect(css).toMatch(/\.animate-greeting-in \{\s*animation: fadeIn var\(--dur-greeting-in\) ease-in-out both;/)
    expect(src('pages/DashboardPage.jsx')).toContain('className="animate-greeting-in w-full flex justify-center"')
  })

  test('a long name truncates the greeting instead of overflowing a phone', () => {
    const d = src('pages/DashboardPage.jsx')
    expect(d).toContain('className="flex items-center max-w-full min-w-0 text-hero')
    expect(d).toContain('<span className="min-w-0 select-none">{pickGreeting(slot)}, <span className="inline-block max-w-full truncate align-top text-[var(--color-logo)]">{firstName}</span></span>')
  })

  test('any keyboard-focused tab stop in a column lifts the fade; a text field does not', () => {
    expect(css).toContain('.scroll-fade { --fade-top: 0px; --fade-bottom: 0px; }')
    const rule = css.match(/\.scroll-fade:is\(\[data-fade-top\], \[data-fade-bottom\]\):not\(:has\(:focus-visible:not\(([^)]*)\)\)\) \{/)
    expect(rule).not.toBeNull()
    // The focus target the rule lifts for: everything but the listed text fields.
    const lifts = `:not(${rule[1]})`
    document.body.innerHTML = `
      <div id="wrapper" role="button" tabindex="0"></div>
      <button id="open"></button><a id="link" href="#x"></a>
      <input id="in"><textarea id="ta"></textarea><div id="ce" contenteditable="true"></div>`
    const el = (id) => document.getElementById(id)
    // The card's keyboard tab stop is its open button (the dnd-kit drag
    // activator since audit A2/A3); a role=button wrapper would be covered too.
    expect(src('components/board/SortableCard.jsx')).toMatch(/ref: setActivatorNodeRef/)
    for (const id of ['wrapper', 'open', 'link']) expect(el(id).matches(lifts)).toBe(true)
    for (const id of ['in', 'ta', 'ce']) expect(el(id).matches(lifts)).toBe(false)
    document.body.innerHTML = ''
  })

  test('12 · an invalid field wobbles (claude.ai\'s shake) when it turns invalid and on each invalid submit', async () => {
    expect(theme('--dur-shake')).toBe('400ms')
    expect(css).toMatch(/@keyframes shake \{[^@]*translateX\(-3px\) scale\(1\.02\) rotate\(-1deg\)[^@]*translateX\(2px\) scale\(1\.02\) rotate\(0\.5deg\)/)
    function Form() {
      const [error, setError] = useState(false)
      return (
        <form onSubmit={(e) => { e.preventDefault(); setError(true) }}>
          <Input placeholder="Email" error={error} />
          <button type="submit">Go</button>
        </form>
      )
    }
    render(<Form />)
    const input = screen.getByPlaceholderText('Email')
    expect(input.className).not.toContain('animate-shake')
    await act(async () => { fireEvent.click(screen.getByText('Go')) })
    await act(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    expect(input.className).toContain('animate-shake')
    act(() => { fireEvent.animationEnd(input); fireEvent(input, new Event('webkitAnimationEnd', { bubbles: true })) })
    expect(input.className).not.toContain('animate-shake')
    // Submitting again while still invalid shakes again.
    await act(async () => { fireEvent.click(screen.getByText('Go')) })
    await act(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    expect(input.className).toContain('animate-shake')
  })

  test('13 · invalid fields and destructive buttons focus in red', () => {
    expect(light('--focus-halo-danger')).toBe('0 0 6px 1px rgba(164, 37, 40, 0.22)')
    expect(dark('--focus-halo-danger')).toBe('0 0 6px 1px rgba(244, 144, 144, 0.22)')
    const { container, rerender } = render(<Input error />)
    expect(container.querySelector('input').className).toContain('focus:shadow-[var(--focus-halo-danger)]')
    rerender(<Textarea error />)
    expect(container.querySelector('textarea').className).toContain('focus:shadow-[var(--focus-halo-danger)]')
    rerender(<Select error value="a" onChange={() => {}} options={[{ value: 'a', label: 'A' }]} />)
    expect(container.querySelector('button').className).toContain('focus-visible:shadow-[var(--focus-halo-danger)]')
    rerender(<Button variant="destructive">Delete</Button>)
    const d = screen.getByText('Delete').className
    expect(d).toContain('focus-visible:outline-[var(--text-danger)]')
    expect(d).toContain('focus-visible:outline-offset-1')
    expect(d).toContain('focus-visible:shadow-[var(--focus-halo-danger)]')
    expect(d).not.toContain('--fill-accent')
    expect(d).not.toContain('var(--focus-halo)]')
  })

  test('every new animation class is in BOTH reduced-motion lists', () => {
    for (const list of reducedLists()) {
      for (const cls of ['.animate-skeleton', '.animate-greeting-in', '.animate-shake', '.caret-blink', '.animate-pulse']) expect(list).toContain(cls)
    }
  })

  test('the Switch thumb stops sliding under BOTH reduced-motion triggers', () => {
    expect(css).toContain(':root:not([data-motion="full"]) :is(.drawer-motion, .switch-thumb, .slide-motion) { transition: none !important; }')
    expect(css).toContain(':root[data-motion="reduced"] :is(.drawer-motion, .switch-thumb, .slide-motion) { transition: none !important; }')
    expect(src('components/ui/Switch.jsx')).toMatch(/'switch-thumb /)
  })

  test('motion outside ui/ runs on kind-named tokens at today’s values', () => {
    expect(theme('--dur-hover-long')).toBe('150ms')
    expect(theme('--dur-expand')).toBe('300ms')
    expect(theme('--dur-reveal')).toBe('320ms')
    expect(theme('--dur-reveal-fade')).toBe('180ms')
    expect(theme('--dur-reveal-fade-delay')).toBe('80ms')
    expect(theme('--dur-crossfade')).toBe('500ms')
    expect(theme('--ease-standard')).toBe('cubic-bezier(0.4, 0, 0.2, 1)')
    expect(theme('--ease-fade')).toBe('ease-out')
    expect(theme('--ease-decelerate')).toBe('cubic-bezier(0, 0, 0.2, 1)')
  })

  test('one token per kind + value + easing: the progress fill and the FAQ share --dur-expand', () => {
    expect(src('components/layout/SidebarChecklist.jsx')).toContain('transition-[width] duration-(--dur-expand) ease-decelerate')
    expect(src('components/marketing/FaqItem.jsx')).toContain('transition-[grid-template-rows] duration-(--dur-expand) ease-decelerate')
    // Inside the outside-ui/ block no two durations repeat a value (a repeat is a merge).
    const block = css.slice(css.indexOf('/* Motion outside ui/'), css.indexOf('}', css.indexOf('/* Motion outside ui/')))
    const vals = [...block.matchAll(/--dur-[\w-]+: ([^;]+);/g)].map((m) => m[1])
    expect(vals.length).toBe(6) // --dur-hover-mid folded into --dur-hover (owner pick 5); --dur-layout gone (sidebar is instant, 2026-12-14)
    expect(new Set(vals).size).toBe(vals.length)
    // The surface-named tokens are gone.
    expect(css).not.toMatch(/--dur-(row|sidebar|filter-[\w-]+|progress|upsell-fade|card-hover|disclosure):/)
  })
})

describe('B · claude.ai parity rows', () => {
  test('14 · lg buttons: 16px sides, 10px corners, 15 / 22 text', () => {
    render(<Button size="lg">Send</Button>)
    const cn = screen.getByText('Send').className
    for (const k of ['px-4', 'rounded-field', 'text-prose', 'h-control-lg']) expect(cn).toContain(k)
    expect(cn).not.toMatch(/\bpx-5\b|rounded-lg|text-body/)
  })

  test('15 · held down, a button darkens instead of shrinking', () => {
    const cls = (variant) => {
      cleanup()
      render(<Button variant={variant}>B</Button>)
      return screen.getByText('B').className
    }
    expect(cls('primary')).toContain('active:bg-[var(--btn-primary-active)]')
    expect(cls('secondary')).toContain('active:bg-[var(--fill-secondary-active)]')
    expect(cls('ghost')).toContain('active:bg-[var(--fill-secondary)]')
    expect(cls('destructive')).toContain('active:bg-[var(--btn-destructive-active)]')
    expect(cls('primary')).not.toMatch(/scale/)
    expect(light('--btn-primary-active')).toBe('color-mix(in srgb, var(--btn-primary-bg) 82%, black)')
    expect(dark('--btn-primary-active')).toBe('color-mix(in srgb, var(--btn-primary-bg) 82%, black)')
    expect(dark('--btn-destructive-active')).toBe('color-mix(in srgb, var(--color-red) 82%, black)')
    expect(light('--fill-secondary-active')).toBe('rgba(27, 27, 24, 0.12)')
    expect(dark('--fill-secondary-active')).toBe('rgba(240, 237, 232, 0.24)')
  })

  test('16 · hover runs 60ms easeOutQuart on colour only', () => {
    render(<Button>B</Button>)
    const cn = screen.getByText('B').className
    expect(cn).toContain('transition-[color,background-color] duration-[var(--dur-hover)] ease-hover')
    expect(cn).not.toMatch(/duration-200|ease-in-out|box-shadow/)
    expect(theme('--dur-hover')).toBe('60ms')
    expect(theme('--ease-hover')).toBe('cubic-bezier(0.165, 0.84, 0.44, 1)')
  })

  test('17 · disabled controls are 40%', () => {
    render(<Button disabled>B</Button>)
    expect(screen.getByText('B').className).toContain('disabled:opacity-40')
    for (const f of ['Button', 'Input', 'Textarea', 'Select', 'Menu', 'Switch', 'Checkbox', 'ListRow']) {
      expect(src(`components/ui/${f}.jsx`), f).not.toMatch(/opacity-50/)
    }
  })

  test('18 · a menu icon is 20px, whatever size the caller hands it', () => {
    render(
      <Menu open onOpenChange={() => {}} panel={<Menu.Item icon={<svg data-testid="i" width="16" />}>Rename</Menu.Item>}>
        <button type="button">T</button>
      </Menu>,
    )
    const slot = screen.getByTestId('i').parentElement
    expect(slot).toHaveAttribute('data-menu-icon')
    expect(slot.style.width).toBe('20px')
    expect(slot.style.height).toBe('20px')
    expect(slot.className).toContain('[&>svg]:size-5')
  })

  test('19 · light menus: 8% ring and claude.ai’s deeper shadow; dark unchanged', () => {
    expect(light('--overlay-ring')).toBe('inset 0 0 0 1px rgba(27, 27, 24, 0.08)')
    expect(light('--shadow-overlay')).toBe('0 8px 24px rgba(27, 27, 24, 0.12), 0 2px 6px rgba(27, 27, 24, 0.08)')
    expect(dark('--overlay-ring')).toBe('inset 0 0 0 1px rgba(255, 255, 255, 0.05)')
    expect(dark('--shadow-overlay')).toBe('0 8px 24px rgba(0, 0, 0, 0.32), 0 2px 6px rgba(0, 0, 0, 0.20)')
  })

  test('20 · menu separators are 10% ink', () => {
    expect(light('--border-divider')).toBe('rgba(27, 27, 24, 0.10)')
    expect(dark('--border-divider')).toBe('rgba(240, 237, 232, 0.10)')
    expect(src('components/ui/Menu.jsx')).toContain("'h-px bg-[var(--border-divider)] my-1 mx-2.5'")
  })

  test('21 · the chosen-item tick is accent blue, not lime', () => {
    render(
      <Menu open onOpenChange={() => {}} panel={<Menu.Item selected>Manual</Menu.Item>}>
        <button type="button">T</button>
      </Menu>,
    )
    const tick = screen.getByText('Manual').closest('button').querySelector('svg')
    expect(tick.getAttribute('class')).toContain('text-[var(--fill-accent)]')
    expect(tick.getAttribute('class')).not.toContain('lime')
  })

  test('22, 23 · dialogs: light two-layer shadow, title weight 600 (owner, real-font comparison)', () => {
    expect(DIALOG_PANEL).toContain('shadow-[var(--overlay-ring),var(--shadow-dialog)]')
    expect(light('--shadow-dialog')).toBe('0 4px 8px rgba(27, 27, 24, 0.08), 0 12px 28px -2px rgba(27, 27, 24, 0.08)')
    expect(dark('--shadow-dialog')).toBe('0 25px 50px -12px rgba(0, 0, 0, 0.35), 0 2px 8px rgba(0, 0, 0, 0.24)')
    expect(DIALOG_TITLE).toContain('font-semibold')
    expect(src('components/ShortcutsSheet.jsx')).toContain('className={DIALOG_TITLE}') // audit DS37
    // The board dialogs wear DIALOG_TITLE itself, on the heading role's own
    // 28px line — no leading-6 (audit DB13, owner 2026-12-12).
    for (const f of ['ArchivedCardsPanel', 'BoardActivityModal', 'BoardDetailsModal', 'BoardShareModal', 'CreateBoardModal', 'LabelManagerModal']) {
      const s = src(`components/board/${f}.jsx`)
      expect(s, f).toMatch(/<h2 className=\{`?\$?\{?DIALOG_TITLE/)
      expect(s, f).not.toMatch(/text-heading font-semibold[^"]*leading-6/)
    }
  })

  test('DB15 · Create board column names are filled Inputs (28px, 14px), not a 36px raw input', () => {
    const s = src('components/board/CreateBoardModal.jsx')
    expect(s).not.toMatch(/<input\b/)
    expect(s).toMatch(/<Input\s+variant="filled"/)
    expect(s).not.toContain('h-9')
  })

  test('DB20 · the archived panel permanent-delete trash is 20px, a button icon', () => {
    const s = src('components/board/ArchivedCardsPanel.jsx')
    expect(s).toContain('<Trash />')
    expect(s).not.toContain('<Trash className="size-4" />')
  })

  test('24 · the modal backdrop is --overlay-backdrop, 40% black', () => {
    expect(light('--overlay-backdrop')).toBe('rgba(0, 0, 0, 0.40)')
    expect(dark('--overlay-backdrop')).toBe('rgba(0, 0, 0, 0.40)')
    render(<Modal open onClose={() => {}}><div>Body</div></Modal>)
    const backdrop = document.querySelector('[data-modal-backdrop]')
    expect(backdrop.className).toContain('bg-[var(--overlay-backdrop)]')
    expect(backdrop.className).not.toContain('bg-black/50')
  })

  test('25 · the settings sheet: 8% ring + small shadow in light', () => {
    expect(src('components/settings/SettingsModal.jsx')).toContain('shadow-[var(--overlay-ring),var(--shadow-settings)]')
    expect(light('--shadow-settings')).toBe('0 1px 3px rgba(0, 0, 0, 0.10), 0 1px 2px -1px rgba(0, 0, 0, 0.10)')
    expect(dark('--shadow-settings')).toBe(dark('--shadow-raised'))
  })

  test('26 · settings nav rows: 20px icons, 4px top / bottom', () => {
    const m = src('components/settings/SettingsModal.jsx')
    expect(m).toContain('items-center gap-3 rounded-lg py-1 pl-2 pr-1.5')
    expect(m).toMatch(/<ActiveIcon weight=/)
    expect(m).not.toMatch(/<ActiveIcon size=/)
  })

  test('27 · settings section headings are 15 / 20 at 600 (owner, real-font comparison)', () => {
    for (const f of ['SettingsSection', 'SettingsModal', 'BillingSection']) {
      const s = src(`components/settings/${f}.jsx`)
      expect(s, f).toContain('text-prose leading-5 font-semibold')
      expect(s, f).not.toMatch(/font-\[(520|550)\]/)
    }
  })

  test('28 · sidebar section headers: 520, 60% ink, 20px line, 12px above', () => {
    const s = src('components/layout/Sidebar.jsx')
    expect(s).toContain('text-caption leading-5 font-[520] text-[var(--text-section-label)]')
    expect(s).toMatch(/h-7 items-center justify-between gap-2 pl-2\.5 pr-1 mt-3/)
    expect(light('--text-section-label')).toBe('rgba(27, 27, 24, 0.60)')
    expect(dark('--text-section-label')).toBe('rgba(240, 237, 232, 0.60)')
  })

  test('29 · sidebar rows pad 0 4 0 8', () => {
    expect(src('components/layout/SidebarNav.jsx')).toContain("'gap-2 pl-2 pr-1'")
    // The row box is the shared SIDEBAR_ROW (buttonStyles.js); the board and
    // pinned-project rows add the 8 / 4 padding to it.
    expect(src('constants/buttonStyles.js')).toContain("'touch-row flex w-full items-center h-8 rounded-lg")
    for (const f of ['components/layout/SidebarBoardItem.jsx', 'components/layout/SidebarProjectItem.jsx']) {
      expect(src(f), f).toContain('${SIDEBAR_LIST_ROW} justify-between pl-2 pr-1')
    }
  })

  test('30 · the composer shadow halves to 3.5%', () => {
    expect(light('--chat-input-shadow')).toBe('0 4px 20px rgba(0, 0, 0, 0.035), 0 0 0 1px var(--border-default)')
    expect(dark('--chat-input-shadow')).toBe('0 4px 20px rgba(0, 0, 0, 0.035), 0 0 0 1px var(--border-default)')
  })

  test('31 · the composer placeholder is 54% ink (--text-faint)', () => {
    expect(COMPOSER_TEXT).toContain('placeholder:text-[var(--text-faint)]')
  })
})
