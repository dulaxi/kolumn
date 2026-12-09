import { describe, test, expect, vi, afterEach } from 'vitest'

vi.mock('../lib/env', () => ({ env: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon' } }))
import { deleteCardOnUnload } from '../lib/deleteCardOnUnload'

afterEach(() => vi.unstubAllGlobals())

describe('deleteCardOnUnload', () => {
  test('sends a keepalive DELETE for the card with the user token', () => {
    const fetch = vi.fn(() => Promise.resolve())
    vi.stubGlobal('fetch', fetch)
    expect(deleteCardOnUnload('c-1', 'tok')).toBe(true)
    const [url, opts] = fetch.mock.calls[0]
    expect(url).toBe('https://x.supabase.co/rest/v1/cards?id=eq.c-1')
    expect(opts).toMatchObject({ method: 'DELETE', keepalive: true, headers: { apikey: 'anon', Authorization: 'Bearer tok' } })
  })

  test('does nothing without a card id or a session', () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    expect(deleteCardOnUnload('', 'tok')).toBe(false)
    expect(deleteCardOnUnload('c-1', undefined)).toBe(false)
    expect(fetch).not.toHaveBeenCalled()
  })
})
