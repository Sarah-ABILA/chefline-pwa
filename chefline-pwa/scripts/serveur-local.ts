// Serveur de développement : fait tourner les fonctions api/ sur ton ordinateur (http://localhost:3001),
// pendant que `npm run dev` sert l'application. Vite relaie les appels /api vers ce serveur.
//
//   npm run dev:api              -> utilise tes vraies clés (fichier .env.local)
//   npm run dev:api -- --simule  -> remplace Groq et Claude par des réponses factices : aucune clé,
//                                   aucun coût, pratique pour voir l'écran de confirmation.

import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

try {
  for (const ligne of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(ligne)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {
  /* pas de .env.local : on utilise l'environnement tel quel */
}

const simule = process.argv.includes('--simule')
if (simule) {
  process.env.CHEFLINE_CODE ||= 'demo'
  process.env.PRINTER_TOKEN ||= 'demo-imprimante'
  process.env.GROQ_API_KEY ||= 'simule'
  process.env.ANTHROPIC_API_KEY ||= 'simule'
  process.env.ALLOW_SAMPLE_MENU ||= '1'
  const vraiFetch = globalThis.fetch
  globalThis.fetch = (async (entree: string | URL | Request, init?: RequestInit) => {
    const adresse = String(entree instanceof Request ? entree.url : entree)
    if (adresse.includes('api.groq.com')) {
      return Response.json({ text: 'Sophie, trois makis saumon, deux nems, un truc bizarre, livraison au 12 rue de la Paix, pour sept heures et demie' })
    }
    if (adresse.includes('api.anthropic.com')) {
      return Response.json({
        content: [{ type: 'text', text: JSON.stringify({
          client: 'Sophie', type: 'livraison', adresse: '12 rue de la Paix', telephone: null, heure: '19:30',
          articles: [
            { texte: 'makis saumon', quantite: 3, remarque: 'sans coriandre' },
            { texte: 'nems', quantite: 2, remarque: null },
            { texte: 'maki', quantite: 1, remarque: null },
            { texte: 'un truc bizarre', quantite: 1, remarque: null },
          ],
        }) }],
      })
    }
    return vraiFetch(entree, init)
  }) as typeof fetch
  console.log('Mode simulé : code d’accès « demo », aucun appel aux vrais services.')
}

const routes: Record<string, () => Promise<Record<string, (r: Request) => Response | Promise<Response>>>> = {
  '/api/commande': () => import('../api/commande.js'),
  '/api/envoyer': () => import('../api/envoyer.js'),
  '/api/impression': () => import('../api/impression.js'),
  '/api/menu': () => import('../api/menu.js'),
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost:3001')
  const charger = routes[url.pathname]
  if (!charger) { res.writeHead(404).end('Introuvable'); return }
  const morceaux: Buffer[] = []
  for await (const m of req) morceaux.push(m as Buffer)
  const corps = Buffer.concat(morceaux)
  const methode = req.method ?? 'GET'
  const requete = new Request(url, {
    method: methode,
    headers: req.headers as Record<string, string>,
    body: methode === 'GET' || methode === 'HEAD' ? undefined : corps,
  })
  const handler = (await charger())[methode]
  if (!handler) { res.writeHead(405).end('Méthode non permise'); return }
  const reponse = await handler(requete)
  res.writeHead(reponse.status, Object.fromEntries(reponse.headers))
  res.end(Buffer.from(await reponse.arrayBuffer()))
}).listen(3001, () => console.log('API locale sur http://localhost:3001'))
