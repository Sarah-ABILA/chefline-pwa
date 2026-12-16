import { useState } from 'react'
import EnTete from '@/components/EnTete'
import { ErreurApi, envoyerCommande } from '@/lib/api'

interface Props {
  menuExemple: boolean
  onStart: () => void
  onCodeRefuse: () => void
}

export default function ScreenAccueil({ menuExemple, onStart, onCodeRefuse }: Props) {
  const [test, setTest] = useState<'repos' | 'envoi' | 'ok' | 'erreur'>('repos')

  async function imprimerTest() {
    setTest('envoi')
    try {
      await envoyerCommande({ test: true })
      setTest('ok')
    } catch (e) {
      if (e instanceof ErreurApi && e.statut === 401) return onCodeRefuse()
      setTest('erreur')
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      <EnTete droite="Dan San · Hyères" />

      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-10">
        <h1 className="text-4xl font-black text-stone-900 text-center leading-tight" style={{ fontFamily: 'Syne, sans-serif' }}>
          Prêt à<br /><span className="text-orange-600">prendre</span><br />la commande ?
        </h1>

        {menuExemple && (
          <p role="status" className="w-full rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 text-center">
            Menu d'exemple : les plats et les prix sont fictifs. Les vraies commandes ne s'impriment pas encore.
          </p>
        )}

        <div className="w-full bg-white rounded-2xl border border-stone-200 p-5 text-sm text-stone-500 leading-relaxed text-center">
          <span className="text-stone-800 font-medium">Comment ça marche :</span>
          <br />
          Appuyez sur Démarrer, répétez la commande à voix haute, puis appuyez sur Stop.
          <br /><br />
          Vous vérifiez, vous envoyez : le ticket sort tout seul.
        </div>

        <div className="w-full flex flex-col gap-3">
          <button
            onClick={onStart}
            className="w-full py-5 bg-orange-600 text-white rounded-2xl font-black text-lg tracking-widest hover:bg-orange-700 active:scale-95 transition-all"
            style={{ fontFamily: 'Syne, sans-serif' }}
          >
            DÉMARRER
          </button>
          <p className="text-center text-xs text-stone-400">Le micro s'active dès que vous appuyez</p>
        </div>
      </div>

      <div className="px-6 pb-6 text-center">
        <button onClick={imprimerTest} disabled={test === 'envoi'} className="text-xs text-stone-400 underline disabled:opacity-50">
          Imprimer un ticket de test
        </button>
        {test === 'ok' && <p className="text-xs text-green-700 mt-1">Ticket de test envoyé : il doit sortir dans quelques secondes.</p>}
        {test === 'erreur' && <p role="alert" className="text-xs text-red-600 mt-1">L'envoi a échoué. Réessayez.</p>}
      </div>
    </div>
  )
}
