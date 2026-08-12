# Outil d'audit d'accessibilité RGAA

Outil de saisie d'audit RGAA, local, sans backend. L'auditeur parcourt les 106 critères du
RGAA sur les pages d'un échantillon, statue sur chacun, et obtient un taux de conformité
calculé selon la méthode officielle.

**L'outil n'accède jamais au site audité.** C'est l'auditeur qui teste ; l'outil structure,
calcule et restitue.

JavaScript vanilla · modules ES natifs · **aucune dépendance d'exécution** · IndexedDB · Netlify.

## Prérequis

| Outil | Version | Nécessaire à |
|---|---|---|
| Aucun | — | Exécuter l'application dans un navigateur |
| Node | 20+ | Lancer les tests, servir le dépôt en développement |
| Python | 3.10+ | **Uniquement** régénérer le corpus du référentiel |

`data/derived/**` est commité : ni le déploiement Netlify ni l'intégration continue n'ont
besoin de Python (`ARCHITECTURE.md` §9.1, ADR-34).

## Commandes

```bash
npm test                    # tous les tests
npm run test:domain         # moteur de conformité
npm run test:arch           # dépendances, vocabulaire, fichiers protégés
npm run test:contrast       # contrastes recalculés depuis les jetons
npm run build:referentiel   # data/source → data/derived
npm run dev                 # serveur statique local, http://localhost:8080
npm run manifeste:maj       # met à jour le manifeste des fichiers protégés
```

Aucune dépendance n'est à installer : `npm install` est inutile.

## Documentation

`docs/` fait foi. `CLAUDE.md` en donne la carte et les règles de contribution.

| Fichier | Autorité sur |
|---|---|
| `PRODUCT.md` | Positionnement, périmètre |
| `DOMAIN.md` | Vocabulaire, entités, statuts, règles d'agrégation |
| `SCORING.md` | Tout calcul de conformité |
| `AUDIT_FLOW.md` | Parcours, états, règles d'affichage |
| `REFERENTIELS.md` | Données de référentiel, versionnement |
| `DESIGN_SYSTEM.md` | Couleurs, typographie, composants, accessibilité |
| `ARCHITECTURE.md` | Couches, flux, persistance, build |
| `DATA_MODEL.md` | Entités persistées, formats d'échange, invariants |
| `DECISIONS.md` | Décisions arbitrées et alternatives écartées |
| `ROADMAP.md` | Découpage en lots |
| `JOURNAL.md` | Constats d'implémentation |

### Fichiers protégés

`CLAUDE.md`, `docs/*.md` (sauf `JOURNAL.md`) et `data/source/**` sont couverts par
`tests/architecture/manifeste.json`. Toute modification fait échouer `npm test` tant que le
manifeste n'est pas mis à jour — c'est voulu : une modification doit être un acte délibéré et
visible dans le diff, jamais un effet de bord.

```bash
npm run manifeste:maj   # après une modification délibérée
```

## Référentiel

Le corpus n'est ni saisi ni recopié : les fichiers officiels de la DINUM sont committés
verbatim dans `data/source/rgaa/4.1.2/`, et `npm run build:referentiel` produit
`data/derived/` de façon déterministe (`REFERENTIELS.md` §3).

Contenus du RGAA sous **Licence Ouverte 2.0 (Etalab)**, publiés par la DINUM —
[DISIC/accessibilite.numerique.gouv.fr](https://github.com/DISIC/accessibilite.numerique.gouv.fr).
Version employée : **RGAA 4.1.2** (18 avril 2023).
