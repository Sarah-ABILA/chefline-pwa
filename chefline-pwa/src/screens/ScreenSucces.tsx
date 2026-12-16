import EnTete from '@/components/EnTete'

interface Props {
  apercu: string
  onNew: () => void
}

export default function ScreenSucces({ apercu, onNew }: Props) {
  return (
    <div className="flex flex-col min-h-screen">
      <EnTete droite="Dan San · Hyères" />

      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-5 text-center py-6">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center text-4xl">✓</div>

        <div>
          <h2 className="text-3xl font-black text-stone-900" style={{ fontFamily: 'Syne, sans-serif' }}>Ticket envoyé</h2>
          <p className="text-sm text-stone-500 mt-2 leading-relaxed">
            Il sort sur l'imprimante dans quelques secondes. S'il n'est pas sorti au bout d'une minute, vérifiez que l'imprimante est allumée et connectée au WiFi.
          </p>
        </div>

        <pre className="w-full bg-white rounded-2xl border border-stone-200 p-4 text-left text-[10px] leading-tight overflow-x-auto font-mono" aria-label="Aperçu du ticket">{apercu}</pre>

        <button
          onClick={onNew}
          className="w-full py-5 bg-orange-600 text-white rounded-2xl font-black text-lg tracking-widest hover:bg-orange-700 active:scale-95 transition-all"
          style={{ fontFamily: 'Syne, sans-serif' }}
        >
          NOUVELLE COMMANDE
        </button>
      </div>
    </div>
  )
}
