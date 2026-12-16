// POST /api/envoyer : commande confirmée -> ticket mis en file pour l'imprimante.

import { codeAccesValide } from '../server/auth.js'
import { commandeDeTest, ErreurCommande, schemaCommande, versDonneesTicket } from '../server/commande.js'
import { contexte, erreur, json, protegee } from '../server/contexte.js'
import { ajouter } from '../server/file.js'
import { autoriser } from '../server/limite.js'
import { chargerMenu } from '../server/menu.js'
import { fabriquerTicket } from '../server/ticket.js'

async function traiter(request: Request): Promise<Response> {
  const { config, stockage: ouvrir } = contexte()
  if (!codeAccesValide(request, config.codeAcces)) return erreur('Code d’accès incorrect.', 401)
  if (!(await autoriser(ouvrir(), 'envoyer', 30, 60))) return erreur('Trop de demandes, réessayez dans une minute.', 429)

  const menu = chargerMenu()
  let corps: unknown
  try {
    corps = await request.json()
  } catch {
    return erreur('Commande illisible.', 400)
  }

  const brut = corps as { test?: unknown }
  const entree = brut?.test === true ? commandeDeTest() : corps
  const analyse = schemaCommande.safeParse(entree)
  if (!analyse.success) {
    return erreur(analyse.error.issues[0]?.message ?? 'Commande invalide.', 400)
  }
  // Un menu d'exemple a de faux prix : on n'imprime de vrais tickets qu'avec le vrai menu.
  if (menu.exemple && !config.autoriserMenuExemple && !analyse.data.test) {
    return erreur('Le vrai menu du restaurant n’est pas encore installé.', 503)
  }

  try {
    const donnees = versDonneesTicket(analyse.data, menu)
    const { apercu, xml } = fabriquerTicket(donnees, { colonnes: config.colonnesTicket, sansAccents: config.ticketSansAccents })
    const ticket = await ajouter(ouvrir(), { apercu, xml })
    return json({ id: ticket.id, apercu })
  } catch (e) {
    if (e instanceof ErreurCommande) return erreur(e.message, 400)
    console.error('Erreur inattendue dans /api/envoyer')
    return erreur('Une erreur est survenue.', 500)
  }
}

export const POST = protegee(traiter)
