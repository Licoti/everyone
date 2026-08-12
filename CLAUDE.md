# CLAUDE.md

## Le projet

Outil d'audit d'accessibilité RGAA, local, sans backend. L'auditeur parcourt les 106 critères
du RGAA sur les pages d'un échantillon, statue sur chacun, et obtient un taux de conformité
calculé selon la méthode officielle.

**L'outil n'accède jamais au site audité.** C'est un outil de saisie : l'auditeur teste,
l'outil structure, calcule et restitue.

Vanilla JS · modules ES natifs · **aucune dépendance d'exécution** · IndexedDB · Netlify.

---

## Règle n°1 — Ne pas inventer

Si une information manque, **signale-le, n'invente pas**. En particulier : jamais une formule
de calcul, une règle du RGAA, un seuil, une règle de conformité.

Ne modifie pas le modèle métier pour résoudre silencieusement un problème. Devant une
contradiction : identifie-la, cite le document concerné, consigne-la dans `docs/JOURNAL.md`,
et attends un arbitrage.

---

## Règle n°2 — Fichiers protégés

**Ne modifie jamais, sans instruction explicite :**

| Chemin | Nature |
|---|---|
| `CLAUDE.md` | Ce fichier |
| `docs/*.md` sauf `JOURNAL.md` | Sources de vérité |
| `data/source/**` | Fichiers officiels DINUM, verbatim |

Ces fichiers sont couverts par `tests/architecture/manifeste.json`. Toute modification fait
échouer `npm test` tant que le manifeste n'est pas mis à jour — c'est voulu : une modification
doit être un acte délibéré et visible, jamais un effet de bord.

**Si le code contredit un document, c'est le code qui est en erreur.**

`data/derived/**` est généré. Ne l'édite jamais à la main : régénère-le.

**Le seul fichier de `docs/` que tu peux écrire est `JOURNAL.md`**, en ajout uniquement.

---

## Autorité des documents

| Fichier | Autorité sur |
|---|---|
| `docs/PRODUCT.md` | Positionnement, périmètre |
| `docs/DOMAIN.md` | Vocabulaire, entités, statuts, règles d'agrégation |
| `docs/SCORING.md` | **Tout calcul de conformité** |
| `docs/AUDIT_FLOW.md` | Parcours, états, règles d'affichage |
| `docs/REFERENTIELS.md` | Données de référentiel, versionnement |
| `docs/DESIGN_SYSTEM.md` | Couleurs, typographie, composants, accessibilité |
| `docs/ARCHITECTURE.md` | Couches, flux, persistance, build |
| `docs/DATA_MODEL.md` | Entités persistées, formats d'échange, invariants |
| `docs/DECISIONS.md` | Décisions arbitrées et alternatives écartées |
| `docs/ROADMAP.md` | Découpage en lots |
| `docs/JOURNAL.md` | **Tes constats** — seul fichier de `docs/` que tu écris |

**Avant de proposer un changement contraire à une décision, lis son entrée dans
`DECISIONS.md`.** Plusieurs décisions apparemment illogiques corrigent une erreur antérieure,
documentée sur place. Les entrées marquées « remplacée » sont conservées exprès.

`design/` contient une maquette de référence. C'est une **illustration**, pas une source de
vérité : en cas d'écart avec `DESIGN_SYSTEM.md`, c'est le document qui prime. Ses couleurs
notamment sont périmées.

---

## Quel document lire

Lis le document **en entier** avant de coder, pas en diagonale.

| Tâche | Document |
|---|---|
| Taux, statut agrégé, fourchette, applicabilité | `SCORING.md` + `DOMAIN.md` |
| Écran, parcours, état, message | `AUDIT_FLOW.md` |
| Couleur, composant, ARIA, focus | `DESIGN_SYSTEM.md` |
| Stockage, export, import, migration | `DATA_MODEL.md` |
| Corpus RGAA, transformation, versions | `REFERENTIELS.md` |
| Structure, couches, build | `ARCHITECTURE.md` |
| « Pourquoi c'est comme ça ? » | `DECISIONS.md` |

---

## Protocole de lot

**Déclencheur : un message de la forme « Lot 6a » ou « Lot 2 ».** Applique alors ce protocole
intégralement, sans qu'il soit nécessaire de te le rappeler.

### Phase 1 — Lecture et plan (aucune écriture)

1. Lis l'entrée du lot dans `docs/ROADMAP.md`, puis **en entier** les documents qu'elle
   référence, ainsi que les entrées pertinentes de `DECISIONS.md`.
2. Lis `docs/JOURNAL.md` : il contient les constats des lots précédents.
3. Propose ton plan : fichiers créés ou modifiés, ordre, tests écrits en premier. Pour chaque
   décision d'implémentation non triviale, **cite le document et la section qui la fonde**.
4. Liste ce qui manque, ce qui est ambigu, ce qui contredit un autre document. Si le lot exige
   un arbitrage que la documentation ne tranche pas, **arrête-toi et demande**.

**N'écris aucun fichier avant validation explicite du plan.**

### Phase 2 — Exécution

- Reste dans le périmètre du lot. Aucune anticipation, aucune fonctionnalité ajoutée, aucune
  refactorisation opportuniste, aucun fichier hors périmètre.
- Les tests de `domain/` sont écrits **avant** le code.
- Une tâche ne traverse pas plusieurs couches. Si ton plan touche `domain/` et `ui/`, quelque
  chose ne va pas : signale-le plutôt que de continuer.

### Phase 3 — Clôture

1. Lance `npm test` **en entier**, pas seulement les tests du lot.
2. Vérifie le critère de vérification du lot tel que `ROADMAP.md` l'énonce, et dis
   explicitement s'il est atteint ou non.
3. **Consigne dans `docs/JOURNAL.md`** toute entrée relevant des catégories ci-dessous. S'il
   n'y a rien à consigner, dis-le explicitement.
4. Résume en dix lignes : ce qui a été fait, ce qui reste ouvert, ce que tu as dû interpréter.
5. **Propose un message de commit** — ne commite pas toi-même.

---

## `docs/JOURNAL.md`

Le seul fichier de `docs/` que tu écris. **En ajout uniquement** : ne modifie ni ne supprime
une entrée existante.

**Consigne systématiquement :**

| Type | Quand |
|---|---|
| `PIEGE` | Un comportement correct qui paraît être un bug, ou l'inverse |
| `CONTOURNEMENT` | Une solution non idéale retenue faute de mieux |
| `DETTE` | Un raccourci assumé, à reprendre plus tard |
| `INCOHERENCE` | Deux documents qui se contredisent |
| `MANQUE` | Une information absente de la documentation |
| `DESACCORD` | Une décision que tu appliques mais juges discutable |

**Format d'une entrée :**

```markdown
## [TYPE] Titre court
**Lot :** 6b · **Date :** 2026-08-11 · **Statut :** ouvert

**Constat.** Ce qui a été observé, factuellement.
**Document concerné.** `SCORING.md` §7.2, ou « aucun ».
**Ce que j'ai fait.** La décision effectivement prise dans le code.
**Ce qu'il faudrait.** Ce qui résoudrait durablement le point.
```

**Règles.**
- `DESACCORD` ne t'autorise pas à dévier : tu appliques la décision **et** tu la consignes.
- Ne consigne pas ce qui est déjà écrit dans un document — seulement ce qui s'en écarte ou lui
  manque.
- `Statut` ne prend que la valeur `ouvert` sous ta plume. Le passage à `traité` ou `accepté`
  relève d'une instruction explicite.

---

## Commandes

```bash
npm test                    # tous les tests
npm run test:domain         # moteur de conformité
npm run test:arch           # dépendances, vocabulaire, fichiers protégés
npm run test:contrast       # contrastes recalculés depuis les jetons
npm run build:referentiel   # data/source → data/derived
npm run dev                 # serveur statique local
```

---

## Interdictions

Aucune exception. Plusieurs paraîtront incohérentes : elles sont intentionnelles, et leur motif
est dans le document cité.

**Calcul**
- Pondérer un critère ou une page — aucune pondération n'existe dans le RGAA
- Faire entrer les **tests** dans un calcul — ils sont informatifs (ADR-9)
- Compter un « non testé » comme conforme ou non applicable
- Retourner `0`, `100`, `null` ou `NaN` en cas de division par zéro — la valeur est « non calculable »
- Arrondir avant une comparaison de seuil
- Afficher un taux sur un audit incomplet — fourchette uniquement
- Afficher le taux moyen aussi visiblement que le taux global
- Écarter un critère de la base de calcul sans motif enregistré

**Données**
- Persister un taux, un compteur, un statut agrégé — tout est recalculé
- Persister un statut « non testé » — c'est une absence d'enregistrement
- Mettre une donnée d'audit dans localStorage
- Stocker un `Blob` en base64
- Modifier `data/source/**` ou éditer `data/derived/**` à la main
- Migrer un audit vers une autre version de référentiel

**Code**
- Un import de `domain/` vers une couche supérieure
- Un calcul de taux ou de statut agrégé dans `ui/`
- Une mutation du DOM depuis un gestionnaire d'événement — état → rendu → DOM
- Ajouter une dépendance d'exécution
- Un rendu qui détruit le focus
- Le mot « score », ou « note » **au sens d'une notation** (`noter`, `notation`, `noteGlobale`) — c'est « taux de conformité ». Les emplois documentaires restent légitimes : `Page.notes`, `notesTechniques`, « Notes techniques »

**Interface**
- Un quatrième bouton radio pour « non testé » — c'est un bouton distinct, hors du groupe
- Le statut porté par la seule couleur
- Replier les cas particuliers — ils sont normatifs et visibles
- Présenter les tests comme une saisie attendue
- Confondre progression et conformité dans un même composant
- Un bouton désactivé sans explication de ce qui manque

---

## Pièges connus

- **Les deux taux du RGAA sont différents et divergent fortement.** Taux moyen 90 % et taux
  global 0 % sur le même audit est un résultat correct. Le test T1 de `SCORING.md` §9 le
  vérifie : s'il échoue, l'implémentation confond les deux formules.
- **L'agrégation processus s'applique avant le calcul du taux de page.** Inverser produit des
  taux faux et plausibles.
- **Les tests sont saisis mais jamais calculés.** Ce n'est pas une incohérence à corriger.
- **Les deux axes de parcours sont deux projections d'une même table**, pas deux modes. Ne
  jamais dupliquer les résultats par axe.
- **Un `NA` est le seul levier de falsification du taux.** Tout ce qui le rend plus facile ou
  moins visible est une régression. Un `NA` n'est jamais reportable sur plusieurs pages.
- **Dans un processus, une page `NA` garde son `NA`.** L'agrégation ne porte que sur les pages
  où le critère est applicable.
- **L'ordre des gardes de `SCORING.md` §8.0 est impératif.** Un échantillon vide ne produit
  jamais de fourchette. Et la garde « tous `NA` » se teste sur les statuts, **jamais** sur
  `applicables_échantillon = 0` : sur un audit en cours ce dénominateur vaut zéro alors que
  rien n'est décidé. Test T12.
- **Le drapeau de représentativité ne couvre que les 7 pages obligatoires.** Les autres règles
  de composition ne sont pas calculables et ne doivent pas être devinées.
