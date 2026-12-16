import { describe, expect, it } from 'vitest'
import { construireBlocs, couper, fabriquerTicket, totalCents, versTexte, versXml, type DonneesTicket } from '../server/ticket.js'

const commande: DonneesTicket = {
  type: 'livraison',
  client: 'Sophie',
  heure: '19:30',
  adresse: '12 rue de la Paix, 83400 Hyères',
  telephone: '06 12 34 56 78',
  lignes: [
    { quantite: 3, nom: 'Maki saumon (6 pièces)', prixCents: 600, remarque: 'sans coriandre' },
    { quantite: 1, nom: 'Coca-Cola 33 cl', prixCents: 200, remarque: null },
  ],
}

describe('ticket', () => {
  it('calcule le total', () => {
    expect(totalCents(commande.lignes)).toBe(2000)
  })

  it('affiche livraison, heure, client, adresse, lignes, remarque et total', () => {
    const { apercu } = fabriquerTicket(commande, { colonnes: 48, sansAccents: false })
    expect(apercu).toContain('LIVRAISON')
    expect(apercu).toContain('Pour 19:30')
    expect(apercu).toContain('Sophie')
    expect(apercu).toContain('12 rue de la Paix')
    expect(apercu).toContain('3 x Maki saumon (6 pièces)')
    expect(apercu).toContain('18,00 €')
    expect(apercu).toContain('> sans coriandre')
    expect(apercu).toContain('20,00 €')
  })

  it('distingue clairement l’emporter, sans adresse', () => {
    const { apercu } = fabriquerTicket({ ...commande, type: 'emporter', adresse: null }, { colonnes: 48, sansAccents: false })
    expect(apercu).toContain('A EMPORTER')
    expect(apercu).not.toContain('Tel')
  })

  it('signale les informations manquantes plutôt que de les cacher', () => {
    const { apercu } = fabriquerTicket({ ...commande, heure: null, client: null }, { colonnes: 48, sansAccents: false })
    expect(apercu).toContain('Heure : ?')
    expect(apercu).toContain('Client : ?')
  })

  it('signale les articles sans prix', () => {
    const { apercu } = fabriquerTicket(
      { ...commande, lignes: [{ quantite: 1, nom: 'Plat du jour', prixCents: null, remarque: null }] },
      { colonnes: 48, sansAccents: false },
    )
    expect(apercu).toContain('articles sans prix')
  })

  it('ne dépasse jamais la largeur du papier', () => {
    for (const colonnes of [32, 42, 48]) {
      const longue = { ...commande, lignes: [{ quantite: 12, nom: 'Crevettes sautées à l’ail très très très longues', prixCents: 1250, remarque: 'une très longue remarque pour tester le retour à la ligne' }] }
      const blocs = construireBlocs(longue, colonnes)
      for (const bloc of blocs) {
        const largeur = bloc.taille === 2 ? Math.floor(colonnes / 2) : colonnes
        for (const ligne of bloc.texte.split('\n')) expect(ligne.length, `${colonnes} cols : « ${ligne} »`).toBeLessThanOrEqual(Math.max(largeur, colonnes))
      }
      for (const ligne of versTexte(blocs, colonnes).split('\n')) expect(ligne.length).toBeLessThanOrEqual(colonnes)
    }
  })

  it('produit du XML ePOS-Print valide, échappé, avec coupe du papier', () => {
    const piege = { ...commande, client: '<script>&"\'', lignes: [{ quantite: 1, nom: 'a<b', prixCents: 100, remarque: null }] }
    const xml = versXml(construireBlocs(piege, 48), { sansAccents: false })
    expect(xml.startsWith('<epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">')).toBe(true)
    expect(xml.endsWith('<cut type="feed"/></epos-print>')).toBe(true)
    expect(xml).not.toContain('<script>')
    expect(xml).toContain('&lt;script&gt;&amp;&quot;&apos;')
    expect(xml).toContain('a&lt;b')
  })

  it('peut retirer les accents pour une imprimante qui les affiche mal', () => {
    const { xml } = fabriquerTicket(commande, { colonnes: 48, sansAccents: true })
    expect(xml).toContain('Hyeres')
    expect(xml).not.toContain('Hyères')
  })

  it('coupe sans perdre de mots', () => {
    const lignes = couper('un deux trois quatre cinq', 10)
    expect(lignes.join(' ')).toBe('un deux trois quatre cinq')
    expect(lignes.every((l) => l.length <= 10)).toBe(true)
    expect(couper('abcdefghijklmnop', 5).join('')).toBe('abcdefghijklmnop')
  })
})
