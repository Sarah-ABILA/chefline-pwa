// File d'attente des tickets à imprimer.
// L'imprimante vient chercher le plus ancien ticket (voir sdp.ts) et confirme quand c'est imprimé.
// Un ticket non confirmé est renvoyé, jusqu'à ESSAIS_MAX fois, puis mis de côté pour ne pas boucler.

import type { Stockage } from './stockage.js'

export const ESSAIS_MAX = 3
const ATTENTE = 'tickets:attente'
const ECHECS = 'tickets:echecs'
const LONGUEUR_MAX = 200

export interface TicketEnFile {
  id: string
  xml: string
  apercu: string
  creeLe: number
}

/** Identifiant accepté par l'imprimante : 1 à 30 caractères alphanumériques, tiret, point, souligné. */
export function nouvelId(): string {
  const aleatoire = Math.random().toString(36).slice(2, 8)
  return `t${Date.now().toString(36)}${aleatoire}`.slice(0, 30)
}

export async function ajouter(stockage: Stockage, ticket: Omit<TicketEnFile, 'id' | 'creeLe'>): Promise<TicketEnFile> {
  const complet: TicketEnFile = { ...ticket, id: nouvelId(), creeLe: Date.now() }
  await stockage.lpush(ATTENTE, JSON.stringify(complet))
  await stockage.ltrim(ATTENTE, LONGUEUR_MAX)
  return complet
}

function lire(brut: string | undefined): TicketEnFile | null {
  if (!brut) return null
  try {
    return JSON.parse(brut) as TicketEnFile
  } catch {
    return null
  }
}

/** Le plus ancien ticket à imprimer, ou null s'il n'y en a pas. */
export async function prochain(stockage: Stockage): Promise<TicketEnFile | null> {
  for (let i = 0; i < ESSAIS_MAX + 2; i++) {
    const [brut] = await stockage.lrange(ATTENTE, -1, -1)
    if (!brut) return null
    const ticket = lire(brut)
    if (!ticket) {
      await stockage.lrem(ATTENTE, brut)
      continue
    }
    const essais = await stockage.incr(`tickets:essais:${ticket.id}`, 24 * 3600)
    if (essais > ESSAIS_MAX) {
      await stockage.lrem(ATTENTE, brut)
      await stockage.lpush(ECHECS, brut)
      await stockage.ltrim(ECHECS, 50)
      continue
    }
    return ticket
  }
  return null
}

/** Confirmation de l'imprimante : si c'est réussi, le ticket sort de la file. */
export async function confirmer(stockage: Stockage, id: string, reussi: boolean): Promise<boolean> {
  if (!reussi) return false
  const liste = await stockage.lrange(ATTENTE, 0, LONGUEUR_MAX)
  const brut = liste.find((b) => lire(b)?.id === id)
  if (!brut) return false
  await stockage.lrem(ATTENTE, brut)
  return true
}

export async function nombreEnAttente(stockage: Stockage): Promise<number> {
  return (await stockage.lrange(ATTENTE, 0, LONGUEUR_MAX)).length
}
