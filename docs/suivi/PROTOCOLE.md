# PROTOCOLE.md — Spécification du cycle de chantier

> **Aucune autorité.** Ce document décrit *comment* le protocole s'exécute. Ce qu'il faut faire est
> dans `CLAUDE.md` et `ROADMAP.md` §1 ; en cas d'écart, ce sont eux qui priment.
>
> Il est écrit pour être lu par un humain **et** par un agent qui automatise le cycle.

---

## 1. Les deux modes

| | **Manuel** | **Agent** |
|---|---|---|
| Déclenchement | `/decoupe`, `/ticket`, `/cloture` au terminal | Script d'automatisation |
| Arbitrage des constats (étape 0) | L'humain tranche | Politique automatique, §5 |
| Validation du plan de découpe | L'humain valide | L'agent valide son propre plan |
| Commit | L'humain | Selon la configuration du script |

**La différence porte sur les trois points de décision, jamais sur les règles.** Les invariants
du §7 et les interdictions de `CLAUDE.md` tiennent identiquement dans les deux modes.

**Ce qui ne bascule pas en mode agent : la règle n°1.** Un agent ne peut pas inventer une formule,
un seuil, une règle du RGAA. Quand un arbitrage l'exige, il ne tranche pas : il marque le chantier
`bloqué`, consigne pourquoi, et **passe au chantier suivant qu'il peut traiter**. Enchaîner ne veut
pas dire décider à la place de la documentation.

---

## 2. Machine à états

### Chantier

État **dérivé**, jamais écrit. Calculé par `etatChantier()` dans `scripts/etat.mjs`, dans cet
ordre — le premier qui s'applique gagne :

| Condition | État |
|---|---|
| Pas de fiche, ou fiche sans ticket | `à faire` |
| Au moins un ticket `bloqué` | `bloqué` |
| Tous les tickets `fait` **et** `Critère vérifié : oui` | `fait` |
| Tous les tickets `fait`, critère non vérifié | `à vérifier` |
| Au moins un ticket `fait` ou `en cours` | `en cours` |
| Sinon (fiche écrite, rien d'entamé) | `découpé` |

```
à faire ──/decoupe──> découpé ──/ticket──> en cours ──> à vérifier ──/cloture──> fait
                                    │
                                    └──> bloqué  (un ticket bloqué prime sur tout)
```

`à vérifier` → `fait` **uniquement** par `Critère vérifié : oui` dans la fiche. C'est le seul
endroit du suivi où une ligne verte peut mentir.

### Ticket

`à faire` · `en cours` · `fait` · `bloqué`. Écrit à la main dans la fiche. Toute autre valeur fait
échouer `npm run etat`.

---

## 3. Les fichiers

| Chemin | Nature | Écrit par |
|---|---|---|
| `docs/suivi/ETAT.md` | Index d'avancement | **Généré** |
| `docs/suivi/chantiers/lot-<id>-<slug>.md` | Fiche : tickets d'un chantier | L'agent |
| `docs/JOURNAL.md` | Index des constats | **Généré** |
| `docs/suivi/journal/lot-<id>.md` | Constats, en ajout seul | L'agent |

### Grammaire d'une fiche

```markdown
# Lot <id> — <titre>

**Chantier :** <id> · **Critère vérifié :** oui|non

**Critère de vérification.** <recopié de ROADMAP.md §2>

## Tickets

| # | Ticket | Lire | Règle | État | Remarque |
|---|---|---|---|---|---|
| <id>-1 | <libellé> | <sections> | <à neutraliser> ou — | à faire | |

## Constats reportés          ← si l'étape 0 en a reporté
- <intitulé> — <raison du report>
```

Contraintes vérifiées par `lireFiche()` :

- la ligne `**Chantier :**` est obligatoire, et son `<id>` doit exister dans `ROADMAP.md` §2 ;
- **`Lire` et `Règle` ne peuvent pas être vides.** `—` est une réponse, le vide n'en est pas une ;
- un seul fichier par `<id>` — deux fiches pour le même chantier font échouer la génération.

### Grammaire d'un constat

```markdown
## [TYPE] <titre court>
**Lot :** <id> · **Date :** AAAA-MM-JJ · **Statut :** ouvert · **Concerne le lot <N>**

**Constat.** <factuel>
**Document concerné.** <fichier §section, ou « aucun »>
**Ce que j'ai fait.** <la décision prise dans le code>
**Ce qu'il faudrait.** <ce qui résoudrait durablement>
```

- `TYPE` ∈ `PIEGE` `CONTOURNEMENT` `DETTE` `INCOHERENCE` `MANQUE` `DESACCORD`
- `Statut` ∈ `ouvert` `traité` `accepté` — un agent ne pose que `ouvert`
- **`Concerne` est facultatif mais déterminant** : c'est le *seul* mécanisme qui fera remonter le
  constat, à l'étape 0 du lot cité. Formulation libre (`le lot 1`, `les lots 4 et 6b`,
  `le lot 2, puis 7a`) — les identifiants sont extraits par expression régulière. Sans mention, le
  constat est **sans destination** : compté à part dans l'index, réveillé par personne.
- **Le lot de naissance ne vaut pas destination** : quand il se clôt, son étape 0 a déjà eu lieu.

---

## 4. Le cycle

### `/decoupe [id]` — ouvrir un chantier

1. Lire `ETAT.md`. Cible = `[id]`, ou le premier chantier ni `fait` ni `à vérifier` dont toutes
   les dépendances (`ROADMAP.md` §3) sont `fait`. **Annoncer la cible avant toute autre lecture.**
2. **Étape 0** — arbitrer les constats visant ce lot (§5). Point de décision.
3. Lire l'entrée du lot dans `ROADMAP.md` §2, puis **en entier** les documents de sa ligne
   **Référence**, puis les ADR concernés de `DECISIONS.md`.
4. Produire le tableau de tickets. Point de décision.
5. Après validation : écrire la fiche, `npm run etat -- --ecrire`, `npm run journal -- --ecrire`
   si un statut a changé.

**Sortie attendue :** le chantier passe de `à faire` à `découpé`.

### `/ticket [id-n]` — exécuter un ticket

1. Ouvrir la fiche du chantier `découpé` ou `en cours`. Cible = `[id-n]`, ou le premier `à faire`.
2. **Ne lire que la colonne `Lire`.** C'est tout l'intérêt du découpage.
3. Ticket → `en cours`. Tests de `domain/` avant le code.
4. `npm test` en entier. Si `Règle` ≠ `—` : neutraliser, vérifier que **exactement** les tests
   attendus tombent, rétablir, rapporter.
5. Ticket → `fait`, ou `bloqué` avec son motif en `Remarque`.
6. Constat éventuel → `docs/suivi/journal/lot-<id>.md`, **avec sa destination**.
7. `npm run etat -- --ecrire` et `npm run journal -- --ecrire`.
8. Message de commit préfixé : `<id>-<n> — <libellé>`. Point de décision.

**Le contexte se vide entre deux tickets.** Sans cela, la colonne `Lire` ne fait rien économiser.

### `/cloture [id]` — fermer un chantier

1. `npm test` en entier.
2. **Constater** le critère de `ROADMAP.md` : le recopier mot pour mot, puis **montrer la sortie
   qui l'établit**. Ne pas l'affirmer.
3. Nommer les constats de ce chantier restés **sans destination** — dernière occasion de leur en
   donner une.
4. `Critère vérifié : oui` si et seulement si le point 2 est au vert.
5. `npm run etat -- --ecrire`, `npm run journal -- --ecrire`.
6. Résumé en dix lignes, puis message de commit. Point de décision.

---

## 5. Les trois points de décision

C'est tout ce qu'un script d'automatisation doit configurer.

### D1 — Arbitrage des constats (étape 0 de `/decoupe`)

Entrée : les constats `ouvert` dont `Concerne` cite le lot ciblé.

| Mode | Politique |
|---|---|
| Manuel | Arrêt. Chaque constat est **tranché** (statut → `traité`/`accepté` + ligne `**Arbitrage.**`) ou **reporté** (entrée inchangée, raison écrite dans `## Constats reportés` de la fiche). |
| Agent | Reporte par défaut, en écrivant la raison. **Ne tranche jamais** ce qui exige une règle absente de la documentation : marque alors le chantier `bloqué` et passe au suivant. |

**Aucun ticket n'est proposé avant que chaque constat ait reçu une issue.** Les laisser ouverts,
c'est découper sur une base qui bougera.

### D2 — Validation du plan de découpe

| Mode | Politique |
|---|---|
| Manuel | Plan mode. Aucun fichier écrit avant validation explicite. |
| Agent | Écrit la fiche directement. Le plan validé **est** la liste des tickets — il ne le réécrit pas. |

### D3 — Commit

| Mode | Politique |
|---|---|
| Manuel | L'agent propose le message, l'humain commite et vide le contexte. |
| Agent | Selon la configuration du script. Un commit par ticket, jamais par chantier. |

---

## 6. Commandes et codes de sortie

| Commande | `0` | `1` |
|---|---|---|
| `npm run etat` | `ETAT.md` à jour | Index périmé, fiche invalide, chantier inconnu de `ROADMAP.md`, deux fiches pour un chantier |
| `npm run journal` | Index à jour **et** ≤ 200 lignes | Index périmé, type ou statut inconnu, métadonnées absentes, **plafond dépassé** |
| `npm test` | Tout passe | Un test échoue, dont l'index périmé et le plafond |
| `npm run manifeste:maj` | Manifeste réécrit | — |

`-- --ecrire` régénère au lieu de vérifier. Les deux générateurs sont **déterministes** :
régénérer sans changement ne produit aucun diff — un script peut les appeler sans risque.

Un agent qui touche un fichier protégé doit lancer `npm run manifeste:maj`, sans quoi `npm test`
reste rouge. C'est voulu.

---

## 7. Invariants

Ce qu'un script ne doit jamais casser. Chacun est tenu par un test.

1. `ETAT.md` et `docs/JOURNAL.md` sont **générés** — jamais édités, jamais corrigés à la main.
2. La liste des chantiers vient de `ROADMAP.md` §2. Une fiche portant un `<id>` inconnu fait
   échouer la génération.
3. **Un chantier par fiche, une fiche par chantier.**
4. Une entrée de journal n'est **jamais** modifiée ni supprimée. Seules exceptions : le statut, et
   une ligne finale `**Arbitrage.**`, au moment où un arbitrage a lieu.
5. `docs/JOURNAL.md` ≤ **200 lignes**. S'il déborde : arbitrer des constats, **jamais relever le
   plafond**.
6. `Critère vérifié : oui` seulement après avoir **montré** la sortie qui l'établit.
7. Les tests de `domain/` s'écrivent avant le code.
8. Un ticket ne traverse pas deux couches.

---

## 8. Capacité — mesuré, pas supposé

Vingt chantiers simulés sur copie du dépôt, 4 à 8 tickets chacun, 3 constats par chantier
(83 constats).

| | `ETAT.md` | `JOURNAL.md` | Fiches |
|---|---|---|---|
| Départ | 51 lignes | 87 / 200 | 1 |
| **Nominal** — l'étape 0 arbitre | **51** | **90 / 200** (pic 95) | 20 |
| **Laxiste** — rien n'est jamais arbitré | **51** | **147 / 200** | 20 |

- **`ETAT.md` ne bouge pas** : une ligne par chantier, quel que soit le nombre de tickets. Borné
  par construction, pas par discipline.
- **`JOURNAL.md` tient même sans discipline.** Le plafond ne mord qu'à partir de **6 constats par
  chantier jamais arbitrés** (206 lignes) ; 5 passent encore à 186.
- **Les fiches n'encombrent pas** : vingt fichiers, un seul lu à la fois.

**Ce que la simulation a cassé.** La garde « deux fiches pour le même chantier » a mordu au premier
tour. Et un trou est apparu : *tous* les constats restés ouverts en fin de parcours étaient nés sur
un lot en le visant lui-même — l'étape 0 de leur lot ayant déjà eu lieu, rien ne les aurait fait
remonter, alors que l'index les affichait rattachés à ce lot. D'où la règle de destination du §3 et
le compteur **Sans destination**. Le dépôt réel en comptait douze, jusque-là invisibles.

**Le point non outillé.** Les dépendances entre chantiers se lisent dans le diagramme ASCII
recopié de `ROADMAP.md` §3. Aucun test ne les vérifie : un script pourrait démarrer le lot 6a avant
le lot 2. La règle « le lot 2 précède toute interface » repose sur la lecture, pas sur une garde.
Un automate devrait la coder explicitement.

---

## 9. Où vit la règle

| Sujet | `CLAUDE.md` |
|---|---|
| Les trois phases, les non-négociables | « Protocole » |
| Fichiers générés, qui écrit quoi | « Règle n°2 » |
| Le journal, ses types, son plafond | « Le journal » |
| Les cinq disciplines de vérification | « Les disciplines de vérification » |
| Ce qui n'est jamais fait | « Interdictions », groupe **Suivi** |
| `à vérifier` n'est pas `fait` | « Pièges connus » |

Le détail d'exécution est dans `.claude/commands/{decoupe,ticket,cloture}.md`.
