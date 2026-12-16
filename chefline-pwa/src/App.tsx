import { useCallback, useEffect, useState } from 'react'
import ScreenAccueil from '@/screens/ScreenAccueil'
import ScreenCode from '@/screens/ScreenCode'
import ScreenEcoute from '@/screens/ScreenEcoute'
import ScreenConfirmation from '@/screens/ScreenConfirmation'
import ScreenSucces from '@/screens/ScreenSucces'
import { enregistrerCode, ErreurApi, lireCode, oublierCode, recupererMenu } from '@/lib/api'
import type { CommandeAnalysee, PlatMenu } from '@/types'

export type Screen = 'code' | 'accueil' | 'ecoute' | 'confirmation' | 'succes'

export default function App() {
  const [screen, setScreen] = useState<Screen>(lireCode() ? 'accueil' : 'code')
  const [erreurCode, setErreurCode] = useState<string | null>(null)
  const [analyse, setAnalyse] = useState<CommandeAnalysee | null>(null)
  const [apercu, setApercu] = useState<string>('')
  const [plats, setPlats] = useState<PlatMenu[]>([])
  const [menuExemple, setMenuExemple] = useState(false)

  const demanderCode = useCallback((message: string | null) => {
    oublierCode()
    setErreurCode(message)
    setScreen('code')
  }, [])

  // La carte sert à choisir un plat à la main quand l'IA hésite.
  useEffect(() => {
    if (screen === 'code') return
    recupererMenu()
      .then((m) => { setPlats(m.plats); setMenuExemple(m.exemple) })
      .catch((e) => {
        if (e instanceof ErreurApi && e.statut === 401) demanderCode('Code incorrect.')
      })
  }, [screen === 'code', demanderCode]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center">
      <div className="w-full max-w-sm min-h-screen bg-stone-50 relative overflow-hidden flex flex-col shadow-xl">
        {screen === 'code' && (
          <ScreenCode erreur={erreurCode} onValider={(code) => { enregistrerCode(code); setErreurCode(null); setScreen('accueil') }} />
        )}
        {screen === 'accueil' && (
          <ScreenAccueil
            menuExemple={menuExemple}
            onStart={() => setScreen('ecoute')}
            onCodeRefuse={() => demanderCode('Code incorrect.')}
          />
        )}
        {screen === 'ecoute' && (
          <ScreenEcoute
            onBack={() => setScreen('accueil')}
            onCodeRefuse={() => demanderCode('Code incorrect.')}
            onDone={(a) => { setAnalyse(a); setScreen('confirmation') }}
          />
        )}
        {screen === 'confirmation' && analyse && (
          <ScreenConfirmation
            analyse={analyse}
            plats={plats}
            onBack={() => setScreen('ecoute')}
            onCodeRefuse={() => demanderCode('Code incorrect.')}
            onSent={(texte) => { setApercu(texte); setScreen('succes') }}
          />
        )}
        {screen === 'succes' && (
          <ScreenSucces apercu={apercu} onNew={() => { setAnalyse(null); setScreen('accueil') }} />
        )}
      </div>
    </div>
  )
}
