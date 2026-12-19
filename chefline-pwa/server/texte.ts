// Outils de texte : nettoyage, normalisation pour le rapprochement, échappement.

const MOTS_VIDES = new Set([
  'de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'au', 'aux', 'a', 'et', 'avec', 'un', 'une', 'en', 'sur',
])

// Caractères de contrôle (sauf retour à la ligne et tabulation) : jamais utiles dans une commande.
// eslint-disable-next-line no-control-regex
const CONTROLES = /[\u0000-\u0008\u000B-\u001F\u007F]/g

/** Nettoie un texte venant de l'extérieur (voix, formulaire) avant de le stocker ou l'imprimer. */
export function nettoyer(texte: string, max = 200): string {
  return texte.replace(CONTROLES, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

/** Minuscules, sans accents ni ponctuation, espaces simples. */
export function simplifier(texte: string): string {
  return texte
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function singulier(mot: string): string {
  if (mot.length > 3 && (mot.endsWith('s') || mot.endsWith('x'))) return mot.slice(0, -1)
  return mot
}

/** Mots utiles d'un texte, au singulier, sans petits mots (« de », « du », « au »…). */
export function mots(texte: string): string[] {
  return simplifier(texte)
    .split(' ')
    .filter((m) => m && !MOTS_VIDES.has(m))
    .map(singulier)
}

/** Forme canonique utilisée pour comparer : mots utiles au singulier, séparés par un espace. */
export function cle(texte: string): string {
  return mots(texte).join(' ')
}

/** Échappe un texte pour l'inclure dans du XML (ticket ePOS-Print). */
export function echapperXml(texte: string): string {
  return texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Retire les accents (option de secours si l'imprimante affiche mal les caractères). */
export function sansAccents(texte: string): string {
  return texte
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

export function formaterPrix(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`
}
