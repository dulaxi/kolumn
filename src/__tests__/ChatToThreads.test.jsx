import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import ChatToThreads from '../components/layout/ChatToThreads'

function Where() {
  const { pathname, search } = useLocation()
  return <p data-testid="where">{pathname + search}</p>
}

const renderAt = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/chat" element={<ChatToThreads />} />
        <Route path="/chat/:id" element={<ChatToThreads />} />
        <Route path="/threads/*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )

describe('old /chat links', () => {
  it('/chat lands on /threads', () => {
    renderAt('/chat')
    expect(screen.getByTestId('where').textContent).toBe('/threads')
  })

  it('/chat/:id lands on that thread, query kept', () => {
    renderAt('/chat/t1?x=1')
    expect(screen.getByTestId('where').textContent).toBe('/threads/t1?x=1')
  })
})
