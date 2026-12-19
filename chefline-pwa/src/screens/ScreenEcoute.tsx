import { useEffect, useRef, useState } from 'react'
import EnTete from '@/components/EnTete'
import { analyserAudio, ErreurApi } from '@/lib/api'
import type { CommandeAnalysee } from '@/types'

interface Props {
  onBack: () => void
  onDone: (analyse: CommandeAnalysee) => void
  onCodeRefuse: () => void
}

type State = 'idle' | 'recording' | 'processing'

export default function ScreenEcoute({ onBack, onDone, onCodeRefuse }: Props) {
  const [state, setState] = useState<State>('idle')
  const [seconds, setSeconds] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  async function startRecord() {
    setMessage(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunksRef.current = []
      const mr = new MediaRecorder(stream)
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = () => { void handleStop(mr.mimeType) }
      mr.start()
      mediaRecorderRef.current = mr
      setState('recording')
      setSeconds(0)
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch {
      setMessage('Microphone inaccessible. Autorisez le micro dans les réglages du navigateur.')
    }
  }

  function stopRecord() {
    if (timerRef.current) clearInterval(timerRef.current)
    mediaRecorderRef.current?.stop()
    mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop())
    setState('processing')
  }

  async function handleStop(mime: string) {
    // Safari (iPhone) enregistre en mp4, Chrome en webm : on garde le vrai format.
    const blob = new Blob(chunksRef.current, { type: mime || 'audio/webm' })
    try {
      onDone(await analyserAudio(blob))
    } catch (e) {
      if (e instanceof ErreurApi && e.statut === 401) return onCodeRefuse()
      setMessage(e instanceof ErreurApi ? e.message : 'Une erreur est survenue.')
      setState('idle')
      setSeconds(0)
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      <EnTete droite="Enregistrement" />

      <div className="flex-1 flex flex-col items-center px-6 py-6 gap-5">
        <div className="w-full bg-white rounded-2xl border border-stone-200 p-8 flex flex-col items-center gap-4">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all duration-300 ${
            state === 'recording' ? 'bg-orange-600 animate-pulse' : state === 'processing' ? 'bg-stone-200' : 'bg-orange-50'
          }`}>
            {state === 'processing' ? '⏳' : '🎙'}
          </div>

          <div className="text-5xl font-black text-orange-600" style={{ fontFamily: 'Syne, sans-serif' }}>
            {formatTime(seconds)}
          </div>

          <div className="font-bold text-stone-900 text-center" style={{ fontFamily: 'Syne, sans-serif' }}>
            {state === 'idle' && 'Appuyez sur DÉMARRER'}
            {state === 'recording' && 'Enregistrement en cours…'}
            {state === 'processing' && 'Traitement en cours…'}
          </div>

          <p className="text-xs text-stone-400 text-center leading-relaxed">
            {state === 'idle' && 'Ex : « Sophie, trois makis saumon, livraison 12 rue de la Paix, 19 h 30 »'}
            {state === 'recording' && 'Répétez la commande clairement, puis appuyez sur STOP'}
            {state === 'processing' && 'Transcription et analyse par l\'IA…'}
          </p>
        </div>

        {message && <p role="alert" className="w-full rounded-2xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">{message}</p>}

        <div className="w-full flex flex-col gap-3 mt-2">
          <button
            onClick={startRecord}
            disabled={state !== 'idle'}
            className="w-full py-5 bg-orange-600 text-white rounded-2xl font-black text-lg tracking-widest disabled:opacity-30 disabled:cursor-not-allowed hover:bg-orange-700 active:scale-95 transition-all"
            style={{ fontFamily: 'Syne, sans-serif' }}
          >
            ▶ DÉMARRER
          </button>

          <button
            onClick={stopRecord}
            disabled={state !== 'recording'}
            className={`w-full py-5 rounded-2xl font-black text-lg tracking-widest transition-all ${
              state === 'recording'
                ? 'bg-stone-900 text-white hover:bg-stone-800 active:scale-95 animate-pulse'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed opacity-40'
            }`}
            style={{ fontFamily: 'Syne, sans-serif' }}
          >
            ⬛ STOP — ENVOYER
          </button>

          <button
            onClick={onBack}
            disabled={state !== 'idle'}
            className="w-full py-3.5 border border-stone-200 rounded-2xl text-stone-400 text-sm hover:border-stone-400 hover:text-stone-700 disabled:opacity-30 transition-all"
          >
            ← Retour
          </button>
        </div>
      </div>
    </div>
  )
}
