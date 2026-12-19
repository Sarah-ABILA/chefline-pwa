import { describe, expect, it } from 'vitest'
import { commandeDeTest, ErreurCommande, schemaCommande, versDonneesTicket } from '../server/commande.js'
import { chargerMenu } from '../server/menu.js'
import { totalCents } from '../server/ticket.js'

const menu = chargerMenu()
const base = {
  type: 'emporter' as const,
  client: 'Sophie',
  adresse: null,
  telephone: null,
  heure: '19:30',
  lignes: [{ platId: 'nems-poulet', quantite: 2, remarque: null }],
}

describe('validation de la commande', () => {
  it('accepte une commande correcte', () => {
    expect(schemaCommande.safeParse(base).success).toBe(true)
  })

  it('exige une adresse pour une livraison', () => {
    expect(schemaCommande.safeParse({ ...base, type: 'livraison' }).success).toBe(false)
    expect(schemaCommande.safeParse({ ...base, type: 'livraison', adresse: '1 rue X' }).success).toBe(true)
  })

  it.each([
    ['sans ligne', { ...base, lignes: [] }],
    ['quantité nulle', { ...base, lignes: [{ platId: 'nems-poulet', quantite: 0, remarque: null }] }],
    ['quantité énorme', { ...base, lignes: [{ platId: 'nems-poulet', quantite: 5000, remarque: null }] }],
    ['ligne vide', { ...base, lignes: [{ platId: null, nomLibre: '  ', quantite: 1 }] }],
    ['heure invalide', { ...base, heure: '25:00' }],
    ['type inconnu', { ...base, type: 'drone' }],
    ['trop de lignes', { ...base, lignes: Array.from({ length: 41 }, () => base.lignes[0]) }],
  ])('refuse : %s', (_nom, commande) => {
    expect(schemaCommande.safeParse(commande).success).toBe(false)
  })
})

describe('fabrication des données du ticket', () => {
  it('lit les prix dans le menu, jamais dans la requête', () => {
    const piratee = { ...base, lignes: [{ platId: 'nems-poulet', quantite: 2, remarque: null, prixCents: 1 }] }
    const analyse = schemaCommande.parse(piratee)
    const donnees = versDonneesTicket(analyse, menu)
    expect(donnees.lignes[0].prixCents).toBe(550)
    expect(totalCents(donnees.lignes)).toBe(1100)
  })

  it('refuse un plat inconnu ou retiré de la carte', () => {
    const inconnu = schemaCommande.parse({ ...base, lignes: [{ platId: 'pizza', quantite: 1 }] })
    expect(() => versDonneesTicket(inconnu, menu)).toThrow(ErreurCommande)
    const retire = schemaCommande.parse({ ...base, lignes: [{ platId: 'the-glace', quantite: 1 }] })
    expect(() => versDonneesTicket(retire, menu)).toThrow(ErreurCommande)
  })

  it('garde les articles saisis à la main, sans prix', () => {
    const libre = schemaCommande.parse({ ...base, lignes: [{ platId: null, nomLibre: 'Plat du jour', quantite: 1 }] })
    const donnees = versDonneesTicket(libre, menu)
    expect(donnees.lignes[0]).toMatchObject({ nom: 'Plat du jour', prixCents: null })
    expect(totalCents(donnees.lignes)).toBe(0)
  })

  it('nettoie les textes venant du téléphone', () => {
    const sale = schemaCommande.parse({ ...base, client: 'So\u0000phie\n\n', lignes: [{ platId: 'nems-poulet', quantite: 1, remarque: 'sans\u0007 coriandre' }] })
    const donnees = versDonneesTicket(sale, menu)
    expect(donnees.client).toBe('So phie')
    expect(donnees.lignes[0].remarque).toBe('sans coriandre')
  })

  it('le ticket de test est valide', () => {
    expect(schemaCommande.safeParse(commandeDeTest()).success).toBe(true)
  })
})
