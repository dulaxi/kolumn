import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import Button from '../components/ui/Button'

afterEach(() => cleanup())

describe('Button', () => {
  test('renders with default primary variant', () => {
    render(<Button>Save</Button>)
    const btn = screen.getByRole('button', { name: 'Save' })
    expect(btn).toBeTruthy()
    expect(btn.getAttribute('type')).toBe('button')
  })

  test('fires onClick when clicked', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click me</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  test('disabled prop blocks clicks and sets aria state', async () => {
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>Save</Button>)
    const btn = screen.getByRole('button')
    expect(btn.disabled).toBe(true)
    await userEvent.click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })

  test('loading prop shows the letter wave and blocks clicks', async () => {
    const onClick = vi.fn()
    const { container } = render(<Button loading onClick={onClick}>Saving</Button>)
    const btn = screen.getByRole('button')
    expect(btn.getAttribute('aria-busy')).toBe('true')
    expect(btn.disabled).toBe(true)
    const wave = container.querySelector('.btn-wave')
    expect(wave).toBeTruthy()
    expect(wave.getAttribute('aria-hidden')).toBe('true')
    // one span per non-space character of the label
    expect(wave.querySelectorAll('span').length).toBe('Saving'.length)
    await userEvent.click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })

  test('loadingText overrides children while loading', () => {
    render(<Button loading loadingText="Saving changes">Save</Button>)
    expect(screen.getByText('Saving changes')).toBeTruthy()
  })

  test('each variant produces distinct className', () => {
    const variants = ['primary', 'secondary', 'ghost', 'destructive']
    const classes = variants.map((v) => {
      const { container, unmount } = render(<Button variant={v}>X</Button>)
      const cn = container.querySelector('button').className
      unmount()
      return cn
    })
    // All five should be unique
    expect(new Set(classes).size).toBe(variants.length)
  })

  test('size="icon-md" renders square button with no horizontal padding', () => {
    const { container } = render(<Button size="icon-md" aria-label="more"><span>·</span></Button>)
    const cn = container.querySelector('button').className
    expect(cn).toMatch(/h-9 w-9/)
    expect(cn).toMatch(/p-0/)
  })

  test('asChild renders the child element with merged className and forwards onClick', async () => {
    const onClick = vi.fn()
    const { container } = render(
      <Button asChild onClick={onClick}>
        <a href="/x">Link</a>
      </Button>,
    )
    const link = container.querySelector('a')
    expect(link).toBeTruthy()
    expect(link.getAttribute('href')).toBe('/x')
    // The child gets the Button's className merged in
    expect(link.className).toMatch(/inline-flex/)
    await userEvent.click(link)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  test('forwards ref to the underlying button', () => {
    let captured = null
    function Capture() {
      const ref = useRef(null)
      captured = ref
      return <Button ref={ref}>X</Button>
    }
    render(<Capture />)
    expect(captured.current?.tagName).toBe('BUTTON')
  })

  test('cursor-pointer is applied at rest, cursor-not-allowed when disabled', () => {
    const { container, rerender } = render(<Button>X</Button>)
    expect(container.querySelector('button').className).toMatch(/cursor-pointer/)
    rerender(<Button disabled>X</Button>)
    expect(container.querySelector('button').className).toMatch(/cursor-not-allowed/)
  })

  test('destructive variant uses red, not copper', () => {
    render(<Button variant="destructive">Delete</Button>)
    const btn = screen.getByRole('button', { name: 'Delete' })
    expect(btn.className).toContain('bg-[var(--color-red)]')
    expect(btn.className).not.toContain('copper')
  })

  test('renders xl size for full-width flow CTAs', () => {
    render(<Button size="xl">Continue</Button>)
    expect(screen.getByRole('button')).toHaveClass('h-control-lg', 'text-reading')
  })

  // DESIGN.md → Buttons (2026-12-07, claude.com structure).
  test('every size uses the 8px radius, except lg (claude.ai\'s 10px, pick 14)', () => {
    for (const size of ['sm', 'md', 'xl', 'cta', 'marketing', 'icon-sm', 'icon-md', 'icon-lg']) {
      const { unmount } = render(<Button size={size}>x</Button>)
      expect(screen.getByRole('button')).toHaveClass('rounded-lg')
      unmount()
    }
    render(<Button size="lg">x</Button>)
    expect(screen.getByRole('button')).toHaveClass('rounded-field')
  })

  test('keyboard focus is claude.ai\'s flush ring: 1px accent outline on the edge + halo', () => {
    render(<Button>Save</Button>)
    const cn = screen.getByRole('button').className
    expect(cn).toContain('focus-visible:outline-1')
    expect(cn).toContain('focus-visible:outline-offset-0')
    expect(cn).toContain('focus-visible:outline-[var(--fill-accent)]')
    expect(cn).toContain('focus-visible:shadow-[var(--focus-halo)]')
    expect(cn).not.toMatch(/lime|outline-offset-4/)
  })

  test('solid buttons hover by stepping the fill, never by growing a ring (2026-12-09)', () => {
    render(<Button>Save</Button>)
    let cn = screen.getByRole('button').className
    expect(cn).toContain('hover:bg-[var(--btn-primary-hover)]')
    expect(cn).not.toMatch(/hover:shadow-/)
    cleanup()
    render(<Button variant="destructive">Delete</Button>)
    cn = screen.getByRole('button').className
    expect(cn).toContain('hover:bg-[var(--color-red-dark)]')
    expect(cn).not.toMatch(/hover:shadow-/)
  })

  test('the default size is claude.ai\'s 28px row button — there is no 36px button', () => {
    render(<Button>Save</Button>)
    const cn = screen.getByRole('button').className
    expect(cn).toMatch(/h-control(?!-)/)
    expect(cn).not.toMatch(/\bh-9\b/)
  })

  // claude.ai's composer controls row (2026-12-12): 24px, 6px corners, 13px,
  // with an invisible ring that keeps a 28px tap target.
  test('xs and icon-xs are 24px, 6px corners, with a 28px hit ring', () => {
    for (const size of ['xs', 'icon-xs']) {
      const { unmount } = render(<Button size={size}>x</Button>)
      const el = screen.getByRole('button')
      expect(el).toHaveClass('rounded-md', 'relative', 'after:absolute', 'after:-inset-0.5')
      expect(el.className).toMatch(size === 'xs' ? /\bh-control-xs\b/ : /\bsize-control-xs\b/)
      unmount()
    }
    render(<Button size="xs">x</Button>)
    expect(screen.getByRole('button')).toHaveClass('text-footnote')
  })

  test('every size carries exactly one font weight (sm is 450)', () => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl', 'cta', 'marketing', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']) {
      const { unmount } = render(<Button size={size}>x</Button>)
      const weights = screen.getByRole('button').className.split(/\s+/).filter((c) => /^font-(medium|semibold|bold|normal|\[\d+\])$/.test(c))
      expect(weights, size).toHaveLength(1)
      unmount()
    }
    render(<Button size="sm">x</Button>)
    expect(screen.getByRole('button').className).toContain('font-[450]')
  })
})

describe('Button secondary hover', () => {
  test('hover only steps the fill — no ring that reads as focus', () => {
    render(<Button variant="secondary">Cancel</Button>)
    const cn = screen.getByRole('button').className
    expect(cn).toContain('hover:bg-[var(--fill-secondary-hover)]')
    expect(cn).not.toMatch(/hover:shadow-/)
  })

  test('secondary is fill only — no sand edge (2026-12-09)', () => {
    render(<Button variant="secondary">Cancel</Button>)
    expect(screen.getByRole('button').className).not.toMatch(/color-sand|shadow-\[0_0_0_1px/)
  })
})

describe('Button sizes on marketing pages', () => {
  test('marketing pages never take the 28px app default by name (2026-12-09)', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const dir = path.resolve(__dirname, '../pages/marketing')
    const hits = fs.readdirSync(dir).filter((f) => f.endsWith('.jsx'))
      .filter((f) => /<Button\b[^>]*size="md"/s.test(fs.readFileSync(path.join(dir, f), 'utf8')))
    expect(hits).toEqual([])
  })
})
