// Rapprochement entre ce qui a été dit (« makis saumon ») et un plat du menu.
//
// Principe : la machine propose, l'humain valide. Un plat n'est marqué « ok » que s'il est
// nettement meilleur que les autres ; sinon la ligne est « incertaine » ou « inconnue » et le
// restaurateur choisit lui-même sur l'écran de confirmation. On préfère demander que se tromper.

import { cle, mots } from './texte.js'
import type { ArticleBrut, LigneAnalysee, Menu, Plat, Suggestion } from './types.js'

export const SEUIL_OK = 0.85
export const SEUIL_INCERTAIN = 0.55
export const ECART_MIN = 0.1
export const SEUIL_SUGGESTION = 0.3

/** Façons de dire un plat déduites automatiquement de son nom. */
export function aliasParDefaut(nom: string): string[] {
  const resultat = new Set<string>()
  const sansParentheses = nom.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim()
  const sansNombre = sansParentheses.replace(/^\d+\s*(x|pieces?|pcs)?\s*/i, '').trim()
  for (const variante of [nom, sansParentheses, sansNombre]) {
    if (variante) resultat.add(variante)
  }
  return [...resultat]
}

function distance(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  let precedent = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const courant = [i]
    for (let j = 1; j <= n; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1
      courant[j] = Math.min(precedent[j] + 1, courant[j - 1] + 1, precedent[j - 1] + cout)
    }
    precedent = courant
  }
  return precedent[n]
}

/** Ressemblance entre deux mots, de 0 à 1 (tolère une faute de transcription). */
function ressemblanceMot(a: string, b: string): number {
  if (a === b) return 1
  const longueur = Math.max(a.length, b.length)
  if (longueur < 4) return 0
  const d = distance(a, b)
  const tolerance = longueur >= 6 ? 2 : 1
  if (d > tolerance) return 0
  return 1 - d / longueur
}

/** Note de 0 à 1 : à quel point ce qui a été dit correspond à une façon de dire un plat. */
export function note(dit: string[], motsPlat: string[]): number {
  if (!dit.length || !motsPlat.length) return 0
  if (dit.join(' ') === motsPlat.join(' ')) return 1
  let trouves = 0
  for (const m of motsPlat) {
    let meilleur = 0
    for (const d of dit) meilleur = Math.max(meilleur, ressemblanceMot(d, m))
    // Un mot trouvé « presque » compte un peu moins qu'un mot exact.
    trouves += meilleur >= 0.7 ? meilleur : 0
  }
  const precision = trouves / motsPlat.length
  const rappel = trouves / dit.length
  if (precision === 0 || rappel === 0) return 0
  return (2 * precision * rappel) / (precision + rappel)
}

interface Candidat {
  plat: Plat
  note: number
}

/** Les meilleurs plats pour un texte dit, un seul résultat par plat, du meilleur au moins bon. */
export function classer(texte: string, menu: Menu): Candidat[] {
  const dit = mots(texte)
  const candidats: Candidat[] = []
  for (const plat of menu.plats) {
    if (!plat.actif) continue
    let meilleure = 0
    for (const forme of [...aliasParDefaut(plat.nom), ...plat.alias]) {
      meilleure = Math.max(meilleure, note(dit, cle(forme).split(' ').filter(Boolean)))
    }
    candidats.push({ plat, note: meilleure })
  }
  return candidats.sort((a, b) => b.note - a.note || a.plat.nom.localeCompare(b.plat.nom, 'fr'))
}

function suggestions(candidats: Candidat[], sauf: string | null): Suggestion[] {
  return candidats
    .filter((c) => c.plat.id !== sauf && c.note >= SEUIL_SUGGESTION)
    .slice(0, 3)
    .map((c) => ({ id: c.plat.id, nom: c.plat.nom }))
}

export function rapprocher(article: ArticleBrut, menu: Menu): LigneAnalysee {
  const candidats = classer(article.texte, menu)
  const [premier, second] = candidats
  const base = {
    quantite: article.quantite,
    texteDit: article.texte,
    remarque: article.remarque,
  }

  if (!premier || premier.note < SEUIL_INCERTAIN) {
    return {
      ...base,
      statut: 'inconnu',
      platId: null,
      nom: null,
      prixCents: null,
      suggestions: suggestions(candidats, null),
    }
  }

  const ecart = premier.note - (second?.note ?? 0)
  const sur = premier.note >= SEUIL_OK && ecart >= ECART_MIN
  return {
    ...base,
    statut: sur ? 'ok' : 'incertain',
    platId: premier.plat.id,
    nom: premier.plat.nom,
    prixCents: premier.plat.prixCents,
    suggestions: suggestions(candidats, premier.plat.id),
  }
}

export function rapprocherTout(articles: ArticleBrut[], menu: Menu): LigneAnalysee[] {
  return articles.map((a) => rapprocher(a, menu))
}
