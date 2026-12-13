import { describe, test, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import InlineNotice from '../components/ui/InlineNotice'

afterEach(() => cleanup())

describe('InlineNotice', () => {
  test('renders children text', () => {
    render(<InlineNotice>Hello there</InlineNotice>)
    expect(screen.getByText('Hello there')).toBeTruthy()
  })

  test('error variant uses role="alert"', () => {
    render(<InlineNotice variant="error">Something broke</InlineNotice>)
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  test('info variant uses role="status"', () => {
    render(<InlineNotice variant="info">Heads up</InlineNotice>)
    expect(screen.getByRole('status')).toBeTruthy()
  })

  test('success variant uses role="status"', () => {
    render(<InlineNotice variant="success">All good</InlineNotice>)
    expect(screen.getByRole('status')).toBeTruthy()
  })

  test('each variant tints only its icon', () => {
    const tones = ['info', 'error', 'warn'].map((v) => {
      const { container, unmount } = render(<InlineNotice variant={v}>X</InlineNotice>)
      const tone = container.querySelector('svg').parentElement.className
      unmount()
      return tone
    })
    expect(tones[1]).toContain('text-[var(--text-danger)]')
    expect(tones[2]).toContain('text-[var(--text-warning)]')
    expect(new Set(tones).size).toBe(3)
  })

  test('does not render a dismiss button when onDismiss is omitted', () => {
    render(<InlineNotice>No dismiss</InlineNotice>)
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
  })

  test('renders a dismiss button and fires onDismiss when clicked', async () => {
    const onDismiss = vi.fn()
    render(<InlineNotice onDismiss={onDismiss}>Dismissable</InlineNotice>)
    const btn = screen.getByRole('button', { name: 'Dismiss' })
    await userEvent.click(btn)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})

describe('InlineNotice grammar upgrade', () => {
  it('every variant is the same neutral box: hairline border, no fill, sans 14px', () => {
    for (const v of ['info', 'error', 'warn', 'danger', 'success']) {
      const { container, unmount } = render(<InlineNotice variant={v}>X</InlineNotice>)
      const cn = container.querySelector('[role]').className
      expect(cn).toContain('border-[var(--border-default)]')
      expect(cn).toContain('text-body')
      expect(cn).toContain('text-[var(--text-secondary)]')
      expect(cn).not.toMatch(/\bbg-|font-mono/)
      unmount()
    }
  })

  it('danger keeps role=alert; warn is role=status', () => {
    render(<InlineNotice variant="danger">Careful</InlineNotice>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    cleanup()
    render(<InlineNotice variant="warn">Heads up</InlineNotice>)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('icon={false} suppresses the default icon', () => {
    const { container } = render(<InlineNotice variant="error" icon={false}>Nope</InlineNotice>)
    expect(container.querySelector('svg')).not.toBeInTheDocument()
  })

  it('renders an action node after the message', () => {
    render(<InlineNotice variant="error" action={<button>Retry</button>}>Nope</InlineNotice>)
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('align="center" groups icon, message and action in the middle of a full-width box', () => {
    render(<InlineNotice variant="error" align="center" action={<button>Retry</button>}>Nope</InlineNotice>)
    const box = screen.getByRole('alert')
    expect(box).toHaveClass('justify-center', 'items-center')
    expect(box).not.toHaveClass('w-fit')
    // The message no longer stretches, so the group can centre.
    expect(screen.getByText('Nope')).not.toHaveClass('flex-1')
  })

  it('defaults to start alignment with a stretching message', () => {
    render(<InlineNotice variant="error">Nope</InlineNotice>)
    expect(screen.getByRole('alert')).not.toHaveClass('justify-center')
    expect(screen.getByText('Nope')).toHaveClass('flex-1')
  })
})
