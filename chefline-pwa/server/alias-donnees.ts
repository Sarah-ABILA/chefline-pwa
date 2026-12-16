// Façons de dire les plats, en plus de celles déduites automatiquement du nom.
// Clé : identifiant du plat. À compléter avec Dan, d'après ce que les clients disent vraiment.
// Ce fichier n'est jamais écrasé par l'import du menu.
export const aliasDonnees: Record<string, string[]> = {
  'maki-saumon': ['maki au saumon', 'makis saumon'],
  'california-saumon-avocat': ['california saumon', 'california roll saumon'],
  'nems-poulet': ['nems', 'nem au poulet'],
  'samoussa-legumes': ['samoussa', 'samossa legumes', 'samosa legumes'],
  'gyoza-porc': ['gyoza', 'ravioli porc', 'raviolis grilles porc'],
  'riz-cantonais': ['riz'],
  'nouilles-sautees-poulet': ['nouilles poulet', 'nouilles sautees au poulet'],
  'poulet-teriyaki': ['teriyaki', 'poulet au teriyaki'],
  'coca-cola': ['coca', 'cola', 'coca cola'],
  'eau-minerale': ['eau', 'bouteille d eau'],
}
