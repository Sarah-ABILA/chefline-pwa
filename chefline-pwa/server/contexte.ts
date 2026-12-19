// Assemblage des dépendances pour les fonctions api/ : config, stockage, réponses d'erreur.

import { lireConfig, type Config } from './config.js'
import { stockageMemoire, stockageRedis, type Stockage } from './stockage.js'

export class ErreurConfiguration extends Error {}

export interface Contexte {
  config: Config
  /** Ouvre le stockage au moment du besoin (la route /api/menu n'en a pas besoin). */
  stockage: () => Stockage
}

let enMemoire: Stockage | null = null

/** Pour les tests : repart d'un stockage vide. */
export function viderStockageMemoire(): void {
  enMemoire = null
}

export function contexte(env: Record<string, string | undefined> = process.env): Contexte {
  const config = lireConfig(env)
  return {
    config,
    stockage() {
      if (config.redisUrl && config.redisToken) return stockageRedis(config.redisUrl, config.redisToken)
      // En production, perdre des tickets sans le dire serait pire qu'une erreur claire.
      if (env.VERCEL) throw new ErreurConfiguration('Redis n’est pas configuré.')
      enMemoire ??= stockageMemoire()
      return enMemoire
    },
  }
}

export function json(donnees: unknown, statut = 200): Response {
  return new Response(JSON.stringify(donnees), {
    status: statut,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

export function erreur(message: string, statut: number): Response {
  return json({ erreur: message }, statut)
}

/** Enveloppe une route : une panne de configuration devient un 503 clair, jamais un détail technique. */
export function protegee(route: (request: Request) => Promise<Response> | Response) {
  return async (request: Request): Promise<Response> => {
    try {
      return await route(request)
    } catch (e) {
      if (e instanceof ErreurConfiguration) {
        console.error(e.message)
        return erreur('Le service n’est pas encore configuré.', 503)
      }
      console.error('Erreur inattendue')
      return erreur('Une erreur est survenue.', 500)
    }
  }
}
