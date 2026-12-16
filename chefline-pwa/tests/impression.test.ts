import { beforeEach, describe, expect, it } from 'vitest'
import { ajouter, confirmer, ESSAIS_MAX, nombreEnAttente, prochain } from '../server/file.js'
import { enveloppe, lireResultat, traiterRequeteImprimante } from '../server/sdp.js'
import { stockageMemoire, type Stockage } from '../server/stockage.js'

let stockage: Stockage
beforeEach(() => {
  stockage = stockageMemoire()
})

const ticket = (n: number) => ({ xml: `<epos-print>${n}</epos-print>`, apercu: `ticket ${n}` })
const demande = (champs: Record<string, string>) => new URLSearchParams(champs)

describe('file des tickets', () => {
  it('sert les tickets dans l’ordre d’arrivée', async () => {
    const a = await ajouter(stockage, ticket(1))
    const b = await ajouter(stockage, ticket(2))
    expect((await prochain(stockage))?.id).toBe(a.id)
    await confirmer(stockage, a.id, true)
    expect((await prochain(stockage))?.id).toBe(b.id)
  })

  it('génère des identifiants acceptés par l’imprimante', async () => {
    const t = await ajouter(stockage, ticket(1))
    expect(t.id).toMatch(/^[A-Za-z0-9_.-]{1,30}$/)
  })

  it('renvoie un ticket non confirmé, puis abandonne pour ne pas boucler', async () => {
    const a = await ajouter(stockage, ticket(1))
    const b = await ajouter(stockage, ticket(2))
    for (let i = 0; i < ESSAIS_MAX; i++) expect((await prochain(stockage))?.id).toBe(a.id)
    // Au-delà, le ticket bloquant est mis de côté et le suivant passe.
    expect((await prochain(stockage))?.id).toBe(b.id)
    expect(await nombreEnAttente(stockage)).toBe(1)
  })

  it('ne retire pas un ticket dont l’impression a échoué', async () => {
    const a = await ajouter(stockage, ticket(1))
    expect(await confirmer(stockage, a.id, false)).toBe(false)
    expect(await nombreEnAttente(stockage)).toBe(1)
  })
})

describe('protocole Server Direct Print', () => {
  it('répond vide quand il n’y a rien à imprimer', async () => {
    const r = await traiterRequeteImprimante(stockage, demande({ ConnectionType: 'GetRequest', ID: 'dansan' }))
    expect(r).toEqual({ statut: 200, corps: '' })
  })

  it('envoie le ticket avec son identifiant de travail', async () => {
    const t = await ajouter(stockage, ticket(1))
    const r = await traiterRequeteImprimante(stockage, demande({ ConnectionType: 'GetRequest', ID: 'dansan' }))
    expect(r.corps).toContain(`<printjobid>${t.id}</printjobid>`)
    expect(r.corps).toContain('<PrintRequestInfo Version="2.00">')
    expect(r.corps).toContain('<epos-print>1</epos-print>')
  })

  it('retire le ticket quand l’imprimante confirme', async () => {
    const t = await ajouter(stockage, ticket(1))
    const reponseImprimante = `<PrintResponseInfo Version="2.00"><ePOSPrint><Parameter><devid>local_printer</devid><printjobid>${t.id}</printjobid></Parameter><PrintResponse><response xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print" success="true" code="" status="251658262" battery="0"/></PrintResponse></ePOSPrint></PrintResponseInfo>`
    await traiterRequeteImprimante(stockage, demande({ ConnectionType: 'GetRequest' }))
    const r = await traiterRequeteImprimante(stockage, demande({ ConnectionType: 'SetResponse', ResponseFile: reponseImprimante }))
    expect(r.statut).toBe(200)
    expect(await nombreEnAttente(stockage)).toBe(0)
  })

  it('garde le ticket si l’imprimante signale un échec', async () => {
    const t = await ajouter(stockage, ticket(1))
    const echec = `<PrintResponseInfo><ePOSPrint><Parameter><printjobid>${t.id}</printjobid></Parameter><PrintResponse><response success="false" code="EX_BADPORT"/></PrintResponse></ePOSPrint></PrintResponseInfo>`
    await traiterRequeteImprimante(stockage, demande({ ConnectionType: 'SetResponse', ResponseFile: echec }))
    expect(await nombreEnAttente(stockage)).toBe(1)
  })

  it('ignore sans erreur un message qu’il ne connaît pas', async () => {
    const r = await traiterRequeteImprimante(stockage, demande({ ConnectionType: 'SetStatus' }))
    expect(r).toEqual({ statut: 200, corps: '' })
  })

  it('lit le résultat d’impression', () => {
    expect(lireResultat('<printjobid>abc</printjobid><response success="true"/>')).toEqual({ idTravail: 'abc', reussi: true })
    expect(lireResultat('rien')).toEqual({ idTravail: null, reussi: false })
    expect(enveloppe('x', '<epos-print/>')).toContain('<PrintData><epos-print/></PrintData>')
  })
})
