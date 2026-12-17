import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useAuthStore } from './authStore'
import { onStoreEvent } from './storeEvents'
import { logError } from '../utils/logger'
import { showToast } from '../utils/toast'
import {
  rollPicture, isPicture, needsTeammateColour, randomTeammateColour,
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
  }
  if (session !== run) return
  let picture = null
  if (isPicture(data)) picture = { style: data.style, seed: data.seed, colour: data.colour }
  else if (data) logError('profile picture row is not drawable', data)
  set({ picture, saved: picture, loaded: true })

  if (profile && needsTeammateColour(profile.color)) {
    try {
      await useAuthStore.getState().updateProfile({ color: randomTeammateColour() })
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
    if (!user) return Promise.resolve()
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
    if (!userId) return { ok: false }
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
          if (!run.pending) {
            logError('saving profile picture failed:', error)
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
