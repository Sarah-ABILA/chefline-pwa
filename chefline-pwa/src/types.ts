// Les types de l'API sont définis une seule fois, côté serveur, et réutilisés ici.
export type {
  CommandeAnalysee,
  LigneAnalysee,
  StatutLigne,
  Suggestion,
  TypeCommande,
} from '../server/types'

export interface PlatMenu {
  id: string
  nom: string
  categorie: string
  prixCents: number
}

/** Une ligne en cours de modification sur l'écran de confirmation. */
export interface LigneEditable {
  cle: string
  quantite: number
  /** Plat choisi dans le menu, ou null. */
  platId: string | null
  /** Texte libre (sans prix) quand le plat n'est pas dans le menu. */
  nomLibre: string | null
  remarque: string
  /** Ce que l'IA a compris, pour que le restaurateur puisse comparer. */
  texteDit: string
  statut: 'ok' | 'incertain' | 'inconnu' | 'manuel'
}

export interface CommandeEditable {
  type: 'emporter' | 'livraison' | null
  client: string
  adresse: string
  telephone: string
  heure: string
  lignes: LigneEditable[]
}
