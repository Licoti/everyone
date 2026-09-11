# ETAT.md — Avancement

> **Fichier généré. Ne pas éditer à la main :** `npm run etat -- --ecrire`.
> La liste des chantiers vient de `ROADMAP.md` §2, leur état des fiches de
> `chantiers/`. Ce fichier n'a aucune autorité : il montre, il ne décide pas.

Un chantier est un lot de `ROADMAP.md`, ou l'un de ses sous-lots quand il en a.
Son état est dérivé de ses tickets, jamais saisi.

- **découpé** — la fiche existe, aucun ticket n'est entamé. Prêt pour `/ticket`.
- **à vérifier** — tous les tickets sont faits, mais le critère de vérification du
  lot n'a pas encore été constaté au vert. `ROADMAP.md` §1, principe 5 : du code
  écrit ne vaut pas un lot livré.

**20 chantiers :** 1 fait · 1 en cours · 18 à faire.

| Chantier | Tickets | État | Fiche |
|---|---|---|---|
| 0 — Socle | 11/11 | fait | [fiche](chantiers/lot-0-socle.md) |
| 1 — Données de référentiel | 1/6 | en cours | [fiche](chantiers/lot-1-donnees-de-referentiel.md) |
| 2 — Moteur de conformité | — | à faire | — |
| 3 — Persistance | — | à faire | — |
| 4 — Socle d'interface | — | à faire | — |
| 5a — Accueil et création | — | à faire | — |
| 5b — Échantillon | — | à faire | — |
| 5c — Représentativité | — | à faire | — |
| 5d — Processus, contexte de page, applicabilité, métadonnées | — | à faire | — |
| 6a — Carte de critère, en lecture seule | — | à faire | — |
| 6b — Sélecteur de statut et persistance | — | à faire | — |
| 6c — Motif de non-applicabilité | — | à faire | — |
| 6d — Constat et report | — | à faire | — |
| 6e — Bascule d'axe | — | à faire | — |
| 6f — Navigation, filtres, glossaire | — | à faire | — |
| 7a — En-tête et base de calcul | — | à faire | — |
| 7b — Vues par critère et par page | — | à faire | — |
| 7c — Vue suivi et descente explicative | — | à faire | — |
| 8 — Exports | — | à faire | — |
| 9 — Accessibilité et stabilisation | — | à faire | — |

## Ordre et dépendances

Recopié de `ROADMAP.md` §3.

```
0 ─→ 1 ─→ 2 ─→ 3 ─┐
                   ├─→ 5a→5b→5c→5d ─→ 6a→6b→6c→6d→6e→6f ─→ 7a→7b→7c ─→ 8 ─→ 9
              4 ───┘
```

Les lots 3 et 4 sont indépendants. Tous les autres sont séquentiels.
