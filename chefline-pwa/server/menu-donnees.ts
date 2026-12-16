// MENU D'EXEMPLE : plats et prix fictifs, pour développer et tester.
// Ce fichier est remplacé par `npm run menu:importer -- menu_dansan.csv` avec le vrai menu.
// Tant que `exemple` vaut true, le serveur refuse d'imprimer de vrais tickets (voir config.ts).
import type { Menu } from './types.js'

export const menuDonnees: Menu = {
  exemple: true,
  plats: [
    { id: 'maki-saumon', nom: 'Maki saumon (6 pièces)', categorie: 'Makis', prixCents: 600, actif: true, alias: [] },
    { id: 'maki-thon', nom: 'Maki thon (6 pièces)', categorie: 'Makis', prixCents: 650, actif: true, alias: [] },
    { id: 'maki-avocat', nom: 'Maki avocat (6 pièces)', categorie: 'Makis', prixCents: 500, actif: true, alias: [] },
    { id: 'california-saumon-avocat', nom: 'California saumon avocat (6 pièces)', categorie: 'California', prixCents: 700, actif: true, alias: [] },
    { id: 'sashimi-saumon', nom: 'Sashimi saumon (5 pièces)', categorie: 'Sashimi', prixCents: 800, actif: true, alias: [] },
    { id: 'nems-poulet', nom: 'Nems poulet (4 pièces)', categorie: 'Entrées', prixCents: 550, actif: true, alias: [] },
    { id: 'samoussa-legumes', nom: 'Samoussa légumes (2 pièces)', categorie: 'Entrées', prixCents: 450, actif: true, alias: [] },
    { id: 'gyoza-porc', nom: 'Gyoza porc (5 pièces)', categorie: 'Entrées', prixCents: 600, actif: true, alias: [] },
    { id: 'riz-cantonais', nom: 'Riz cantonais', categorie: 'Plats', prixCents: 750, actif: true, alias: [] },
    { id: 'nouilles-sautees-poulet', nom: 'Nouilles sautées poulet', categorie: 'Plats', prixCents: 900, actif: true, alias: [] },
    { id: 'poulet-teriyaki', nom: 'Poulet teriyaki', categorie: 'Plats', prixCents: 1000, actif: true, alias: [] },
    { id: 'coca-cola', nom: 'Coca-Cola 33 cl', categorie: 'Boissons', prixCents: 200, actif: true, alias: [] },
    { id: 'eau-minerale', nom: 'Eau minérale 50 cl', categorie: 'Boissons', prixCents: 150, actif: true, alias: [] },
    { id: 'the-glace', nom: 'Thé glacé pêche', categorie: 'Boissons', prixCents: 250, actif: false, alias: [] },
  ],
}
