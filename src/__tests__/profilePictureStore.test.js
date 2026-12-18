import { describe, test, expect, vi, beforeEach } from 'vitest'

let selectResults
let upsertResults
let selectCalls
let upsertCalls
let gate
let updateCalls
let updateResults
let colourReads
let colourReadResults
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn((table) => {
      const b = {
        filters: [],
        select: vi.fn((cols) => { b.cols = cols; return b }),
        eq: vi.fn((col, val) => { b.filters.push(['eq', col, val]); return b }),
        or: vi.fn((f) => { b.filters.push(['or', f]); return b }),
        update: vi.fn((patch) => { b.patch = patch; return b }),
        // An update chain (and the profile colour read-back) resolves when awaited.
        then(resolve, reject) {
          let result
          if (b.patch) {
            updateCalls.push({ table, patch: b.patch, filters: b.filters, cols: b.cols })
            result = updateResults.shift() ?? { data: [{ color: b.patch.color }], error: null }
          } else {
            colourReads.push({ table, cols: b.cols, filters: b.filters })
            result = colourReadResults.shift() ?? { data: [], error: null }
          }
          return Promise.resolve(result).then(resolve, reject)
        },
        maybeSingle: vi.fn(async () => { selectCalls.push(table); return selectResults.shift() }),
        upsert: vi.fn(async (row, opts) => {
          upsertCalls.push({ table, row, opts })
          if (gate) await gate()
          return upsertResults.shift() ?? { error: null }
        }),
      }
      return b
    }),
    auth: { onAuthStateChange: vi.fn() },
  },
}))
vi.mock('../utils/toast', () => ({ showToast: { error: vi.fn() } }))
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logWarn: vi.fn() }))
vi.mock('../lib/observability', () => ({
  identifyUser: vi.fn(), resetUser: vi.fn(), capture: vi.fn(), setUser: vi.fn(),
}))
vi.mock('../components/ui/profilePicture/drawsInColour', () => ({ drawsInColour: vi.fn(() => true) }))
vi.mock('../lib/profilePicture', async (orig) => {
  const m = await orig()
  return { ...m, rollPicture: vi.fn(m.rollPicture) }
})

import { useProfilePictureStore } from '../store/profilePictureStore'
import { useAuthStore } from '../store/authStore'
import { emitStoreEvent } from '../store/storeEvents'
import { showToast } from '../utils/toast'
import { logError } from '../utils/logger'
import { rollPicture } from '../lib/profilePicture'
import { drawsInColour } from '../components/ui/profilePicture/drawsInColour'
import { supabase } from '../lib/supabase'
import { PROFILE_COLORS, DEFAULT_PROFILE_COLOR } from '../constants/colors'

const A = { style: '2c', seed: 11, colour: 'Lime' }
const B = { style: '5b', seed: 22, colour: 'Mauve' }
const C = { style: '9', seed: 33, colour: 'Copper' }
const D = { style: '12', seed: 44, colour: 'Honey' }
const row = (p) => ({ data: { ...p }, error: null })
const none = { data: null, error: null }

let updateProfile
function signIn(id, color = 'bg-[#123456]') {
  updateProfile = vi.fn(async () => {})
  useAuthStore.setState({ user: { id }, profile: { id, display_name: 'Élan', color }, updateProfile })
}

beforeEach(() => {
  selectResults = []
  upsertResults = []
  selectCalls = []
  upsertCalls = []
  gate = null
  updateCalls = []
  updateResults = []
  colourReads = []
  colourReadResults = []
  showToast.error.mockClear()
  logError.mockClear()
  rollPicture.mockClear()
  emitStoreEvent('session:reset')
  signIn('u1')
})

describe('ensurePicture', () => {
  test('uses an existing row without writing', async () => {
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    const s = useProfilePictureStore.getState()
    expect(s.picture).toEqual(A)
    expect(s.saved).toEqual(A)
    expect(s.loaded).toBe(true)
    expect(upsertCalls).toHaveLength(0)
  })

  test('no row: one upsert-ignore, then the re-read row wins', async () => {
    selectResults = [none, row(B)]
    await useProfilePictureStore.getState().ensurePicture()
    expect(upsertCalls).toHaveLength(1)
    expect(upsertCalls[0].table).toBe('profile_pictures')
    expect(upsertCalls[0].opts).toEqual({ onConflict: 'user_id', ignoreDuplicates: true })
    expect(upsertCalls[0].row.user_id).toBe('u1')
    expect(typeof upsertCalls[0].row.updated_at).toBe('string')
    expect(useProfilePictureStore.getState().picture).toEqual(B)
  })

  test('runs once per user id', async () => {
    selectResults = [row(A), row(B)]
    const { ensurePicture } = useProfilePictureStore.getState()
    await Promise.all([ensurePicture(), ensurePicture()])
    await ensurePicture()
    expect(selectCalls).toHaveLength(1)
  })

  test('default profile colour is replaced once, only while the column still holds the default', async () => {
    signIn('u1', DEFAULT_PROFILE_COLOR)
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    await useProfilePictureStore.getState().ensurePicture()
    expect(updateCalls).toHaveLength(1)
    const { table, patch, filters } = updateCalls[0]
    expect(table).toBe('profiles')
    expect(PROFILE_COLORS.some((c) => c.value === patch.color)).toBe(true)
    expect(filters).toEqual([
      ['eq', 'id', 'u1'],
      ['or', `color.is.null,color.eq."${DEFAULT_PROFILE_COLOR}"`],
    ])
    expect(useAuthStore.getState().profile.color).toBe(patch.color)
    expect(useAuthStore.getState().profile.display_name).toBe('Élan')
    expect(updateProfile).not.toHaveBeenCalled()
  })

  test('a null profile colour is replaced too', async () => {
    signIn('u1', null)
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    expect(updateCalls).toHaveLength(1)
  })

  test('another tab set the colour first: nothing is overwritten, the stored colour is taken', async () => {
    signIn('u1', DEFAULT_PROFILE_COLOR)
    selectResults = [row(A)]
    updateResults = [{ data: [], error: null }] // the conditional update matched no row
    colourReadResults = [{ data: [{ color: 'bg-[#C2D64A]' }], error: null }]
    await useProfilePictureStore.getState().ensurePicture()
    expect(updateCalls).toHaveLength(1)
    expect(colourReads).toHaveLength(1)
    expect(colourReads[0].filters).toEqual([['eq', 'id', 'u1']])
    expect(useAuthStore.getState().profile.color).toBe('bg-[#C2D64A]')
  })

  test('a failed colour update is logged and leaves the profile alone', async () => {
    signIn('u1', DEFAULT_PROFILE_COLOR)
    selectResults = [row(A)]
    updateResults = [{ data: null, error: { message: 'down' } }]
    await useProfilePictureStore.getState().ensurePicture()
    expect(logError).toHaveBeenCalled()
    expect(useAuthStore.getState().profile.color).toBe(DEFAULT_PROFILE_COLOR)
    expect(useProfilePictureStore.getState().picture).toEqual(A)
  })

  test('a picked colour is left alone', async () => {
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    expect(updateCalls).toHaveLength(0)
    expect(updateProfile).not.toHaveBeenCalled()
  })

  test('an undrawable stored row leaves picture null and the row untouched', async () => {
    selectResults = [row({ style: 'nope', seed: 1, colour: 'Lime' })]
    await useProfilePictureStore.getState().ensurePicture()
    expect(useProfilePictureStore.getState().picture).toBeNull()
    expect(upsertCalls).toHaveLength(0)
    expect(logError).toHaveBeenCalled()
  })

  test('a read error logs, no toast, picture stays null', async () => {
    selectResults = [{ data: null, error: { message: 'x' } }]
    await useProfilePictureStore.getState().ensurePicture()
    expect(useProfilePictureStore.getState().picture).toBeNull()
    expect(showToast.error).not.toHaveBeenCalled()
    expect(logError).toHaveBeenCalled()
  })

  test('a failed load can be retried', async () => {
    selectResults = [{ data: null, error: { message: 'x' } }, row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    await useProfilePictureStore.getState().ensurePicture()
    expect(useProfilePictureStore.getState().picture).toEqual(A)
  })

  test('selects only style, seed and colour', async () => {
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    const b = supabase.from.mock.results[0].value
    expect(b.cols).toBe('style, seed, colour')
  })

  test('the first roll uses the display name and the one-colour guard', async () => {
    selectResults = [none, row(B)]
    await useProfilePictureStore.getState().ensurePicture()
    expect(rollPicture).toHaveBeenCalledTimes(1)
    const arg = rollPicture.mock.calls[0][0]
    expect(arg.displayName).toBe('Élan')
    expect(arg.isAcceptable).toBe(drawsInColour)
  })

  test('a missing row after the upsert is logged', async () => {
    selectResults = [none, none]
    await useProfilePictureStore.getState().ensurePicture()
    expect(logError).toHaveBeenCalled()
    expect(useProfilePictureStore.getState().picture).toBeNull()
  })

  test('a missing profile loads nothing and caches nothing', async () => {
    useAuthStore.setState({ profile: null })
    await useProfilePictureStore.getState().ensurePicture()
    expect(selectCalls).toHaveLength(0)
    signIn('u1')
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    expect(useProfilePictureStore.getState().picture).toEqual(A)
  })

  test("another user's profile loads nothing", async () => {
    useAuthStore.setState({ user: { id: 'u2' } })
    await useProfilePictureStore.getState().ensurePicture()
    expect(selectCalls).toHaveLength(0)
    expect(updateCalls).toHaveLength(0)
  })

  test('a load landing after the user changed is discarded', async () => {
    let release
    selectResults = [new Promise((res) => { release = res })]
    const p = useProfilePictureStore.getState().ensurePicture()
    useAuthStore.setState({ user: { id: 'u2' } })
    release(row(A))
    await p
    expect(useProfilePictureStore.getState().picture).toBeNull()
  })

  test('the colour check reads the profile fresh', async () => {
    let release
    selectResults = [new Promise((res) => { release = res })]
    const p = useProfilePictureStore.getState().ensurePicture()
    useAuthStore.setState({ profile: { id: 'u1', display_name: 'E', color: DEFAULT_PROFILE_COLOR } })
    release(row(A))
    await p
    expect(updateCalls).toHaveLength(1)
  })
})

describe('setPicture', () => {
  async function loaded() {
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
  }

  test('does nothing before the picture has loaded', async () => {
    emitStoreEvent('session:reset')
    const r = await useProfilePictureStore.getState().setPicture(B)
    expect(r.ok).toBe(false)
    expect(upsertCalls).toHaveLength(0)
    expect(useProfilePictureStore.getState().picture).toBeNull()
  })

  test('three quick picks make two writes, the last carrying the third', async () => {
    await loaded()
    const { setPicture } = useProfilePictureStore.getState()
    const r = await Promise.all([setPicture(B), setPicture(C), setPicture(D)])
    expect(upsertCalls).toHaveLength(2)
    expect(upsertCalls[0].row).toMatchObject({ user_id: 'u1', ...B })
    expect(upsertCalls[1].row).toMatchObject(D)
    expect(upsertCalls[1].opts).toEqual({ onConflict: 'user_id' })
    expect(typeof upsertCalls[1].row.updated_at).toBe('string')
    const s = useProfilePictureStore.getState()
    expect(s.picture).toEqual(D)
    expect(s.saved).toEqual(D)
    expect(r.every((x) => x.ok)).toBe(true)
  })

  test('a failed final save shows what is saved, with a toast', async () => {
    await loaded()
    const { setPicture } = useProfilePictureStore.getState()
    upsertResults = [{ error: null }, { error: { message: 'down' } }]
    const r = await Promise.all([setPicture(B), setPicture(C)])
    const s = useProfilePictureStore.getState()
    expect(s.saved).toEqual(B)
    expect(s.picture).toEqual(B)
    expect(showToast.error).toHaveBeenCalledWith("Couldn't save your picture")
    expect(r[1].ok).toBe(false)
  })

  test('a failed earlier write with a pending successor does not toast', async () => {
    await loaded()
    const { setPicture } = useProfilePictureStore.getState()
    upsertResults = [{ error: { message: 'blip' } }, { error: null }]
    await Promise.all([setPicture(B), setPicture(C)])
    expect(showToast.error).not.toHaveBeenCalled()
    expect(logError).toHaveBeenCalled()
    const s = useProfilePictureStore.getState()
    expect(s.picture).toEqual(C)
    expect(s.saved).toEqual(C)
  })

  test('a reset mid-flight does not leak into the next session', async () => {
    await loaded()
    let release
    gate = () => new Promise((res) => { release = res })
    const p = useProfilePictureStore.getState().setPicture(B)
    emitStoreEvent('session:reset')
    release()
    await p
    const s = useProfilePictureStore.getState()
    expect(s.picture).toBeNull()
    expect(s.saved).toBeNull()
    expect(showToast.error).not.toHaveBeenCalled()
  })
})

describe('session reset', () => {
  test('clears the picture; a new user loads afresh', async () => {
    selectResults = [row(A)]
    await useProfilePictureStore.getState().ensurePicture()
    emitStoreEvent('session:reset')
    expect(useProfilePictureStore.getState().picture).toBeNull()
    expect(useProfilePictureStore.getState().loaded).toBe(false)
    signIn('u2')
    selectResults = [row(B)]
    await useProfilePictureStore.getState().ensurePicture()
    expect(useProfilePictureStore.getState().picture).toEqual(B)
    expect(selectCalls).toHaveLength(2)
  })

  test('a load that lands after a reset is discarded', async () => {
    let release
    selectResults = [new Promise((res) => { release = res })]
    const p = useProfilePictureStore.getState().ensurePicture()
    emitStoreEvent('session:reset')
    release(row(A))
    await p
    expect(useProfilePictureStore.getState().picture).toBeNull()
  })
})
