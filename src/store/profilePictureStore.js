import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useAuthStore } from './authStore'
import { onStoreEvent } from './storeEvents'
import { logError } from '../utils/logger'
import { showToast } from '../utils/toast'
import {
  rollPicture, isPicture, needsTeammateColour, randomTeammateColour, DEFAULT_PROFILE_COLOR,
} from '../lib/profilePicture'
import { drawsInColour } from '../components/ui/profilePicture/drawsInColour'

const TABLE = 'profile_pictures'

// One "session" per sign-in: a reset swaps in a fresh object, so a response that
// lands after it can tell it is stale and writes nothing.
let session = { load: null, userId: null, busy: false, pending: null }

const toRow = (userId, p) => ({
  user_id: userId, style: p.style, seed: p.seed, colour: p.colour,
  updated_at: new Date().toISOString(),
})

async function readRow(userId) {
  const { data, error } = await supabase
    .from(TABLE).select('style, seed, colour').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data
}

const stillSignedIn = (run, userId) =>
  session === run && useAuthStore.getState().user?.id === userId

// The teammate colour is set once, at random. The write only lands while the
// column still holds the default (or nothing), so two tabs on first load
// can't both pick one: the second matches no row and takes what is stored.
async function claimTeammateColour(run, userId) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ color: randomTeammateColour() })
    .eq('id', userId)
    .or(`color.is.null,color.eq."${DEFAULT_PROFILE_COLOR}"`)
    .select('color')
  if (error) throw error
  let color = data?.[0]?.color
  if (!color) {
    const read = await supabase.from('profiles').select('color').eq('id', userId)
    if (read.error) throw read.error
    color = read.data?.[0]?.color
  }
  const profile = useAuthStore.getState().profile
  if (color && profile?.id === userId && stillSignedIn(run, userId)) {
    useAuthStore.setState({ profile: { ...profile, color } })
  }
}

async function load(run, user, profile, set) {
  let data = await readRow(user.id)
  if (!data) {
    const rolled = rollPicture({ displayName: profile?.display_name, isAcceptable: drawsInColour })
    const { error } = await supabase
      .from(TABLE)
      .upsert(toRow(user.id, rolled), { onConflict: 'user_id', ignoreDuplicates: true })
    if (error) throw error
    // Another tab may have won the insert: the stored row is the truth.
    data = await readRow(user.id)
    if (!data) logError('profile picture row missing after upsert', user.id)
  }
  if (!stillSignedIn(run, user.id)) return
  let picture = null
  if (isPicture(data)) picture = { style: data.style, seed: data.seed, colour: data.colour }
  else if (data) logError('profile picture row is not drawable', data)
  set({ picture, saved: picture, loaded: true })

  // Read the profile fresh: it may have changed (or been swapped) while we awaited.
  const fresh = useAuthStore.getState().profile
  if (fresh?.id === user.id && needsTeammateColour(fresh.color) && stillSignedIn(run, user.id)) {
    try {
      await claimTeammateColour(run, user.id)
    } catch (err) {
      logError('profile colour update failed:', err)
    }
  }
}

export const useProfilePictureStore = create((set, get) => ({
  picture: null,
  saved: null,
  loaded: false,

  ensurePicture() {
    const { user, profile } = useAuthStore.getState()
    // Profile not loaded yet (or still the previous user's): cache nothing, a later call loads.
    if (!user || profile?.id !== user.id) return Promise.resolve()
    if (session.load && session.userId === user.id) return session.load
    const run = session
    run.userId = user.id
    run.load = load(run, user, profile, set).catch((err) => {
      logError('ensurePicture failed:', err)
      if (session === run) run.load = null // let a later call retry
    })
    return run.load
  },

  async setPicture(p) {
    const run = session
    const userId = useAuthStore.getState().user?.id
    if (!userId || !get().loaded) return { ok: false }
    set({ picture: p })
    run.pending = p
    if (run.busy) return run.done
    run.busy = true
    run.done = (async () => {
      let ok = true
      while (run.pending) {
        const next = run.pending
        run.pending = null
        let error
        try {
          ;({ error } = await supabase
            .from(TABLE).upsert(toRow(userId, next), { onConflict: 'user_id' }))
        } catch (err) {
          error = err
        }
        if (session !== run) return { ok: false }
        if (!error) {
          set({ saved: next })
          ok = true
        } else {
          ok = false
          logError('saving profile picture failed:', error)
          if (!run.pending) {
            set({ picture: get().saved })
            showToast.error("Couldn't save your picture")
          }
        }
      }
      run.busy = false
      return { ok }
    })()
    return run.done
  },

  resetStore() {
    session = { load: null, userId: null, busy: false, pending: null }
    set({ picture: null, saved: null, loaded: false })
  },
}))

onStoreEvent('session:reset', () => useProfilePictureStore.getState().resetStore())
