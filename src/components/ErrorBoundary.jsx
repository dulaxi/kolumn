import { Component } from 'react'
import { logError } from '../utils/logger'
import { captureException } from '../lib/observability'
import Button from './ui/Button'
import PixelKlay from './klay/PixelKlay'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    logError('ErrorBoundary caught:', error, errorInfo)
    captureException(error, { extra: { componentStack: errorInfo?.componentStack } })
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        // Same family as the 404 (owner's pick, option C, 2026-12-09):
        // Klay instead of an alert icon, claude.ai's 404 type — a 22/28
        // display title, 14/20 secondary body at 448px — and 40px buttons.
        // "Back to Dashboard" is a plain link: a full load also clears
        // whatever state broke, and it works outside the router.
        <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center px-6">
          <PixelKlay animation="sweep" px={3} label="Klay sweeping up" />
          <h2 className="font-heading text-heading leading-7 font-[425] text-[var(--text-primary)] mt-5 mb-2">Something went wrong</h2>
          <p className="text-body leading-5 text-[var(--text-secondary)] mb-6 max-w-[448px] text-balance">
            An unexpected error occurred. Your data is safe — try refreshing this section.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button size="lg" onClick={this.handleReset}>Try again</Button>
            <Button size="lg" variant="ghost" asChild>
              <a href="/dashboard">Back to Dashboard</a>
            </Button>
          </div>
          {this.state.error && import.meta.env.DEV && (
            <pre className="mt-4 text-micro text-[var(--text-muted)] bg-[var(--surface-raised)] rounded-lg p-3 max-w-md overflow-auto text-left">
              {this.state.error.message}
            </pre>
          )}
        </div>
      )
    }

    return this.props.children
  }
}
