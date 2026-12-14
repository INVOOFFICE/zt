# Google Apps Script — Zeyttun V7

Ce dossier contient le backend optionnel qui enregistre les commandes dans Google Sheets.Il ne doit jamais être placé dans `public/` ni commité avec des secrets.

## Principe

- Le navigateur parle uniquement au Cloudflare Worker (`POST /api/orders`).
- Le Worker appelle l'URL Web App `/exec` de Google Apps Script avec un secret serveur.
- Le secret est vérifié côté Apps Script via `PropertiesService`.

## Installation pas à pas

1. Créer un Google Sheet vierge dans votre compte Google.
2. Ouvrir `Extensions` > `Apps Script`.
3. Supprimer le code par défaut, copier tout le contenu de `Code.gs`.
4. Dans Apps Script, ouvrir `Paramètres du projet` > `Propriétés du script` et ajouter :
   - `SPREADSHEET_ID` : identifiant du Sheet (dans son URL).
   - `ORDER_API_SECRET` : Chaîne aléatoire longue générée par vous.
   - Facultatif : `PRODUCT_CATALOG` (JSON) pour ajuster produits/prix MAD.
   - Facultatif : `MODE` = `connected` ou `test`.
5. Exécuter la fonction `setupSheets()` depuis l'éditeur ; autoriser l'accès au Sheet quand demandé.
6. Déployer > `Nouveau déploiement` > `Application Web`.
7. Exécuter en tant que : `Moi (propriétaire)`.
8. Accès : `Tout le monde` (ou restriction selon les règles du compte ; le Worker doit pouvoir appeler l'URL).
9. Copier l'URL de déploiement se terminant par `/exec`.
10. Dans Cloudflare : `npx wrangler secret put APPS_SCRIPT_URL` puis coller l'URL `/exec`.
11. Dans Cloudflare : `npx wrangler secret put ORDER_API_SECRET` puis coller le même secret.
12. Désactiver le mode démo : remplacer `DEMO_MODE` par `"false"` dans `wrangler.jsonc` puis redéployer.
13. Envoyer une commande de test depuis le site.
14. Vérifier les lignes dans les onglets `Commandes` et `Articles`.

La feuille Google doit rester privée. Ne la partagez pas publiquement.

## Mise à jour d'un déploiement

Après modification de `Code.gs` : Déployer > `Gérer les déploiements` > sélectionner le déploiement > `Modifier` > nouvelle version. L'URL `/exec` reste la même.

## Sécurité

- Le secret n'est jamais envoyé au navigateur.
- Le Worker vérifie que l'URL est bien `https://script.google.com/.../exec` ou une redirection Google autorisée.
- Les chaînes commencées par `=`, `+`, `-`, `@` sont neutralisées avant écriture.
- Les téléphones sont écrits comme texte.
- `LockService` protège les écritures concurrentes.
- Les doublons de `requestId` retournent la référence existante et réparent les articles manquants.