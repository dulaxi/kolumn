import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Suppress console.error from React for intentional error throws
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

import InlineErrorBoundary from '../components/InlineErrorBoundary'

// Component that always throws
function Thrower() {
  throw new Error('Test crash')
}

// Component that renders fine
function Happy() {
  return <div>All good</div>
}

describe('InlineErrorBoundary', () => {
  test('renders children when no error', () => {
    render(
      <InlineErrorBoundary name="test">
        <Happy />
      </InlineErrorBoundary>
    )
    expect(screen.getByText('All good')).toBeInTheDocument()
  })

  test('catches render error and shows compact fallback', () => {
    render(
      <InlineErrorBoundary name="sidebar">
        <Thrower />
      </InlineErrorBoundary>
    )
    expect(screen.queryByText('All good')).not.toBeInTheDocument()
    expect(screen.getByText(/didn't load/i)).toBeInTheDocument()
  })

  test('shows the component name in the fallback', () => {
    render(
      <InlineErrorBoundary name="header">
        <Thrower />
      </InlineErrorBoundary>
    )
    expect(screen.getByText(/header/i)).toBeInTheDocument()
  })

  test('retry button resets the error state', async () => {
    let shouldThrow = true
    function Conditional() {
      if (shouldThrow) throw new Error('fail')
      return <div>Recovered</div>
    }

    render(
      <InlineErrorBoundary name="test">
        <Conditional />
      </InlineErrorBoundary>
    )

    expect(screen.getByText(/didn't load/i)).toBeInTheDocument()

    // Fix the error and retry
    shouldThrow = false
    const retryBtn = screen.getByRole('button', { name: /try again/i })
    await userEvent.click(retryBtn)

    expect(screen.getByText('Recovered')).toBeInTheDocument()
  })

  // Audit DS32 (owner, 2026-12-13): the outlined InlineNotice, full width,
  // its message vertically centred on the Retry button.
  test('default fallback is a full-width notice, vertically centred, not a coloured one', () => {
    const Boom = () => { throw new Error('boom') }
    render(
      <InlineErrorBoundary name="comments">
        <Boom />
      </InlineErrorBoundary>
    )
    const alert = screen.getByRole('alert')
    expect(alert.className).not.toMatch(/copper|wash/)
    expect(alert).toHaveClass('items-center')
    expect(alert).not.toHaveClass('justify-center')
    expect(alert).toHaveTextContent("Comments didn't load.")
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })

  test('a custom fallback gets the retry function', async () => {
    let shouldThrow = true
    function Conditional() {
      if (shouldThrow) throw new Error('fail')
      return <div>Recovered</div>
    }
    render(
      <InlineErrorBoundary name="boards" fallback={(retry) => <button onClick={retry}>Again</button>}>
        <Conditional />
      </InlineErrorBoundary>
    )
    shouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'Again' }))
    expect(screen.getByText('Recovered')).toBeInTheDocument()
  })
})

import ErrorBoundary from '../components/ErrorBoundary'

// Option C (2026-12-09): the page-level fallback is the 404's family.
describe('ErrorBoundary', () => {
  test('shows Klay, the 404 type, Try again and a way home', async () => {
    let shouldThrow = true
    function Conditional() {
      if (shouldThrow) throw new Error('fail')
      return <div>Recovered</div>
    }
    render(<ErrorBoundary><Conditional /></ErrorBoundary>)
    expect(screen.getByRole('img', { name: /klay sweeping up/i })).toBeInTheDocument()
    const title = screen.getByRole('heading', { name: 'Something went wrong' })
    expect(title.className).toContain('text-heading')
    expect(title.className).toContain('font-heading')
    const home = screen.getByRole('link', { name: 'Back to Dashboard' })
    expect(home).toHaveAttribute('href', '/dashboard')
    expect(home.className).toContain('h-control-lg')
    shouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('Recovered')).toBeInTheDocument()
  })
})
