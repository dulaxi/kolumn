import { Component } from 'react'
import { logError } from '../utils/logger'
import { ArrowsClockwise, WarningCircle } from '@phosphor-icons/react'
import { captureException } from '../lib/observability'
import InlineNotice from './ui/InlineNotice'
import Button from './ui/Button'

/**
 * Compact error boundary for sub-components (sidebar, header, columns).
 * Shows a single-line fallback instead of the full-page error screen.
 *
 * Props:
 *  - name: human-readable component name shown in fallback
 *  - children: the component tree to protect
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
    if (this.state.hasError) {
      return (
        <InlineNotice
          variant="error"
          className="items-center py-2"
          icon={<WarningCircle size={16} className="shrink-0" />}
          action={
            <Button size="sm" variant="secondary" onClick={this.handleRetry}>
              <ArrowsClockwise size={16} />
              Retry
            </Button>
          }
        >
          Couldn&apos;t load {this.props.name}
        </InlineNotice>
      )
    }

    return this.props.children
  }
}
