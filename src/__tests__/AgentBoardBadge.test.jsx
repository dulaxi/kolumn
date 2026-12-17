// The board header's agent badge as a button (Task 9): every session state,
// the failed count, and opening the session panel. The older text cases live
// in CardAgent.test.jsx.
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { useBoardStore } from '../store/boardStore'
import { useAgentStore } from '../store/agentStore'
import AgentBoardBadge from '../components/board/AgentBoardBadge'

const NOW = new Date(2026, 11, 16, 12, 0)
const session = (over) => ({
  id: 's1', tool: 'claude-code', status: 'working', updated_at: NOW.toISOString(),
  needs_you_count: 0, failed_count: 0, ...over,
})
const seed = (over) => {
  useBoardStore.setState({ boards: { b1: { id: 'b1', agent_session_id: 's1' } } })
  useAgentStore.setState({ sessions: { s1: session(over) } })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('agent board badge', () => {
  test('a paused session reads "Claude Code · Paused"', () => {
    seed({ status: 'paused', resumes_at: new Date(2026, 11, 16, 15, 40).toISOString() })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByRole('button')).toHaveTextContent(/^Claude Code · Paused$/)
  })

  test('an errored session reads "Error", the word in danger', () => {
    seed({ status: 'error', status_reason: 'Build server down' })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByRole('button')).toHaveTextContent(/^Claude Code · Error$/)
    expect(screen.getByText('Error').className).toContain('text-[var(--text-danger)]')
  })

  test('failed cards add "· 1 failed", the words in danger', () => {
    seed({ failed_count: 1 })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByRole('button')).toHaveTextContent(/^Claude Code · Working · 1 failed$/)
    expect(screen.getByText('1 failed').className).toContain('text-[var(--text-danger)]')
  })

  test('needs-you and failed counts together', () => {
    seed({ needs_you_count: 2, failed_count: 3 })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByRole('button')).toHaveTextContent(/^Claude Code · Working · 2 need you · 3 failed$/)
  })

  test('a stopped session drops the failed count', () => {
    seed({ status: 'stopped', failed_count: 2 })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByRole('button')).toHaveTextContent(/^Claude Code · Stopped$/)
  })

  test('is a dialog button: clicking calls onOpen, aria-expanded follows `expanded`', () => {
    seed()
    const onOpen = vi.fn()
    const { rerender } = render(<AgentBoardBadge boardId="b1" onOpen={onOpen} />)
    const btn = screen.getByRole('button', { name: /Claude Code · Working/ })
    expect(btn).toHaveAttribute('aria-haspopup', 'dialog')
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(btn)
    expect(onOpen).toHaveBeenCalledTimes(1)
    rerender(<AgentBoardBadge boardId="b1" onOpen={onOpen} expanded />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
  })
})
