import type { Stockage } from './stockage.js'

/** Renvoie true si l'appel est autorisé. `nom` identifie la route ; la fenêtre se compte en secondes. */
export async function autoriser(stockage: Stockage, nom: string, max: number, fenetreSecondes: number): Promise<boolean> {
  const tranche = Math.floor(Date.now() / 1000 / fenetreSecondes)
  const n = await stockage.incr(`limite:${nom}:${tranche}`, fenetreSecondes * 2)
  return n <= max
}
