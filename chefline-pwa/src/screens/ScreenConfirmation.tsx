import { useMemo, useState } from 'react'
import EnTete from '@/components/EnTete'
import { envoyerCommande, ErreurApi } from '@/lib/api'
import { euros, ligneAConfirmer, ligneResolue, ligneVide, problemes, totalAffiche, versEditable, versEnvoi } from '@/lib/commande'
import type { CommandeAnalysee, CommandeEditable, LigneEditable, PlatMenu } from '@/types'

interface Props {
  analyse: CommandeAnalysee
  plats: PlatMenu[]
  onBack: () => void
  onSent: (apercu: string) => void
  onCodeRefuse: () => void
}

const LIBRE = '__libre__'

const BADGES: Record<LigneEditable['statut'], { texte: string; classe: string }> = {
  ok: { texte: 'Reconnu', classe: 'bg-green-100 text-green-800' },
  incertain: { texte: 'À vérifier', classe: 'bg-amber-100 text-amber-800' },
  inconnu: { texte: 'Pas reconnu', classe: 'bg-red-100 text-red-800' },
  manuel: { texte: 'Ajouté', classe: 'bg-stone-100 text-stone-600' },
}

const champ = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm'

export default function ScreenConfirmation({ analyse, plats, onBack, onSent, onCodeRefuse }: Props) {
  const [commande, setCommande] = useState<CommandeEditable>(() => versEditable(analyse))
  const [envoi, setEnvoi] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const liste = useMemo(() => problemes(commande), [commande])
  const total = totalAffiche(commande, plats)
  const parCategorie = useMemo(() => {
    const groupes = new Map<string, PlatMenu[]>()
    for (const p of plats) groupes.set(p.categorie, [...(groupes.get(p.categorie) ?? []), p])
    return [...groupes.entries()]
  }, [plats])

  const maj = (patch: Partial<CommandeEditable>) => setCommande((c) => ({ ...c, ...patch }))
  const majLigne = (cle: string, patch: Partial<LigneEditable>) =>
    setCommande((c) => ({ ...c, lignes: c.lignes.map((l) => (l.cle === cle ? { ...l, ...patch } : l)) }))

  function choisirPlat(cle: string, valeur: string) {
    // Choisir soi-même un plat vaut confirmation.
    if (valeur === LIBRE) majLigne(cle, { platId: null, nomLibre: '', statut: 'manuel' })
    else majLigne(cle, { platId: valeur || null, nomLibre: null, statut: 'manuel' })
  }

  async function envoyer() {
    setEnvoi(true)
    setMessage(null)
    try {
      const { apercu } = await envoyerCommande(versEnvoi(commande))
      onSent(apercu)
    } catch (e) {
      if (e instanceof ErreurApi && e.statut === 401) return onCodeRefuse()
      setMessage(e instanceof ErreurApi ? e.message : 'L\'envoi a échoué.')
      setEnvoi(false)
    }
  }

  return (
    <div className="flex flex-col min-h-screen relative">
      <EnTete droite="Vérification" />

      <div className="flex-1 flex flex-col px-6 py-5 gap-3 overflow-y-auto">
        <h2 className="font-black text-stone-900 text-base" style={{ fontFamily: 'Syne, sans-serif' }}>Vérifier la commande</h2>

        {analyse.menuExemple && (
          <p role="status" className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
            Menu d'exemple : plats et prix fictifs, l'impression d'une vraie commande est bloquée.
          </p>
        )}

        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-xs text-stone-400 uppercase tracking-widest mb-2">Ce que j'ai entendu</p>
          <p className="text-sm text-stone-500 italic leading-relaxed bg-stone-50 rounded-xl p-3">{analyse.transcription || '(vide)'}</p>
        </div>

        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Type de commande">
          {(['emporter', 'livraison'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={commande.type === t}
              onClick={() => maj({ type: t })}
              className={`py-3 rounded-xl text-sm font-bold border ${commande.type === t ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-500 border-stone-200'}`}
            >
              {t === 'emporter' ? 'À emporter' : 'Livraison'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-stone-400">Client
            <input className={`${champ} mt-1`} value={commande.client} maxLength={60} onChange={(e) => maj({ client: e.target.value })} />
          </label>
          <label className="text-xs text-stone-400">Heure
            <input className={`${champ} mt-1`} type="time" value={commande.heure} onChange={(e) => maj({ heure: e.target.value })} />
          </label>
        </div>

        {commande.type === 'livraison' && (
          <div className="flex flex-col gap-2">
            <label className="text-xs text-stone-400">Adresse
              <input className={`${champ} mt-1`} value={commande.adresse} maxLength={160} onChange={(e) => maj({ adresse: e.target.value })} />
            </label>
            <label className="text-xs text-stone-400">Téléphone
              <input className={`${champ} mt-1`} type="tel" value={commande.telephone} maxLength={30} onChange={(e) => maj({ telephone: e.target.value })} />
            </label>
          </div>
        )}

        <p className="text-xs text-stone-400 uppercase tracking-widest mt-1">Articles</p>
        <ul className="flex flex-col gap-2">
          {commande.lignes.map((l) => {
            const badge = BADGES[l.statut === 'ok' && !ligneResolue(l) ? 'inconnu' : l.statut]
            const libre = l.platId === null && l.nomLibre !== null
            return (
              <li key={l.cle} className="bg-white rounded-2xl border border-stone-200 p-3 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${badge.classe}`}>{badge.texte}</span>
                  {l.texteDit && <span className="text-xs text-stone-400 truncate">« {l.texteDit} »</span>}
                  {ligneAConfirmer(l) && (
                    <button type="button" className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-stone-900 text-white" onClick={() => majLigne(l.cle, { statut: 'ok' })}>
                      C'est bon
                    </button>
                  )}
                  <button type="button" aria-label="Retirer cet article" className="ml-auto text-stone-400 px-2"
                    onClick={() => setCommande((c) => ({ ...c, lignes: c.lignes.filter((x) => x.cle !== l.cle) }))}>✕</button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center border border-stone-200 rounded-xl">
                    <button type="button" aria-label="Moins" className="px-3 py-2 text-lg" onClick={() => majLigne(l.cle, { quantite: Math.max(1, l.quantite - 1) })}>−</button>
                    <span className="w-6 text-center font-bold" aria-label="Quantité">{l.quantite}</span>
                    <button type="button" aria-label="Plus" className="px-3 py-2 text-lg" onClick={() => majLigne(l.cle, { quantite: Math.min(50, l.quantite + 1) })}>+</button>
                  </div>
                  <select
                    aria-label="Plat"
                    className={champ}
                    value={libre ? LIBRE : l.platId ?? ''}
                    onChange={(e) => choisirPlat(l.cle, e.target.value)}
                  >
                    <option value="">Choisir un plat…</option>
                    {parCategorie.map(([categorie, liste]) => (
                      <optgroup key={categorie} label={categorie}>
                        {liste.map((p) => <option key={p.id} value={p.id}>{p.nom} — {euros(p.prixCents)}</option>)}
                      </optgroup>
                    ))}
                    <option value={LIBRE}>Autre (sans prix)…</option>
                  </select>
                </div>
                {libre && (
                  <input className={champ} placeholder="Nom de l'article" maxLength={80} value={l.nomLibre ?? ''} onChange={(e) => majLigne(l.cle, { nomLibre: e.target.value })} />
                )}
                <input className={champ} placeholder="Remarque (sans coriandre…)" maxLength={120} value={l.remarque} onChange={(e) => majLigne(l.cle, { remarque: e.target.value })} />
              </li>
            )
          })}
        </ul>
        <button type="button" onClick={() => setCommande((c) => ({ ...c, lignes: [...c.lignes, ligneVide()] }))} className="py-3 border border-dashed border-stone-300 rounded-2xl text-sm text-stone-500">
          + Ajouter un article
        </button>

        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between">
          <span className="text-xs text-stone-400 uppercase tracking-widest">Total</span>
          <span className="font-black text-orange-600 text-xl" style={{ fontFamily: 'Syne, sans-serif' }}>
            {euros(total.cents)}{total.sansPrix && <span className="text-xs text-stone-400 font-normal"> + articles sans prix</span>}
          </span>
        </div>

        {liste.length > 0 && (
          <ul role="status" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 list-disc list-inside">
            {liste.map((p) => <li key={p}>{p}</li>)}
          </ul>
        )}
        {message && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{message}</p>}

        <div className="flex gap-3 pb-4">
          <button onClick={onBack} disabled={envoi} className="flex-1 py-4 border border-stone-200 rounded-2xl text-stone-400 text-sm hover:border-stone-400 hover:text-stone-700 transition-all">
            Recommencer
          </button>
          <button
            onClick={envoyer}
            disabled={envoi || liste.length > 0}
            className="flex-[2] py-4 bg-orange-600 text-white rounded-2xl font-black tracking-widest hover:bg-orange-700 active:scale-95 disabled:opacity-30 transition-all"
            style={{ fontFamily: 'Syne, sans-serif' }}
          >
            IMPRIMER
          </button>
        </div>
      </div>

      {envoi && (
        <div className="absolute inset-0 bg-stone-900/75 flex flex-col items-center justify-center gap-4">
          <div className="w-12 h-12 border-4 border-white/20 border-t-orange-500 rounded-full animate-spin" />
          <p className="font-black text-white text-base" style={{ fontFamily: 'Syne, sans-serif' }}>Envoi en cours…</p>
        </div>
      )}
    </div>
  )
}
