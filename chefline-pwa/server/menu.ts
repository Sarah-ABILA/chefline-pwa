import { aliasDonnees } from './alias-donnees.js'
import { menuDonnees } from './menu-donnees.js'
import type { Menu, Plat } from './types.js'

/** Menu complet : plats importés + façons de les dire. */
export function chargerMenu(): Menu {
  return {
    exemple: menuDonnees.exemple,
    plats: menuDonnees.plats.map((p) => ({
      ...p,
      alias: [...p.alias, ...(aliasDonnees[p.id] ?? [])],
    })),
  }
}

export function trouverPlat(menu: Menu, id: string): Plat | undefined {
  return menu.plats.find((p) => p.id === id)
}

/** Vérifie qu'un menu est cohérent. Renvoie la liste des problèmes (vide = tout va bien). */
export function validerMenu(menu: Menu): string[] {
  const problemes: string[] = []
  const vus = new Set<string>()
  if (!menu.plats.length) problemes.push('Le menu est vide.')
  for (const p of menu.plats) {
    if (!/^[a-z0-9-]+$/.test(p.id)) problemes.push(`Identifiant invalide : « ${p.id} ».`)
    if (vus.has(p.id)) problemes.push(`Identifiant en double : « ${p.id} ».`)
    vus.add(p.id)
    if (!p.nom.trim()) problemes.push(`Plat sans nom (${p.id}).`)
    if (!Number.isInteger(p.prixCents) || p.prixCents < 0) problemes.push(`Prix invalide pour « ${p.nom} ».`)
  }
  for (const id of Object.keys(aliasDonnees)) {
    if (!vus.has(id)) problemes.push(`Surnoms définis pour un plat qui n'existe pas : « ${id} ».`)
  }
  return problemes
}
