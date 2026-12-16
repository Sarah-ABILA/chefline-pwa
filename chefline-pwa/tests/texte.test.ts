import { describe, expect, it } from 'vitest'
import { cle, echapperXml, formaterPrix, mots, nettoyer, sansAccents, simplifier } from '../server/texte.js'

describe('texte', () => {
  it('simplifie accents, majuscules et ponctuation', () => {
    expect(simplifier('  Samoussa-Légumes (2 pièces) ! ')).toBe('samoussa legumes 2 pieces')
    expect(simplifier('Œuf')).toBe('oeuf')
  })

  it('ignore les petits mots et met au singulier', () => {
    expect(mots('les makis au saumon')).toEqual(['maki', 'saumon'])
    expect(cle('Nems de poulet')).toBe('nem poulet')
  })

  it('nettoie les caractères de contrôle et limite la longueur', () => {
    expect(nettoyer('a\u0000b\u0007c\n\nd')).toBe('a b c d')
    expect(nettoyer('x'.repeat(500), 50)).toHaveLength(50)
  })

  it('échappe le XML', () => {
    expect(echapperXml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;')
  })

  it('formate les prix en euros avec une virgule', () => {
    expect(formaterPrix(1050)).toBe('10,50 €')
    expect(formaterPrix(5)).toBe('0,05 €')
  })

  it('retire les accents pour l’imprimante', () => {
    expect(sansAccents('Éloïse à l’œuvre')).toBe('Eloise a l’oeuvre')
  })
})
