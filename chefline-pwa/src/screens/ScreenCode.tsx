import { useState } from 'react'
import EnTete from '@/components/EnTete'

interface Props {
  erreur: string | null
  onValider: (code: string) => void
}

export default function ScreenCode({ erreur, onValider }: Props) {
  const [code, setCode] = useState('')
  return (
    <div className="flex flex-col min-h-screen">
      <EnTete droite="Connexion" />
      <form
        className="flex-1 flex flex-col justify-center px-6 gap-5"
        onSubmit={(e) => { e.preventDefault(); if (code.trim()) onValider(code.trim()) }}
      >
        <h1 className="text-3xl font-black text-stone-900" style={{ fontFamily: 'Syne, sans-serif' }}>Code d'accès</h1>
        <p className="text-sm text-stone-500 leading-relaxed">
          Saisissez le code donné par Sarah. Il n'est demandé qu'une fois sur ce téléphone.
        </p>
        <input
          type="password"
          autoComplete="off"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-4 text-lg"
          aria-label="Code d'accès"
        />
        {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}
        <button
          type="submit"
          disabled={!code.trim()}
          className="w-full py-5 bg-orange-600 text-white rounded-2xl font-black text-lg tracking-widest disabled:opacity-30 hover:bg-orange-700 active:scale-95 transition-all"
          style={{ fontFamily: 'Syne, sans-serif' }}
        >
          VALIDER
        </button>
      </form>
    </div>
  )
}
