import { Component } from 'react'
import { logError } from '../utils/logger'
import { captureException } from '../lib/observability'
import Button from './ui/Button'

/**
 * Error boundary for a part of the page (sidebar lists, header, columns).
 * A crash there should not take the rest of the page with it, and should not
 * look like an alarm either: a muted line and a Try again button, in the
 * surface's own style (owner's call 2026-12-09 — the old copper notice
 * box looked foreign to the app).
 *
 * Props:
 *  - name: what failed, shown in the default fallback ("header" → "Header didn't load.")
 *  - fallback: optional (retry) => node, for a surface-shaped fallback
 *  - children: the tree to protect
 */
export default class InlineErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    logError(`InlineErrorBoundary [${this.props.name}]:`, error, errorInfo)
    captureException(error, { extra: { component: this.props.name, componentStack: errorInfo?.componentStack } })
  }

  handleRetry = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (!this.state.hasError) return this.props.children
    if (this.props.fallback) return this.props.fallback(this.handleRetry)

    const name = this.props.name || 'This part'
    return (
      <div role="alert" className="flex items-center gap-3 px-4 py-2 text-body text-[var(--text-muted)]">
        <span>{name.charAt(0).toUpperCase() + name.slice(1)} didn&apos;t load.</span>
        <Button variant="secondary" size="sm" onClick={this.handleRetry}>
          Try again
        </Button>
      </div>
    )
  }
}
