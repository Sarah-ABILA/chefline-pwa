// Types partagés entre les fonctions serveur (api/) et leurs tests.

export interface Plat {
  id: string
  nom: string
  categorie: string
  /** Prix en centimes (jamais de flottants pour de l'argent). */
  prixCents: number
  actif: boolean
  /** Façons de dire ce plat, en plus de celles déduites automatiquement du nom. */
  alias: string[]
}

export interface Menu {
  /** Vrai tant que le menu n'a pas été remplacé par le vrai menu du restaurant. */
  exemple: boolean
  plats: Plat[]
}

export type TypeCommande = 'emporter' | 'livraison'

/** Ce que l'IA a compris de la voix : du texte brut, sans rapprochement avec le menu. */
export interface CommandeBrute {
  client: string | null
  type: TypeCommande | null
  adresse: string | null
  telephone: string | null
  /** Heure de retrait ou de livraison au format HH:MM. */
  heure: string | null
  articles: ArticleBrut[]
}

export interface ArticleBrut {
  /** Ce qui a été dit, par exemple « makis saumon ». */
  texte: string
  quantite: number
  /** Remarque propre à l'article, par exemple « sans coriandre ». */
  remarque: string | null
}

export type StatutLigne = 'ok' | 'incertain' | 'inconnu'

export interface Suggestion {
  id: string
  nom: string
}

export interface LigneAnalysee {
  quantite: number
  texteDit: string
  remarque: string | null
  statut: StatutLigne
  /** Plat retenu quand le statut est « ok » ou « incertain ». */
  platId: string | null
  nom: string | null
  prixCents: number | null
  suggestions: Suggestion[]
}

export interface CommandeAnalysee {
  transcription: string
  client: string | null
  type: TypeCommande | null
  adresse: string | null
  telephone: string | null
  heure: string | null
  lignes: LigneAnalysee[]
  menuExemple: boolean
}
