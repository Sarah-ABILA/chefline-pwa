import { describe, expect, it } from 'vitest'
import { aliasParDefaut, rapprocher } from '../server/matcher.js'
import { chargerMenu, validerMenu } from '../server/menu.js'
import type { ArticleBrut } from '../server/types.js'

const menu = chargerMenu()
const dire = (texte: string, quantite = 1): ArticleBrut => ({ texte, quantite, remarque: null })

describe('menu d’exemple', () => {
  it('est cohérent', () => {
    expect(validerMenu(menu)).toEqual([])
  })
})

describe('rapprochement des plats', () => {
  it.each([
    ['maki saumon', 'maki-saumon'],
    ['makis saumon', 'maki-saumon'],
    ['des makis au saumon', 'maki-saumon'],
    ['saumon maki', 'maki-saumon'],
    ['maki thon', 'maki-thon'],
    ['nems poulet', 'nems-poulet'],
    ['nems', 'nems-poulet'],
    ['samoussa', 'samoussa-legumes'],
    ['samosa légumes', 'samoussa-legumes'],
    ['gyoza', 'gyoza-porc'],
    ['riz cantonais', 'riz-cantonais'],
    ['coca', 'coca-cola'],
    ['california saumon avocat', 'california-saumon-avocat'],
    ['california saumon', 'california-saumon-avocat'],
  ])('« %s » -> %s', (dit, attendu) => {
    const ligne = rapprocher(dire(dit), menu)
    expect(ligne.platId).toBe(attendu)
    expect(ligne.statut).toBe('ok')
  })

  it('garde la quantité et la remarque', () => {
    const ligne = rapprocher({ texte: 'nems poulet', quantite: 3, remarque: 'sans coriandre' }, menu)
    expect(ligne.quantite).toBe(3)
    expect(ligne.remarque).toBe('sans coriandre')
    expect(ligne.prixCents).toBe(550)
  })

  it('tolère une faute de transcription', () => {
    const ligne = rapprocher(dire('maki saumont'), menu)
    expect(ligne.platId).toBe('maki-saumon')
  })

  it('reste prudent quand deux plats se ressemblent', () => {
    const ligne = rapprocher(dire('maki'), menu)
    expect(ligne.statut).not.toBe('ok')
    expect(ligne.suggestions.length).toBeGreaterThan(0)
  })

  it('refuse d’inventer un plat inconnu', () => {
    const ligne = rapprocher(dire('pizza quatre fromages'), menu)
    expect(ligne.statut).toBe('inconnu')
    expect(ligne.platId).toBeNull()
    expect(ligne.prixCents).toBeNull()
  })

  it('ne propose jamais un plat retiré de la carte', () => {
    const ligne = rapprocher(dire('thé glacé pêche'), menu)
    expect(ligne.platId).not.toBe('the-glace')
    expect(ligne.suggestions.map((s) => s.id)).not.toContain('the-glace')
  })

  it('déduit des façons de dire à partir du nom', () => {
    expect(aliasParDefaut('Maki saumon (6 pièces)')).toContain('Maki saumon')
    expect(aliasParDefaut('6 Nems poulet')).toContain('Nems poulet')
  })
})
