# Lot 0 — Socle

**Chantier :** 0 · **Critère vérifié :** oui

**Critère de vérification** (`ROADMAP.md` §2). La chaîne d'intégration s'exécute et passe sur un
dépôt sans code applicatif. Le site se déploie. Modifier une ligne d'un document de `/docs` fait
échouer `npm test` — à démontrer.

Fiche rétro-documentée à partir du commit `c6d953e` — le lot était livré avant l'existence de ce
dispositif de suivi.

## Tickets

| # | Ticket | Lire | Règle | État | Remarque |
|---|---|---|---|---|---|
| 0-1 | Arborescence du dépôt | `ARCHITECTURE.md` §7 | — | fait | Quatre écarts consignés au journal |
| 0-2 | Fichiers officiels du RGAA dans `data/source/rgaa/4.1.2/`, verbatim | `REFERENTIELS.md` §2 | — | fait | |
| 0-3 | `CLAUDE.md`, `/docs`, `netlify.toml` | `ARCHITECTURE.md` §9 | — | fait | |
| 0-4 | Exécuteur de tests natif de Node, sans framework | `ARCHITECTURE.md` §2.2 | — | fait | `node --test` |
| 0-5 | Contrôle du sens des dépendances | `ARCHITECTURE.md` §3 | un import sortant de `domain/` | fait | Cas témoins à l'appui |
| 0-6 | Contrôle de vocabulaire : aucun terme proscrit dans le code | ADR-7, `DOMAIN.md` §3 | un emploi de « score » ou de notation | fait | |
| 0-7 | Manifeste des fichiers protégés et son test d'écart | `ROADMAP.md` lot 0, ADR-37 | une ligne modifiée dans un document protégé | fait | 14 fichiers protégés |
| 0-8 | `docs/JOURNAL.md` initialisé | `CLAUDE.md` « Le journal » | — | fait | 19 entrées à l'ouverture |
| 0-9 | `npm run build:referentiel` déléguant à `python3` | ADR-34, `ARCHITECTURE.md` §9.1 | l'absence de `python3` | fait | Échec explicite si Python absent |
| 0-10 | `README.md` : prérequis Node 20+ et Python 3.10+ | `ARCHITECTURE.md` §9.1 | — | fait | |
| 0-11 | Déploiement Netlify d’une page vide | `ARCHITECTURE.md` §9 | — | fait | |

## Remarques

Le critère est atteint : `npm test` passe, et la démonstration « modifier une ligne d'un document
fait échouer `npm test` » est portée par `tests/architecture/fichiers-proteges.test.js`, sur une
arborescence temporaire — altérer un document réel pour le prouver serait exactement ce que le
manifeste sert à empêcher.

Le lot 1 hérite de quatre écarts connus du script de build, listés dans `ROADMAP.md` §2.
