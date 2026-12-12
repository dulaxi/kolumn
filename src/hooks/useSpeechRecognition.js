import { useCallback, useEffect, useRef, useState } from 'react'
import { showToast } from '../utils/toast'

const api = () =>
  typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null

const BLOCKED = new Set(['not-allowed', 'service-not-allowed'])

/**
 * Browser speech-to-text. `transcript` is the finished text, `interim` the
 * words still being heard. `stop()` ends listening and keeps what was heard;
 * `cancel()` throws it away. A blocked microphone toasts.
 */
export default function useSpeechRecognition() {
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const rec = useRef(null)

  const detach = useCallback(() => {
    const r = rec.current
    rec.current = null
    if (r) r.onresult = r.onerror = r.onend = null
    return r
  }, [])

  const start = useCallback(() => {
    const Ctor = api()
    if (!Ctor || rec.current) return
    const r = new Ctor()
    r.continuous = true
    r.interimResults = true
    r.lang = navigator.language || 'en-US'
    r.onresult = (e) => {
      let done = ''
      let heard = ''
      for (let i = 0; i < e.results.length; i++) {
        const piece = e.results[i][0]?.transcript ?? ''
        if (e.results[i].isFinal) done += piece
        else heard += piece
      }
      setTranscript(done.trim())
      setInterim(heard)
    }
    r.onerror = (e) => {
      if (BLOCKED.has(e.error)) showToast.error('Microphone access was blocked')
      detach()
      setListening(false)
    }
    r.onend = () => { detach(); setListening(false) }
    rec.current = r
    setTranscript('')
    setInterim('')
    try {
      r.start()
      setListening(true)
    } catch {
      detach()
    }
  }, [detach])

  const stop = useCallback(() => {
    detach()?.stop()
    setListening(false)
  }, [detach])

  const cancel = useCallback(() => {
    detach()?.abort()
    setListening(false)
    setTranscript('')
    setInterim('')
  }, [detach])

  useEffect(() => () => { detach()?.abort() }, [detach])

  return { supported: Boolean(api()), listening, transcript, interim, start, stop, cancel }
}
