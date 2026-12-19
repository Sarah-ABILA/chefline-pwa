// GET /api/menu : la carte, pour choisir un plat à la main quand l'IA hésite.

import { codeAccesValide } from '../server/auth.js'
import { contexte, erreur, json } from '../server/contexte.js'
import { chargerMenu } from '../server/menu.js'

export function GET(request: Request): Response {
  const { config } = contexte()
  if (!codeAccesValide(request, config.codeAcces)) return erreur('Code d’accès incorrect.', 401)
  const menu = chargerMenu()
  return json({
    exemple: menu.exemple,
    plats: menu.plats
      .filter((p) => p.actif)
      .map((p) => ({ id: p.id, nom: p.nom, categorie: p.categorie, prixCents: p.prixCents })),
  })
}
