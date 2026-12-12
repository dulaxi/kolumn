import { useCallback, useEffect, useRef, useState } from 'react'
import { showToast } from '../utils/toast'

const api = () =>
  typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null

// What a failed session says; 'no-speech' and 'aborted' stay silent.
const MESSAGES = {
  'not-allowed': 'Microphone access was blocked',
  'service-not-allowed': 'Microphone access was blocked',
  network: 'Voice input needs an internet connection',
  'audio-capture': 'No microphone was found',
}

/**
 * Browser speech-to-text. `transcript` is the finished text, `interim` the
 * words still being heard. `listening` is a live session; `ended` is one that
 * stopped on its own (Chrome closes a session after a pause) with words kept
 * for review. `stop()` ends a session and keeps what was heard; `cancel()`
 * throws it away.
 */
export default function useSpeechRecognition() {
  const [listening, setListening] = useState(false)
  const [ended, setEnded] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const rec = useRef(null)
  const heard = useRef(false)

  const detach = useCallback(() => {
    const r = rec.current
    rec.current = null
    if (r) r.onresult = r.onerror = r.onend = null
    return r
  }, [])

  // The session ended without being asked to: keep the words if there are any.
  const endNaturally = useCallback(() => {
    detach()
    setListening(false)
    setEnded(heard.current)
  }, [detach])

  const start = useCallback(() => {
    const Ctor = api()
    if (!Ctor || rec.current) return
    const r = new Ctor()
    r.continuous = true
    r.interimResults = true
    r.lang = navigator.language || 'en-US'
    r.onresult = (e) => {
      let done = ''
      let now = ''
      for (let i = 0; i < e.results.length; i++) {
        const piece = e.results[i][0]?.transcript ?? ''
        if (e.results[i].isFinal) done += piece
        else now += piece
      }
      heard.current = Boolean(done.trim() || now.trim())
      setTranscript(done.trim())
      setInterim(now)
    }
    r.onerror = (e) => {
      if (MESSAGES[e.error]) showToast.error(MESSAGES[e.error])
      endNaturally()
    }
    r.onend = endNaturally
    rec.current = r
    heard.current = false
    setTranscript('')
    setInterim('')
    setEnded(false)
    try {
      r.start()
      setListening(true)
    } catch {
      detach()
      showToast.error('Voice input could not start')
    }
  }, [detach, endNaturally])

  const stop = useCallback(() => {
    detach()?.stop()
    setListening(false)
    setEnded(false)
  }, [detach])

  const cancel = useCallback(() => {
    detach()?.abort()
    heard.current = false
    setListening(false)
    setEnded(false)
    setTranscript('')
    setInterim('')
  }, [detach])

  useEffect(() => () => { detach()?.abort() }, [detach])

  return { supported: Boolean(api()), listening, ended, transcript, interim, start, stop, cancel }
}
