import { describe, expect, it } from 'vitest'
import { ligneVide, nouvelleCle, problemes, totalAffiche, versEditable, versEnvoi } from '../src/lib/commande'
import type { CommandeAnalysee, PlatMenu } from '../src/types'

const plats: PlatMenu[] = [
  { id: 'nems-poulet', nom: 'Nems poulet', categorie: 'Entrées', prixCents: 550 },
  { id: 'coca-cola', nom: 'Coca-Cola', categorie: 'Boissons', prixCents: 200 },
]

const analyse: CommandeAnalysee = {
  transcription: 'Sophie, deux nems, un truc, à emporter pour 19h30',
  client: 'Sophie',
  type: 'emporter',
  adresse: null,
  telephone: null,
  heure: '19:30',
  menuExemple: false,
  lignes: [
    { quantite: 2, texteDit: 'nems', remarque: null, statut: 'ok', platId: 'nems-poulet', nom: 'Nems poulet', prixCents: 550, suggestions: [] },
    { quantite: 1, texteDit: 'un truc', remarque: null, statut: 'inconnu', platId: null, nom: null, prixCents: null, suggestions: [] },
  ],
}

describe('écran de confirmation : logique', () => {
  it('bloque l’envoi tant qu’un article n’est pas choisi', () => {
    const c = versEditable(analyse)
    expect(problemes(c)).toContain('Un article est à choisir dans la carte.')
    c.lignes[1].platId = 'coca-cola'
    expect(problemes(c)).toEqual([])
  })

  it('bloque l’envoi tant qu’une ligne incertaine n’est pas confirmée par une personne', () => {
    const c = versEditable({
      ...analyse,
      lignes: [{ quantite: 1, texteDit: 'maki', remarque: null, statut: 'incertain', platId: 'nems-poulet', nom: 'Nems poulet', prixCents: 550, suggestions: [] }],
    })
    expect(problemes(c)[0]).toContain('à vérifier')
    c.lignes[0].statut = 'ok' // la personne touche « C'est bon »
    expect(problemes(c)).toEqual([])
  })

  it('accepte un article libre sans prix', () => {
    const c = versEditable(analyse)
    c.lignes[1].nomLibre = 'Plat du jour'
    expect(problemes(c)).toEqual([])
    expect(totalAffiche(c, plats)).toEqual({ cents: 1100, sansPrix: true })
  })

  it('exige une adresse pour une livraison et un type choisi', () => {
    const c = versEditable({ ...analyse, lignes: [analyse.lignes[0]] })
    c.type = 'livraison'
    expect(problemes(c)).toContain('Il manque l’adresse de livraison.')
    c.type = null
    expect(problemes(c)).toContain('Choisissez emporter ou livraison.')
  })

  it('refuse une commande vide', () => {
    const c = versEditable({ ...analyse, lignes: [] })
    expect(problemes(c)).toContain('La commande est vide.')
  })

  it('calcule le total affiché à partir de la carte', () => {
    const c = versEditable({ ...analyse, lignes: [analyse.lignes[0]] })
    c.lignes.push({ ...ligneVide(), platId: 'coca-cola', quantite: 3 })
    expect(totalAffiche(c, plats)).toEqual({ cents: 1700, sansPrix: false })
  })

  it('n’envoie jamais de prix, et vide l’adresse d’une commande à emporter', () => {
    const c = versEditable(analyse)
    c.lignes[1].platId = 'coca-cola'
    c.adresse = 'ancienne adresse'
    const envoi = versEnvoi(c)
    expect(JSON.stringify(envoi)).not.toContain('prix')
    expect(envoi.adresse).toBeNull()
    expect(envoi.heure).toBe('19:30')
    expect(envoi.lignes?.[0]).toEqual({ platId: 'nems-poulet', nomLibre: null, quantite: 2, remarque: null })
  })

  it('donne des clés uniques aux lignes', () => {
    expect(nouvelleCle()).not.toBe(nouvelleCle())
  })
})
