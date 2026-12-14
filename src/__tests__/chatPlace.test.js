import { describe, test, expect } from 'vitest'
import { chatsForBoard, chatsForProject, chatsInProject, messageCount } from '../store/chatPlace'

const conversations = {
  a: { id: 'a', boardId: 'b1', updated_at: '2026-12-01T10:00:00Z' },
  b: { id: 'b', boardId: 'b1', updated_at: '2026-12-03T10:00:00Z' },
  c: { id: 'c', boardId: 'b2', updated_at: '2026-12-05T10:00:00Z' },
  d: { id: 'd', projectId: 'p1', updated_at: '2026-12-02T10:00:00Z' },
  e: { id: 'e', projectId: 'p1', updated_at: '2026-12-04T10:00:00Z' },
  f: { id: 'f', updated_at: '2026-12-06T10:00:00Z' },
}

describe('chatPlace', () => {
  test('chatsForBoard keeps that board only, newest first', () => {
    expect(chatsForBoard(conversations, 'b1').map((c) => c.id)).toEqual(['b', 'a'])
  })
  test('chatsForProject keeps that project only, newest first', () => {
    expect(chatsForProject(conversations, 'p1').map((c) => c.id)).toEqual(['e', 'd'])
  })
  test('accepts an array and an empty id', () => {
    expect(chatsForBoard(Object.values(conversations), 'b2').map((c) => c.id)).toEqual(['c'])
    expect(chatsForBoard(conversations, null)).toEqual([])
    expect(chatsForProject(undefined, 'p1')).toEqual([])
  })
  test('chatsInProject adds the chats on its boards, newest first', () => {
    expect(chatsInProject(conversations, 'p1', ['b1']).map((c) => c.id)).toEqual(['e', 'b', 'd', 'a'])
    expect(chatsInProject(conversations, 'p1').map((c) => c.id)).toEqual(['e', 'd'])
    expect(chatsInProject(conversations, null, ['b1'])).toEqual([])
  })
  test('messageCount', () => {
    expect(messageCount({ t: [1, 2, 3] }, 't')).toBe(3)
    expect(messageCount({}, 't')).toBe(0)
    expect(messageCount(undefined, 't')).toBe(0)
  })
})
