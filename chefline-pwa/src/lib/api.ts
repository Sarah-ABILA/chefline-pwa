import type { CommandeAnalysee, PlatMenu } from '@/types'

const CLE_CODE = 'chefline-code'

export class ErreurApi extends Error {
  readonly statut: number

  constructor(statut: number, message: string) {
    super(message)
    this.statut = statut
  }
}

export function lireCode(): string {
  try {
    return localStorage.getItem(CLE_CODE) ?? ''
  } catch {
    return ''
  }
}

export function enregistrerCode(code: string): void {
  try {
    localStorage.setItem(CLE_CODE, code)
  } catch {
    /* navigation privée : le code sera redemandé la prochaine fois */
  }
}

export function oublierCode(): void {
  try {
    localStorage.removeItem(CLE_CODE)
  } catch {
    /* rien à faire */
  }
}

async function appeler<T>(url: string, init: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { ...init, headers: { ...init.headers, 'x-chefline-code': lireCode() } })
  } catch {
    throw new ErreurApi(0, 'Pas de connexion. Vérifiez le réseau et réessayez.')
  }
  const texte = await res.text()
  let json: { erreur?: string } | null = null
  try {
    json = texte ? JSON.parse(texte) : null
  } catch {
    json = null
  }
  if (!res.ok) throw new ErreurApi(res.status, json?.erreur ?? 'Une erreur est survenue.')
  return json as T
}

export function recupererMenu(): Promise<{ exemple: boolean; plats: PlatMenu[] }> {
  return appeler('/api/menu', { method: 'GET' })
}

export function analyserAudio(audio: Blob): Promise<CommandeAnalysee> {
  return appeler('/api/commande', { method: 'POST', headers: { 'Content-Type': audio.type || 'audio/webm' }, body: audio })
}

export interface CommandeEnvoyee {
  test?: boolean
  type?: 'emporter' | 'livraison'
  client?: string | null
  adresse?: string | null
  telephone?: string | null
  heure?: string | null
  lignes?: { platId: string | null; nomLibre: string | null; quantite: number; remarque: string | null }[]
}

export function envoyerCommande(commande: CommandeEnvoyee): Promise<{ id: string; apercu: string }> {
  return appeler('/api/envoyer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(commande),
  })
}
