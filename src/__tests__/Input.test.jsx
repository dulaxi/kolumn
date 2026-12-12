import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import Input from '../components/ui/Input'

afterEach(() => cleanup())

describe('Input', () => {
  test('renders an input with default styling', () => {
    const { container } = render(<Input placeholder="Type" />)
    const el = container.querySelector('input')
    expect(el).toBeTruthy()
    expect(el.getAttribute('type')).toBe('text')
    // claude.ai's field (2026-12-09): 28px, filled, no border at rest.
    expect(el.className).toMatch(/h-control(?!-)/)
    expect(el.className).toContain('bg-[var(--fill-field)]')
    expect(el.className).toContain('border-transparent')
  })

  test('variant="bordered" keeps the 36px white bordered field (pre-sign-in pages)', () => {
    const { container } = render(<Input variant="bordered" placeholder="Email" />)
    const cn = container.querySelector('input').className
    expect(cn).toMatch(/\bh-9\b/)
    expect(cn).toContain('border-[var(--border-default)]')
  })

  test('forwards typed value via onChange', async () => {
    const onChange = vi.fn()
    render(<Input placeholder="Email" onChange={onChange} />)
    await userEvent.type(screen.getByPlaceholderText('Email'), 'a')
    expect(onChange).toHaveBeenCalled()
  })

  test('error prop applies the danger border, which focus keeps', () => {
    const { container } = render(<Input error placeholder="x" />)
    const cn = container.querySelector('input').className
    expect(cn).toMatch(/focus:border-\[var\(--text-danger\)\]/)
    // The blue focus border must not ride along: two focus borders resolve
    // by stylesheet order, and blue won (the error vanished on focus).
    expect(cn).not.toContain('focus:border-[var(--fill-accent)]')
  })

  test('a valid field gets the blue focus border', () => {
    const { container } = render(<Input placeholder="x" />)
    expect(container.querySelector('input').className).toContain('focus:border-[var(--fill-accent)]')
  })

  test('leadingIcon wraps input in a relative div with the icon at left', () => {
    const { container } = render(
      <Input leadingIcon={<span data-testid="leading">@</span>} placeholder="Search" />,
    )
    const wrapper = container.querySelector('div.relative')
    expect(wrapper).toBeTruthy()
    expect(wrapper.querySelector('[data-testid="leading"]')).toBeTruthy()
    // The input gets pl-9 to clear the leading icon
    expect(container.querySelector('input').className).toMatch(/pl-9/)
  })

  test('wrapperClassName applies to the wrapper, not the input', () => {
    const { container } = render(
      <Input
        leadingIcon={<span>@</span>}
        wrapperClassName="flex-1 my-marker"
        placeholder="x"
      />,
    )
    const wrapper = container.querySelector('div.relative')
    expect(wrapper.className).toMatch(/my-marker/)
    expect(wrapper.className).toMatch(/flex-1/)
    // Input shouldn't get those layout classes
    expect(container.querySelector('input').className).not.toMatch(/my-marker/)
  })

  test('forwards ref to the underlying input', () => {
    let captured = null
    function Capture() {
      const ref = useRef(null)
      captured = ref
      return <Input ref={ref} placeholder="x" />
    }
    render(<Capture />)
    expect(captured.current?.tagName).toBe('INPUT')
  })

  test('disabled input does not accept input', async () => {
    render(<Input disabled placeholder="x" />)
    const el = screen.getByPlaceholderText('x')
    expect(el.disabled).toBe(true)
    await userEvent.type(el, 'abc')
    expect(el.value).toBe('')
  })

  // Final review T8a #2: a caller's onAnimationEnd used to replace the
  // shake reset, so animate-shake stuck on the field and never replayed.
  test("a caller's onAnimationEnd runs and the shake still resets", async () => {
    const onAnimationEnd = vi.fn()
    const { rerender } = render(<Input placeholder="x" onAnimationEnd={onAnimationEnd} />)
    const el = screen.getByPlaceholderText('x')
    rerender(<Input placeholder="x" error onAnimationEnd={onAnimationEnd} />)
    await act(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    expect(el.className).toContain('animate-shake')
    // React listens for webkitAnimationEnd under jsdom (no AnimationEvent).
    act(() => { fireEvent(el, new Event('webkitAnimationEnd', { bubbles: true })) })
    expect(onAnimationEnd).toHaveBeenCalledTimes(1)
    expect(el.className).not.toContain('animate-shake')
  })
})
