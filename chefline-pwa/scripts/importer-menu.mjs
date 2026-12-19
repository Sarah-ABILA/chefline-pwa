// Transforme menu_dansan.csv en server/menu-donnees.ts.
// Usage : npm run menu:importer -- chemin/vers/menu_dansan.csv
// Colonnes attendues (noms souples, majuscules et accents ignorés) :
//   categorie ; nom ; prix ; actif (facultatif : oui/non, 1/0, vrai/faux)
// Séparateur « ; » ou « , » détecté tout seul. Prix « 8,50 » ou « 8.50 » ou « 8,50 € ».
import { readFileSync, writeFileSync } from 'node:fs'

const fichier = process.argv[2]
if (!fichier) {
  console.error('Usage : npm run menu:importer -- menu_dansan.csv')
  process.exit(1)
}

const simple = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

function decouper(ligne, sep) {
  const champs = []
  let courant = ''
  let entreGuillemets = false
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i]
    if (c === '"') {
      if (entreGuillemets && ligne[i + 1] === '"') { courant += '"'; i++ } else entreGuillemets = !entreGuillemets
    } else if (c === sep && !entreGuillemets) {
      champs.push(courant); courant = ''
    } else courant += c
  }
  champs.push(courant)
  return champs.map((c) => c.trim())
}

const texte = readFileSync(fichier, 'utf8').replace(/^﻿/, '')
const lignes = texte.split(/\r?\n/).filter((l) => l.trim())
const sep = (lignes[0].match(/;/g) ?? []).length >= (lignes[0].match(/,/g) ?? []).length ? ';' : ','
const entetes = decouper(lignes[0], sep).map(simple)
const col = (...noms) => entetes.findIndex((e) => noms.includes(e))
const iCat = col('categorie', 'category', 'rubrique')
const iNom = col('nom', 'plat', 'name', 'designation')
const iPrix = col('prix', 'price', 'tarif')
const iActif = col('actif', 'active', 'disponible')
if (iNom < 0 || iPrix < 0) {
  console.error(`Colonnes introuvables. Trouvé : ${entetes.join(', ')}. Il faut au moins « nom » et « prix ».`)
  process.exit(1)
}

const ids = new Set()
const plats = []
const problemes = []
lignes.slice(1).forEach((l, n) => {
  const c = decouper(l, sep)
  const nom = c[iNom]
  if (!nom) return
  const brut = (c[iPrix] ?? '').replace(/[^0-9,.\-]/g, '').replace(',', '.')
  const prix = Math.round(parseFloat(brut) * 100)
  if (!Number.isFinite(prix) || prix < 0) { problemes.push(`Ligne ${n + 2} : prix illisible pour « ${nom} » (${c[iPrix]}).`); return }
  let id = simple(nom).replace(/ /g, '-').slice(0, 60) || `plat-${n}`
  for (let k = 2; ids.has(id); k++) id = `${id.replace(/-\d+$/, '')}-${k}`
  ids.add(id)
  const actifTexte = iActif >= 0 ? simple(c[iActif] ?? '') : 'oui'
  const actif = !['non', 'no', '0', 'faux', 'false', 'inactif'].includes(actifTexte)
  plats.push({ id, nom, categorie: (iCat >= 0 ? c[iCat] : '') || 'Divers', prixCents: prix, actif, alias: [] })
})

if (problemes.length) { console.error(problemes.join('\n')); process.exit(1) }
if (!plats.length) { console.error('Aucun plat trouvé.'); process.exit(1) }

const sortie = `// Généré par scripts/importer-menu.mjs à partir de ${fichier.split(/[\\/]/).pop()}. Ne pas modifier à la main :
// relancer l'import. Les surnoms se complètent dans alias-donnees.ts.
import type { Menu } from './types.js'

export const menuDonnees: Menu = ${JSON.stringify({ exemple: false, plats }, null, 2)}
`
writeFileSync(new URL('../server/menu-donnees.ts', import.meta.url), sortie)
console.log(`${plats.length} plats importés (${plats.filter((p) => !p.actif).length} inactifs). Menu d'exemple remplacé.`)
