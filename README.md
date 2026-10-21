# 🎙️ ChefLine

> PWA de prise de commande vocale pour un restaurant de street food asiatique à Hyères : le gérant dicte la commande pendant qu'il cuisine, et le ticket s'imprime tout seul en cuisine.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![n8n](https://img.shields.io/badge/n8n-workflow-EA4B71)](https://n8n.io/)
[![Statut](https://img.shields.io/badge/Statut-prototype-orange)](#statut-du-projet)

🌐 **Prototype en ligne** : https://chefline-pwa.vercel.app

---

## Le besoin

Le gérant prend les commandes par téléphone **tout en préparant les plats**. Il ne peut ni écrire, ni lâcher ce qu'il fait. Le but de ChefLine : qu'il n'ait **rien d'autre à faire que récupérer le ticket imprimé**.

## Comment ça marche

1. Le gérant appuie sur **Démarrer** dans la PWA avant de décrocher.
2. Il répète la commande à voix haute pendant l'appel. L'application enregistre l'audio (API `MediaRecorder` du navigateur).
3. L'audio est envoyé à un **workflow n8n** via webhook.
4. n8n fait transcrire l'audio (**Groq Whisper**) et en extrait la commande : plats, quantités, nom du client, heure de retrait.
5. Objectif final : envoyer le ticket à l'**imprimante thermique** de la cuisine (Epson, API ePOS-Print). Cette étape reste à configurer sur place.

L'interface tient en 4 écrans : accueil, écoute, confirmation de la commande, succès.

## Stack technique

| Couche | Choix |
|---|---|
| **Front** | React 19, TypeScript, Vite |
| **UI** | Tailwind CSS, composants shadcn/ui (Radix) |
| **PWA** | Manifest + service worker, installable sur téléphone |
| **Orchestration** | n8n (webhook) |
| **Transcription** | Groq Whisper |
| **Données** | Carte du restaurant (113 plats) dans Airtable |
| **Impression** | Epson TM-m30II via ePOS-Print |
| **Hébergement** | Vercel |

## Statut du projet

**Prototype fonctionnel, non livré.** Le front est déployé et l'enregistrement fonctionne. Restent à faire avant une mise en service réelle :
- héberger n8n en ligne (aujourd'hui il tourne en local) ;
- fiabiliser le rapprochement entre ce qui est dicté et la carte (alias parlés par plat, variantes) ;
- configurer l'imprimante sur place.

Une refonte est prévue : base de données NocoDB à la place d'Airtable et modèle de données repensé.

## Lancer le projet

```bash
cd chefline-pwa
npm install
# Créer un fichier .env avec l'URL du webhook n8n :
# VITE_WEBHOOK_URL=https://votre-instance-n8n/webhook/ChefLine
npm run dev
```

## Ce que j'apprends avec ChefLine

- Partir d'un **vrai besoin terrain** et le traduire en parcours utilisateur ultra simple (un seul bouton).
- Capturer de l'audio dans le navigateur et l'envoyer à un workflow d'automatisation.
- Orchestrer **IA + automatisation + matériel** (imprimante) de bout en bout.

---

_Sarah Abila — Hyères (83) — [LinkedIn](https://linkedin.com/in/sarah-abila) — [GitHub](https://github.com/Sarah-ABILA)_
