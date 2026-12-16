// Validation d'une commande confirmée par le restaurateur, puis fabrication du ticket.
// Les prix ne viennent JAMAIS du téléphone : ils sont relus dans le menu côté serveur.

import { z } from 'zod'
import { trouverPlat } from './menu.js'
import { nettoyer } from './texte.js'
import type { DonneesTicket, LigneTicket } from './ticket.js'
import type { Menu } from './types.js'

const heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const ligne = z
  .object({
    platId: z.string().max(80).nullable(),
    nomLibre: z.string().max(80).nullable().optional(),
    quantite: z.number().int().min(1).max(50),
    remarque: z.string().max(120).nullable().optional(),
  })
  .refine((l) => l.platId || (l.nomLibre && l.nomLibre.trim()), { message: 'Chaque ligne doit être un plat ou un texte libre.' })

export const schemaCommande = z
  .object({
    test: z.boolean().optional(),
    type: z.enum(['emporter', 'livraison']),
    client: z.string().max(60).nullable(),
    adresse: z.string().max(160).nullable(),
    telephone: z.string().max(30).nullable(),
    heure: heure.nullable(),
    lignes: z.array(ligne).min(1).max(40),
  })
  .refine((c) => c.type !== 'livraison' || (c.adresse && c.adresse.trim()), {
    message: 'Une livraison demande une adresse.',
    path: ['adresse'],
  })

export type CommandeConfirmee = z.infer<typeof schemaCommande>

export class ErreurCommande extends Error {}

export function versDonneesTicket(c: CommandeConfirmee, menu: Menu): DonneesTicket {
  const lignes: LigneTicket[] = c.lignes.map((l) => {
    const remarque = l.remarque ? nettoyer(l.remarque, 120) || null : null
    if (l.platId) {
      const plat = trouverPlat(menu, l.platId)
      if (!plat || !plat.actif) throw new ErreurCommande(`Plat inconnu ou retiré de la carte : ${l.platId}`)
      return { quantite: l.quantite, nom: plat.nom, prixCents: plat.prixCents, remarque }
    }
    return { quantite: l.quantite, nom: nettoyer(l.nomLibre ?? '', 80), prixCents: null, remarque }
  })
  return {
    type: c.type,
    client: c.client ? nettoyer(c.client, 60) || null : null,
    heure: c.heure,
    adresse: c.adresse ? nettoyer(c.adresse, 160) || null : null,
    telephone: c.telephone ? nettoyer(c.telephone, 30) || null : null,
    lignes,
    test: c.test,
    menuExemple: menu.exemple,
  }
}

/** Ticket de test pour régler l'imprimante : accents, prix, longs noms, remarque. */
export function commandeDeTest(): CommandeConfirmee {
  return {
    test: true,
    type: 'livraison',
    client: 'Test Éloïse',
    adresse: '12 rue de la Paix, 83400 Hyères',
    telephone: '06 00 00 00 00',
    heure: '19:30',
    lignes: [{ platId: null, nomLibre: 'Crevettes sautées à l’ail — très long nom pour tester le retour à la ligne', quantite: 2, remarque: 'sans coriandre, bien cuit' }],
  }
}
