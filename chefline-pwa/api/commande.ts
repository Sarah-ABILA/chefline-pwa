// POST /api/commande : reçoit l'enregistrement audio, renvoie la commande comprise (rien n'est imprimé).

import { codeAccesValide } from '../server/auth.js'
import { contexte, erreur, json, protegee } from '../server/contexte.js'
import { ErreurService, extraire, transcrire } from '../server/extraction.js'
import { autoriser } from '../server/limite.js'
import { rapprocherTout } from '../server/matcher.js'
import { chargerMenu } from '../server/menu.js'
import type { CommandeAnalysee } from '../server/types.js'

const TAILLE_MAX = 4 * 1024 * 1024 // la limite de Vercel est de 4,5 Mo
const TAILLE_MIN = 1500 // en dessous, l'enregistrement est vide

async function traiter(request: Request): Promise<Response> {
  const { config, stockage: ouvrir } = contexte()
  if (!codeAccesValide(request, config.codeAcces)) return erreur('Code d’accès incorrect.', 401)
  if (!config.groqKey || !config.anthropicKey) return erreur('Le service n’est pas encore configuré.', 503)
  if (!(await autoriser(ouvrir(), 'commande', 20, 60))) return erreur('Trop de demandes, réessayez dans une minute.', 429)

  const mime = (request.headers.get('content-type') ?? 'audio/webm').split(';')[0].trim()
  if (!mime.startsWith('audio/') && mime !== 'video/webm') return erreur('Format audio attendu.', 415)

  const audio = new Uint8Array(await request.arrayBuffer())
  if (audio.length < TAILLE_MIN) return erreur('Enregistrement vide ou trop court.', 400)
  if (audio.length > TAILLE_MAX) return erreur('Enregistrement trop long.', 413)

  const menu = chargerMenu()
  const deps = { fetch, groqKey: config.groqKey, anthropicKey: config.anthropicKey, modele: config.anthropicModel }
  try {
    const transcription = await transcrire(audio, mime, menu, deps)
    if (!transcription) return erreur('Je n’ai rien entendu. Réessayez en parlant plus près du micro.', 422)
    const brute = await extraire(transcription, deps)
    const reponse: CommandeAnalysee = {
      transcription,
      client: brute.client,
      type: brute.type,
      adresse: brute.adresse,
      telephone: brute.telephone,
      heure: brute.heure,
      lignes: rapprocherTout(brute.articles, menu),
      menuExemple: menu.exemple,
    }
    return json(reponse)
  } catch (e) {
    if (e instanceof ErreurService) {
      console.error(`Erreur ${e.service} : HTTP ${e.statut}`)
      return erreur(e.message, 502)
    }
    console.error('Erreur inattendue dans /api/commande')
    return erreur('Une erreur est survenue.', 500)
  }
}

export const POST = protegee(traiter)
