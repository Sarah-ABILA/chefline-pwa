// Mise en page du ticket de cuisine. Une seule description (des « blocs »), deux rendus :
// du texte brut pour l'aperçu à l'écran, et du XML ePOS-Print pour l'imprimante Epson.

import { echapperXml, formaterPrix, sansAccents } from './texte.js'
import type { TypeCommande } from './types.js'

export interface LigneTicket {
  quantite: number
  nom: string
  /** Prix unitaire en centimes, ou null pour un article saisi à la main sans prix. */
  prixCents: number | null
  remarque: string | null
}

export interface DonneesTicket {
  type: TypeCommande
  client: string | null
  heure: string | null
  adresse: string | null
  telephone: string | null
  lignes: LigneTicket[]
  /** Ticket de test : imprimé tel quel pour régler l'imprimante. */
  test?: boolean
  menuExemple?: boolean
}

export interface Bloc {
  texte: string
  taille?: 1 | 2
  gras?: boolean
  inverse?: boolean
  alignement?: 'gauche' | 'centre'
}

export function totalCents(lignes: LigneTicket[]): number {
  return lignes.reduce((somme, l) => somme + (l.prixCents === null ? 0 : l.prixCents * l.quantite), 0)
}

/** Coupe un texte en lignes de `largeur` caractères au plus, sans couper les mots si possible. */
export function couper(texte: string, largeur: number): string[] {
  const resultat: string[] = []
  let ligne = ''
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    let reste = mot
    while (reste.length > largeur) {
      if (ligne) { resultat.push(ligne); ligne = '' }
      resultat.push(reste.slice(0, largeur))
      reste = reste.slice(largeur)
    }
    if (!ligne) ligne = reste
    else if (ligne.length + 1 + reste.length <= largeur) ligne += ` ${reste}`
    else { resultat.push(ligne); ligne = reste }
  }
  if (ligne) resultat.push(ligne)
  return resultat
}

function gaucheDroite(gauche: string, droite: string, largeur: number): string[] {
  const place = largeur - droite.length - 1
  const morceaux = couper(gauche, Math.max(place, 8))
  return morceaux.map((m, i) => (i === morceaux.length - 1 ? `${m.padEnd(largeur - droite.length)}${droite}` : m))
}

export function construireBlocs(d: DonneesTicket, colonnes: number): Bloc[] {
  const blocs: Bloc[] = []
  const trait = '-'.repeat(colonnes)
  const grandes = Math.floor(colonnes / 2)

  if (d.test) blocs.push({ texte: 'TICKET DE TEST', gras: true, alignement: 'centre' })
  if (d.menuExemple) blocs.push({ texte: "MENU D'EXEMPLE", gras: true, alignement: 'centre' })

  blocs.push({
    texte: d.type === 'livraison' ? 'LIVRAISON' : 'A EMPORTER',
    taille: 2, gras: true, inverse: true, alignement: 'centre',
  })
  blocs.push({ texte: d.heure ? `Pour ${d.heure}` : 'Heure : ?', taille: 2, gras: true, alignement: 'centre' })
  blocs.push({ texte: d.client ? d.client : 'Client : ?', taille: 2, alignement: 'centre' })
  if (d.type === 'livraison') {
    blocs.push({ texte: trait })
    for (const l of couper(d.adresse ?? 'Adresse : ?', colonnes)) blocs.push({ texte: l, gras: true })
    if (d.telephone) blocs.push({ texte: `Tel : ${d.telephone}` })
  }
  blocs.push({ texte: trait })

  for (const l of d.lignes) {
    const prix = l.prixCents === null ? '?' : formaterPrix(l.prixCents * l.quantite)
    for (const ligne of gaucheDroite(`${l.quantite} x ${l.nom}`, prix, colonnes)) {
      blocs.push({ texte: ligne, gras: true })
    }
    if (l.remarque) {
      for (const ligne of couper(`> ${l.remarque}`, colonnes - 3)) blocs.push({ texte: `   ${ligne}` })
    }
  }

  blocs.push({ texte: trait })
  const total = formaterPrix(totalCents(d.lignes))
  const libelle = 'TOTAL'
  const largeurGrande = Math.max(grandes, libelle.length + total.length + 1)
  blocs.push({ texte: libelle.padEnd(largeurGrande - total.length) + total, taille: 2, gras: true })
  if (d.lignes.some((l) => l.prixCents === null)) {
    blocs.push({ texte: '(+ articles sans prix)', alignement: 'centre' })
  }
  return blocs
}

export function versTexte(blocs: Bloc[], colonnes: number): string {
  return blocs
    .map((b) => {
      const largeur = b.taille === 2 ? Math.floor(colonnes / 2) : colonnes
      if (b.alignement === 'centre') {
        const marge = Math.max(0, Math.floor((largeur - b.texte.length) / 2))
        return ' '.repeat(marge) + b.texte
      }
      return b.texte
    })
    .join('\n')
}

export function versXml(blocs: Bloc[], options: { sansAccents: boolean }): string {
  const sortie: string[] = ['<epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">']
  sortie.push('<text lang="en" smooth="true"/>')
  for (const b of blocs) {
    const taille = b.taille === 2 ? 2 : 1
    sortie.push(
      `<text align="${b.alignement === 'centre' ? 'center' : 'left'}" width="${taille}" height="${taille}" em="${b.gras ? 'true' : 'false'}" reverse="${b.inverse ? 'true' : 'false'}"/>`,
    )
    const texte = options.sansAccents ? sansAccents(b.texte) : b.texte
    sortie.push(`<text>${echapperXml(texte)}&#10;</text>`)
  }
  sortie.push('<feed line="3"/>', '<cut type="feed"/>', '</epos-print>')
  return sortie.join('')
}

export function fabriquerTicket(
  d: DonneesTicket,
  options: { colonnes: number; sansAccents: boolean },
): { apercu: string; xml: string } {
  const blocs = construireBlocs(d, options.colonnes)
  return { apercu: versTexte(blocs, options.colonnes), xml: versXml(blocs, { sansAccents: options.sansAccents }) }
}
