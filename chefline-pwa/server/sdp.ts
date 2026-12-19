// Protocole « Server Direct Print » d'Epson : l'imprimante interroge nous-mêmes toutes les quelques
// secondes. Rien à ouvrir sur le réseau du restaurant, rien à garder allumé.
//
//  1. L'imprimante envoie  ConnectionType=GetRequest&ID=<son identifiant>   (formulaire POST)
//  2. On répond avec un ticket (XML ePOS-Print) ou une réponse vide s'il n'y en a pas.
//  3. Après impression, elle envoie  ConnectionType=SetResponse&ResponseFile=<résultat XML>
//     avec le même identifiant de travail : on sait alors que le ticket est sorti.

import { confirmer, prochain } from './file.js'
import type { Stockage } from './stockage.js'

export function enveloppe(idTravail: string, xmlTicket: string): string {
  return (
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<PrintRequestInfo Version="2.00"><ePOSPrint><Parameter>' +
    `<devid>local_printer</devid><timeout>10000</timeout><printjobid>${idTravail}</printjobid>` +
    `</Parameter><PrintData>${xmlTicket}</PrintData></ePOSPrint></PrintRequestInfo>`
  )
}

export interface ResultatImpression {
  idTravail: string | null
  reussi: boolean
}

/** Lit la réponse de l'imprimante après impression. */
export function lireResultat(reponse: string): ResultatImpression {
  const id = /<printjobid>([^<]+)<\/printjobid>/.exec(reponse)?.[1] ?? null
  const reussi = /success="true"/.test(reponse)
  return { idTravail: id, reussi }
}

export interface ReponseSdp {
  statut: number
  corps: string
}

export async function traiterRequeteImprimante(stockage: Stockage, formulaire: URLSearchParams): Promise<ReponseSdp> {
  const type = formulaire.get('ConnectionType')

  if (type === 'GetRequest') {
    const ticket = await prochain(stockage)
    return { statut: 200, corps: ticket ? enveloppe(ticket.id, ticket.xml) : '' }
  }

  if (type === 'SetResponse') {
    const { idTravail, reussi } = lireResultat(formulaire.get('ResponseFile') ?? '')
    if (idTravail) await confirmer(stockage, idTravail, reussi)
    return { statut: 200, corps: '' }
  }

  // SetStatus et le reste : on accuse réception sans rien faire.
  return { statut: 200, corps: '' }
}
