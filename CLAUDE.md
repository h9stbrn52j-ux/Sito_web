# Sito di Lorenzo Mangini — note di lavoro

- Il sito si genera con `node build.mjs` da `content/site.json` in `docs/`; GitHub Pages pubblica ad ogni push su `main` (`.github/workflows/deploy.yml`).
- Lo Studio (`docs/studio/`) scrive direttamente su `main`: prima di lavorare, fai `git fetch origin main` e unisci `main` nel tuo branch, così non sovrascrivi le modifiche fatte dallo Studio.
- Riferimenti di design da consultare quando servono (solo testi, nessun programma): `design-references/` — vedi il suo README.
