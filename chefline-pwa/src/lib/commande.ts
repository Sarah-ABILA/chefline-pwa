import type { CommandeAnalysee, CommandeEditable, LigneEditable, PlatMenu } from '@/types'
import type { CommandeEnvoyee } from '@/lib/api'

let compteur = 0
export const nouvelleCle = () => `ligne-${++compteur}`

export function versEditable(analyse: CommandeAnalysee): CommandeEditable {
  return {
    type: analyse.type,
    client: analyse.client ?? '',
    adresse: analyse.adresse ?? '',
    telephone: analyse.telephone ?? '',
    heure: analyse.heure ?? '',
    lignes: analyse.lignes.map((l) => ({
      cle: nouvelleCle(),
      quantite: l.quantite,
      platId: l.platId,
      nomLibre: null,
      remarque: l.remarque ?? '',
      texteDit: l.texteDit,
      statut: l.statut,
    })),
  }
}

export function ligneVide(): LigneEditable {
  return { cle: nouvelleCle(), quantite: 1, platId: null, nomLibre: null, remarque: '', texteDit: '', statut: 'manuel' }
}

export function ligneResolue(l: LigneEditable): boolean {
  return Boolean(l.platId) || Boolean(l.nomLibre?.trim())
}

/** Une ligne dont l'IA n'est pas sûre doit être confirmée par une personne avant l'impression. */
export function ligneAConfirmer(l: LigneEditable): boolean {
  return l.statut === 'incertain' && ligneResolue(l)
}

/** Ce qui empêche d'envoyer la commande, en français. Vide = on peut envoyer. */
export function problemes(c: CommandeEditable): string[] {
  const liste: string[] = []
  if (!c.type) liste.push('Choisissez emporter ou livraison.')
  if (c.type === 'livraison' && !c.adresse.trim()) liste.push('Il manque l’adresse de livraison.')
  if (!c.lignes.length) liste.push('La commande est vide.')
  const aChoisir = c.lignes.filter((l) => !ligneResolue(l)).length
  if (aChoisir) liste.push(aChoisir === 1 ? 'Un article est à choisir dans la carte.' : `${aChoisir} articles sont à choisir dans la carte.`)
  const aConfirmer = c.lignes.filter(ligneAConfirmer).length
  if (aConfirmer) liste.push(aConfirmer === 1 ? 'Un article est à vérifier : touchez « C’est bon » ou changez le plat.' : `${aConfirmer} articles sont à vérifier : touchez « C’est bon » ou changez le plat.`)
  return liste
}

export function totalAffiche(c: CommandeEditable, plats: PlatMenu[]): { cents: number; sansPrix: boolean } {
  let cents = 0
  let sansPrix = false
  for (const l of c.lignes) {
    const plat = plats.find((p) => p.id === l.platId)
    if (plat) cents += plat.prixCents * l.quantite
    else if (ligneResolue(l)) sansPrix = true
  }
  return { cents, sansPrix }
}

export function versEnvoi(c: CommandeEditable): CommandeEnvoyee {
  return {
    type: c.type ?? 'emporter',
    client: c.client.trim() || null,
    adresse: c.type === 'livraison' ? c.adresse.trim() || null : null,
    telephone: c.type === 'livraison' ? c.telephone.trim() || null : null,
    heure: /^\d{2}:\d{2}$/.test(c.heure) ? c.heure : null,
    lignes: c.lignes.map((l) => ({
      platId: l.platId,
      nomLibre: l.platId ? null : l.nomLibre?.trim() || null,
      quantite: l.quantite,
      remarque: l.remarque.trim() || null,
    })),
  }
}

export const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
