import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as commande } from '../api/commande.js'
import { POST as envoyer } from '../api/envoyer.js'
import { GET as menu } from '../api/menu.js'
import { POST as impression } from '../api/impression.js'
import { viderStockageMemoire } from '../server/contexte.js'

const CODE = 'code-de-dan-1234'
const JETON = 'jeton-imprimante-5678'

beforeEach(() => {
  viderStockageMemoire()
  vi.stubEnv('CHEFLINE_CODE', CODE)
  vi.stubEnv('PRINTER_TOKEN', JETON)
  vi.stubEnv('GROQ_API_KEY', 'gsk-test')
  vi.stubEnv('ANTHROPIC_API_KEY', 'sk-test')
  vi.stubEnv('VERCEL', '')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const avecCode = { 'x-chefline-code': CODE, 'content-type': 'application/json' }
const post = (url: string, corps: BodyInit, headers: Record<string, string>) =>
  new Request(`https://chefline.test${url}`, { method: 'POST', headers, body: corps })

const commandeValide = {
  type: 'emporter',
  client: 'Sophie',
  adresse: null,
  telephone: null,
  heure: '19:30',
  lignes: [{ platId: 'nems-poulet', quantite: 2, remarque: 'sans coriandre' }],
}

describe('contrôle d’accès', () => {
  it('refuse sans code ou avec un mauvais code', async () => {
    expect((await menu(new Request('https://chefline.test/api/menu'))).status).toBe(401)
    expect((await menu(new Request('https://chefline.test/api/menu', { headers: { 'x-chefline-code': 'faux' } }))).status).toBe(401)
    expect((await envoyer(post('/api/envoyer', '{}', { 'content-type': 'application/json' }))).status).toBe(401)
    expect((await commande(post('/api/commande', new Uint8Array(3000), { 'content-type': 'audio/webm' }))).status).toBe(401)
  })

  it('refuse tout quand aucun code n’est configuré (jamais « ouvert par oubli »)', async () => {
    vi.stubEnv('CHEFLINE_CODE', '')
    expect((await menu(new Request('https://chefline.test/api/menu', { headers: { 'x-chefline-code': '' } }))).status).toBe(401)
  })

  it('refuse l’imprimante sans le bon jeton', async () => {
    const corps = 'ConnectionType=GetRequest&ID=dansan'
    const h = { 'content-type': 'application/x-www-form-urlencoded' }
    expect((await impression(post('/api/impression', corps, h))).status).toBe(401)
    expect((await impression(post('/api/impression?jeton=faux', corps, h))).status).toBe(401)
    expect((await impression(post(`/api/impression?jeton=${JETON}`, corps, h))).status).toBe(200)
  })
})

describe('menu', () => {
  it('liste les plats actifs sans les surnoms', async () => {
    const res = await menu(new Request('https://chefline.test/api/menu', { headers: { 'x-chefline-code': CODE } }))
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.exemple).toBe(true)
    expect(json.plats.find((p: { id: string }) => p.id === 'the-glace')).toBeUndefined()
    expect(json.plats[0]).not.toHaveProperty('alias')
  })
})

describe('envoi d’une commande jusqu’à l’impression', () => {
  it('refuse d’imprimer de vrais tickets avec le menu d’exemple', async () => {
    const res = await envoyer(post('/api/envoyer', JSON.stringify(commandeValide), avecCode))
    expect(res.status).toBe(503)
  })

  it('met le ticket en file puis l’imprimante le récupère et le confirme', async () => {
    vi.stubEnv('ALLOW_SAMPLE_MENU', '1')
    const res = await envoyer(post('/api/envoyer', JSON.stringify(commandeValide), avecCode))
    expect(res.status).toBe(200)
    const { id, apercu } = await res.json()
    expect(apercu).toContain('2 x Nems poulet (4 pièces)')
    expect(apercu).toContain('11,00 €')

    const h = { 'content-type': 'application/x-www-form-urlencoded' }
    const url = `/api/impression?jeton=${JETON}`
    const demande = await impression(post(url, 'ConnectionType=GetRequest&ID=dansan', h))
    const xml = await demande.text()
    expect(xml).toContain(`<printjobid>${id}</printjobid>`)
    expect(xml).toContain('Nems poulet')

    const accuse = `ConnectionType=SetResponse&ID=dansan&ResponseFile=${encodeURIComponent(`<printjobid>${id}</printjobid><response success="true"/>`)}`
    await impression(post(url, accuse, h))
    expect(await (await impression(post(url, 'ConnectionType=GetRequest&ID=dansan', h))).text()).toBe('')
  })

  it('le ticket de test s’imprime même avec le menu d’exemple', async () => {
    const res = await envoyer(post('/api/envoyer', JSON.stringify({ test: true }), avecCode))
    expect(res.status).toBe(200)
    expect((await res.json()).apercu).toContain('TICKET DE TEST')
  })

  it('refuse une commande invalide avec un message clair', async () => {
    vi.stubEnv('ALLOW_SAMPLE_MENU', '1')
    const res = await envoyer(post('/api/envoyer', JSON.stringify({ ...commandeValide, type: 'livraison' }), avecCode))
    expect(res.status).toBe(400)
    expect((await res.json()).erreur).toContain('adresse')
    const inconnu = await envoyer(post('/api/envoyer', JSON.stringify({ ...commandeValide, lignes: [{ platId: 'pizza', quantite: 1 }] }), avecCode))
    expect(inconnu.status).toBe(400)
    const illisible = await envoyer(post('/api/envoyer', '{pas du json', avecCode))
    expect(illisible.status).toBe(400)
  })

  it('limite le nombre d’envois par minute', async () => {
    vi.stubEnv('ALLOW_SAMPLE_MENU', '1')
    let dernier = 200
    for (let i = 0; i < 31; i++) dernier = (await envoyer(post('/api/envoyer', JSON.stringify(commandeValide), avecCode))).status
    expect(dernier).toBe(429)
  })

  it('en production sans Redis, répond 503 au lieu de perdre des tickets', async () => {
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('ALLOW_SAMPLE_MENU', '1')
    const res = await envoyer(post('/api/envoyer', JSON.stringify(commandeValide), avecCode))
    expect(res.status).toBe(503)
  })
})

describe('analyse d’une commande vocale', () => {
  const audio = new Uint8Array(5000)

  it('refuse un enregistrement vide, trop gros ou d’un mauvais type', async () => {
    expect((await commande(post('/api/commande', new Uint8Array(10), { ...avecCode, 'content-type': 'audio/webm' }))).status).toBe(400)
    expect((await commande(post('/api/commande', new Uint8Array(5 * 1024 * 1024), { ...avecCode, 'content-type': 'audio/webm' }))).status).toBe(413)
    expect((await commande(post('/api/commande', audio, { ...avecCode, 'content-type': 'text/html' }))).status).toBe(415)
  })

  it('répond 503 tant que les clés des services ne sont pas configurées', async () => {
    vi.stubEnv('GROQ_API_KEY', '')
    expect((await commande(post('/api/commande', audio, { ...avecCode, 'content-type': 'audio/webm' }))).status).toBe(503)
  })

  it('transcrit, extrait et rapproche avec le menu', async () => {
    const fetchSimule = vi.fn(async (url: string | URL | Request) => {
      const adresse = String(url)
      if (adresse.includes('groq')) return Response.json({ text: 'Sophie, trois makis saumon et un truc bizarre, à emporter pour sept heures et demie' })
      return Response.json({
        content: [{ type: 'text', text: '{"client":"Sophie","type":"emporter","adresse":null,"telephone":null,"heure":"19:30","articles":[{"texte":"makis saumon","quantite":3,"remarque":null},{"texte":"truc bizarre","quantite":1,"remarque":null}]}' }],
      })
    })
    vi.stubGlobal('fetch', fetchSimule)
    const res = await commande(post('/api/commande', audio, { ...avecCode, 'content-type': 'audio/webm;codecs=opus' }))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toMatchObject({ client: 'Sophie', type: 'emporter', heure: '19:30', menuExemple: true })
    expect(json.lignes[0]).toMatchObject({ platId: 'maki-saumon', quantite: 3, statut: 'ok', prixCents: 600 })
    expect(json.lignes[1]).toMatchObject({ platId: null, statut: 'inconnu' })
  })

  it('ne laisse fuir aucun détail technique quand un service tombe', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'clé gsk-secrète invalide' }, { status: 401 })))
    const res = await commande(post('/api/commande', audio, { ...avecCode, 'content-type': 'audio/webm' }))
    expect(res.status).toBe(502)
    expect(JSON.stringify(await res.json())).not.toContain('gsk')
  })
})
