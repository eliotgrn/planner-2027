# Planner 2027

Appli web installable (tablette, téléphone, ordinateur), avec synchro entre appareils. Le site est dans `docs/`, servi par GitHub Pages (branche `main`, dossier `/docs`).

- Les finances du planner sont à lui seul : l'appli Finance, qui partage la base et la connexion, garde les siennes.
- Les données sont enregistrées sur l'appareil, puis synchronisées par `server/worker.js` (Worker Cloudflare `planner-2027-api`, base D1 liée sous `DB`). Aucune donnée personnelle dans ce dépôt, qui est public.
- À chaque mise à jour, changer le numéro de version (liste dans `docs/sw.js`) et lancer `node tests/version.mjs`.
- Tests : `node tests/essai.cjs` (Chrome requis).
- Crédits des images : dans l'appli, Tout > Réglages.

## Publier

Toujours avec `tests/publier.sh` : il ouvre chaque écran, bouton et fiche sur Chromium et WebKit (moteur de Safari), tablette et téléphone, lance les essais de synchro, et ne publie que si tout passe.
