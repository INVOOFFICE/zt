# Zeyttun V7 — démo e-commerce premium

Démonstration statique et responsive pour Zeyttun : catalogue huile d’olive, panier local, commande simulée ou transmise à Google Sheets via Cloudflare Workers et Google Apps Script.

Le projet reste une démo : prix, volumes, photos, frais de livraison et coordonnées sont indicatifs. `noindex,nofollow` est conservé.

## Architecture

```
Navigateur (public/)
  -> Cloudflare Worker (src/)
     -> Google Apps Script Web App (google-apps-script/Code.gs)
        -> Google Sheets (Commandes, Articles)
```

- En mode démo (`DEMO_MODE=true`), aucune requête n’est envoyée à Google ; le Worker retourne une confirmation simulée.
- En mode connecté, le Worker appelle l’URL `/exec` de l’application Web Apps Script avec `ORDER_API_SECRET`.
- Le secret n’est jamais envoyé au navigateur. L’API publique expose uniquement `/api/config`, `/api/health` et `POST /api/orders`.

## Prérequis

- Node.js 20+ et npm.
- Wrangler installé localement via `npm install` (`wrangler` 4.173.1).
- Facultatif : compte Cloudflare et Google pour le mode connecté.

## Démarrage local

```powershell
npm install
npm run dev
```

Ouvrir `http://127.0.0.1:8787`.

Variables locales facultatives : copier `.dev.vars.example` vers `.dev.vars` puis renseigner `APPS_SCRIPT_URL` et `ORDER_API_SECRET` uniquement pour tester le mode connecté.

## Scripts

- `npm run dev` : serveur local Wrangler avec assets statiques et API.
- `npm run check` : dry-run de déploiement, sans publier.
- `npm test` : tests API/Worker avec Node Test Runner.
- `npm run deploy` : déploiement Cloudflare Workers.

## Structure

- `public/index.html` : page principale, sections, panier et dialogue d’information.
- `public/css/` : base, layout, composants, responsive.
- `public/js/config.js` : constantes et configuration publique appliquée au démarrage.
- `public/js/products.js` : catalogue et prix MAD de démonstration.
- `public/js/translations.js` : dictionnaire FR/EN/AR.
- `public/js/currency.js` : conversion et formatage MAD/EUR/USD.
- `public/js/cart.js` : panier persistant dans `localStorage`.
- `public/js/api.js` : appels `/api/orders` et `/api/config`.
- `public/js/checkout.js` : formulaire, validation, confirmation et gestion `PRICE_MISMATCH`.
- `public/js/animations.js` : révélations au défilement, respect de `prefers-reduced-motion`.
- `public/js/app.js` : rendu des sections, langues, filtres, panier, modales et orchestration.
- `public/assets/images/` : logo et visuels WebP d’origine.
- `public/assets/fonts/` : polices locales Cormorant Garamond, Manrope et Noto Sans Arabic.
- `src/worker.js` : routes API, sécurité et bascule démo/connecté.
- `src/validation.js` : validation commande, calcul des totaux et limites.
- `src/orders.js` : confirmation démo et appel Apps Script avec redirect sécurisé.
- `src/config.js` : catalogue serveur et paramètres métier.
- `google-apps-script/Code.gs` : backend Sheets.
- `google-apps-script/README.md` : procédure d’installation GAS pas à pas.
- `tests/worker.test.js` : tests automatisés.
- `wrangler.jsonc` : configuration Workers et assets statiques.
- `.dev.vars.example` : modèle de variables sensibles locales.
- `.gitignore` : exclusions pour secrets, dépendances et artefacts locaux.
- `screenshots/` : captures de vérification desktop et mobile.

## Personnalisation

- Produits/prix frontend : `public/js/products.js`.
- Produits/prix serveur : `src/config.js`.
- Textes : `public/js/translations.js`.
- Couleurs/typographie : `public/css/base.css`.
- Devises/taux : `public/js/config.js` et `src/config.js`.
- Frais de livraison : `appConfig.deliveryFeeMAD` dans `public/js/config.js` et `BUSINESS.deliveryFeeMAD` dans `src/config.js`.
- Secrets : uniquement via Wrangler secrets ou `.dev.vars`, jamais dans `public/`.

## Déploiement connecté

1. Créer le Google Sheet et suivre `google-apps-script/README.md`.
2. Déployer l’application Web Apps Script et copier l’URL se terminant par `/exec`.
3. Définir les secrets :

```powershell
npx wrangler secret put APPS_SCRIPT_URL
npx wrangler secret put ORDER_API_SECRET
```

4. Remplacer `DEMO_MODE` par `"false"` dans `wrangler.jsonc`.
5. `npm run check` puis `npm run deploy`.
6. Envoyer une commande test et vérifier les onglets `Commandes` et `Articles`.

## Tests et vérifications

- `npm test` : 9 tests passent.
- `npm run check` : dry-run Wrangler réussi, 40 fichiers d’assets lus.
- Playwright vérifié : chargement sans erreur console, FR/EN/AR, RTL, MAD/EUR/USD, panier, commande démo, confirmation de changement de prix, viewport 320 px sans débordement horizontal.

## Limites

- Pas de paiement en ligne : seul `cash_on_delivery` est proposé.
- Pas de compte client, recherche, stock temps réel ni CMS.
- Le mode démo n’écrit aucune donnée réelle.
- Le mode connecté nécessite une application Web Apps Script déployée et accessible par le Worker.
- Les taux de change sont indicatifs et statiques, définis côté serveur puis appliqués au frontend via `/api/config`.
- Les données personnelles sont limitées au formulaire de commande et à la feuille Google privée en mode connecté.
- Avant une mise en production : valider produits, prix, livraison, coordonnées, mentions légales, confidentialité et règles métier avec le client.
