# ChefLine

PWA de prise de commande vocale pour **Dan San**, street food asiatique à Hyères. Dan répète la commande à voix haute pendant l'appel, l'application la transcrit, il vérifie à l'écran, et le ticket sort sur l'imprimante de la cuisine sans qu'il touche un stylo.

## Comment ça marche

```
Téléphone de Dan (PWA)                Vercel (api/)                         Cuisine
  enregistre la voix ──► /api/commande ─► Groq Whisper (transcription)
                                          Claude (extrait la commande en JSON)
                                          rapprochement avec le menu (code)
  écran de vérification ◄──────────────── commande analysée
  « Imprimer » ────────► /api/envoyer ──► file d'attente (Upstash Redis)
                                                    ▲
                                  Epson TM-m30II ───┘ interroge /api/impression
                                  (Server Direct Print)  toutes les ~10 s et imprime
```

Principes de conception :

- **Le prix ne vient jamais du téléphone ni de l'IA.** Le serveur relit chaque prix dans le menu.
- **L'IA propose, une personne valide.** Une ligne incertaine ou inconnue bloque l'impression tant que Dan n'a pas choisi le plat ou touché « C'est bon ».
- **Le rapprochement avec la carte est déterministe** (`server/matcher.ts`), donc testable et prévisible : normalisation, alias oraux, similarité avec tolérance aux fautes.
- **Pas de clé dans le code ni dans le navigateur.** Tout passe par des variables d'environnement côté serveur.
- La transcription est traitée comme une **donnée** par Claude (balises `<transcription>`), pour limiter les injections de prompt.

## Sécurité

- Code d'accès (en-tête `x-chefline-code`, comparaison à temps constant). Sans code configuré, personne n'entre.
- L'imprimante s'authentifie avec un jeton dans l'URL (`?jeton=`).
- Limites de débit (20 commandes/min, 30 envois/min), taille audio bornée (1,5 Ko à 4 Mo), entrées nettoyées, XML échappé, erreurs sans détail.
- Sans Redis configuré sur Vercel, les routes répondent 503 plutôt que de perdre des tickets en silence.

## Installation

```bash
cd chefline-pwa
npm ci
npm run dev:api -- --simule   # terminal 1 : API locale avec faux Groq/Claude (code d'accès : demo)
npm run dev                   # terminal 2 : l'application sur http://localhost:5173
```

Sans `--simule`, `npm run dev:api` lit `.env.local` (voir `.env.example`) et appelle les vrais services.

Vérifications : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` (lancées aussi par la CI GitHub).

## Mise en ligne (Vercel)

1. Importer le dépôt, **Root Directory = `chefline-pwa`**.
2. Créer un store **Upstash Redis** (Vercel > Storage). Les variables sont ajoutées toutes seules.
3. Ajouter `GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `CHEFLINE_CODE`, `PRINTER_TOKEN` (voir `.env.example`).
4. Importer le vrai menu (ci-dessous), committer, déployer.

## Le menu

`server/menu-donnees.ts` contient un **menu d'exemple fictif** : tant qu'il est là, l'application l'affiche et refuse d'imprimer de vraies commandes (le ticket de test reste permis).

Pour mettre la vraie carte : un fichier `menu_dansan.csv` avec les colonnes `categorie;nom;prix;actif` (séparateur `;` ou `,`), puis :

```bash
npm run menu:importer -- menu_dansan.csv
```

`server/alias-donnees.ts` contient les façons de parler (« maki saumon », « nems »…). L'import ne l'écrase jamais : c'est là qu'on ajoute les mots que Dan utilise vraiment.

## Configurer l'imprimante (Epson TM-m30II, Server Direct Print)

Dans l'interface Web Config de l'imprimante : **TM-i Settings > Services > Server Direct Print**.

- URL : `https://<ton-domaine>/api/impression?jeton=<PRINTER_TOKEN>`
- Intervalle : environ 10 secondes
- ID : n'importe quel identifiant

Puis, dans l'application, « Imprimer un ticket de test » pour vérifier le trajet de bout en bout. Si les accents sortent mal, mettre `TICKET_STRIP_ACCENTS=1`.

## Points d'attention

- **Offre Vercel Hobby** : réservée à un usage non commercial. Un restaurant relève plutôt de l'offre Pro, ou d'un autre hébergeur.
- **Quotas** : l'imprimante interroge le serveur toutes les ~10 s, soit environ 8 600 appels et commandes Redis par jour. À comparer aux quotas Upstash et Vercel.
- **HTTPS** : certaines imprimantes ne font pas confiance au certificat sans import du certificat racine. À tester sur place.
- **Seuils de rapprochement** (`server/matcher.ts`) : réglés sur des données fictives, à ajuster avec de vraies commandes.
- Les appels réels à Groq, Claude et à l'imprimante n'ont pas pu être testés sans clés ni matériel : seuls les mocks sont couverts par les tests.

## Structure

```
chefline-pwa/
  api/      routes Vercel (commande, envoyer, menu, impression)
  server/   logique métier : extraction, matcher, ticket, file, SDP, stockage
  src/      application React (écrans, composants, lib)
  tests/    tests Vitest
  scripts/  import du menu, serveur API local
```
