// POST /api/impression?jeton=... : adresse interrogée par l'imprimante Epson (Server Direct Print).

import { memeSecret } from '../server/auth.js'
import { contexte, protegee } from '../server/contexte.js'
import { traiterRequeteImprimante } from '../server/sdp.js'

async function traiter(request: Request): Promise<Response> {
  const { config, stockage: ouvrir } = contexte()
  const jeton = new URL(request.url).searchParams.get('jeton')
  if (!memeSecret(jeton, config.jetonImprimante)) return new Response('Non autorisé', { status: 401 })

  const formulaire = new URLSearchParams(await request.text())
  const reponse = await traiterRequeteImprimante(ouvrir(), formulaire)
  return new Response(reponse.corps, {
    status: reponse.statut,
    headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

export const POST = protegee(traiter)
