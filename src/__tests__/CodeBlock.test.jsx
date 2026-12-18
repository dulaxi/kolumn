import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import CodeBlock, { INLINE_CODE } from '../components/ui/CodeBlock'
import { COPY_FEEDBACK_MS } from '../constants/motion'
import { renderDark, hardcodedColours } from './uiDarkTheme'

const toastError = vi.fn()
vi.mock('../utils/toast', () => ({ showToast: { error: (...a) => toastError(...a) } }))

const cls = (el) => el.className.split(/\s+/)
const copyBtn = () => screen.getByRole('button', { name: /copy/i })

beforeEach(() => {
  toastError.mockReset()
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('CodeBlock', () => {
  it('is a 12px-radius card with a hairline edge (claude.ai code card)', () => {
    const { container } = render(<CodeBlock code="x" />)
    const c = cls(container.firstChild)
    for (const k of ['rounded-xl', 'border', 'border-[var(--border-subtle)]', 'bg-[var(--surface-card)]']) expect(c).toContain(k)
  })

  it('header shows the language in 12px secondary', () => {
    render(<CodeBlock code="let a" language="javascript" />)
    const lang = screen.getByText('javascript')
    for (const k of ['text-caption', 'text-[var(--text-secondary)]']) expect(cls(lang)).toContain(k)
  })

  it('body is a 13px mono <pre> holding the code verbatim', () => {
    const code = 'function a() {\n  return 1\n}'
    const { container } = render(<CodeBlock code={code} />)
    const pre = container.querySelector('pre')
    for (const k of ['font-mono', 'text-footnote', 'whitespace-pre-wrap', 'break-words']) expect(cls(pre)).toContain(k)
    expect(cls(pre)).not.toContain('overflow-x-auto')
    expect(pre.textContent).toBe(code)
  })

  it('copy is a ghost 28px icon Button', () => {
    render(<CodeBlock code="x" />)
    const c = cls(copyBtn())
    for (const k of ['h-control', 'w-control', 'bg-transparent']) expect(c).toContain(k)
  })

  it('copies the code, then shows Copied for COPY_FEEDBACK_MS', async () => {
    vi.useFakeTimers()
    render(<CodeBlock code="npm test" />)
    await act(async () => { fireEvent.click(copyBtn()) })
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('npm test')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(COPY_FEEDBACK_MS) })
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument()
  })

  it('a failed copy raises an error toast and keeps the Copy icon', async () => {
    navigator.clipboard.writeText.mockRejectedValueOnce(new Error('denied'))
    render(<CodeBlock code="x" />)
    await act(async () => { fireEvent.click(copyBtn()) })
    expect(toastError).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument()
  })

  it('no clipboard API at all is a failure, not a crash', async () => {
    Object.assign(navigator, { clipboard: undefined })
    render(<CodeBlock code="x" />)
    await act(async () => { fireEvent.click(copyBtn()) })
    expect(toastError).toHaveBeenCalledTimes(1)
  })

  it('exports the inline-code style: 13px mono on --fill-field, 6px radius', () => {
    for (const k of ['font-mono', 'text-footnote', 'rounded-md', 'bg-[var(--fill-field)]']) {
      expect(INLINE_CODE.split(/\s+/)).toContain(k)
    }
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<CodeBlock code="x" language="js" />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
