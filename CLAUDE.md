# CLAUDE.md

Outil d'audit d'accessibilité RGAA, local, sans backend. L'auditeur parcourt les 106 critères sur
les pages d'un échantillon, statue sur chacun, et obtient un taux de conformité calculé selon la
méthode officielle. **L'outil n'accède jamais au site audité** : l'auditeur teste, l'outil
structure, calcule et restitue. Vanilla JS · modules ES natifs · **aucune dépendance
d'exécution** · IndexedDB · Netlify.

## Règle n°1 — Ne pas inventer

Si une information manque, **signale-le, n'invente pas** : jamais une formule, une règle du RGAA,
un seuil, une règle de conformité. Ne modifie pas le modèle métier pour résoudre silencieusement
un problème. Devant une contradiction : identifie-la, cite le document, consigne-la au journal,
attends un arbitrage.

## Règle n°2 — Qui écrit quoi

| Fichier | Qui écrit | Comment |
|---|---|---|
| `CLAUDE.md`, `docs/*.md` sauf `JOURNAL.md`, `data/source/**` | **L'humain** | Jamais toi, sauf instruction explicite |
| `docs/JOURNAL.md` | **Généré** | `npm run journal -- --ecrire` |
| `docs/suivi/ETAT.md` | **Généré** | `npm run etat -- --ecrire` |
| `data/derived/**` | **Généré** | `npm run build:referentiel` |
| `docs/suivi/journal/lot-N.md` | **Toi** | En ajout seul |
| `docs/suivi/chantiers/*.md` | **Toi** | Fiche après validation du plan |

Les fichiers protégés sont couverts par `tests/architecture/manifeste.json` : les modifier fait
échouer `npm test` jusqu'à `npm run manifeste:maj` — une modification doit être délibérée et
visible, jamais un effet de bord. `docs/suivi/**` en est exclu (la règle `docs/` n'est pas
récursive) : le suivi change à chaque ticket.

**Un fichier généré ne s'édite jamais à la main : il se régénère.** Corriger sa sortie à la main
déplace le défaut d'un cran sans le traiter.
**Si le code contredit un document, c'est le code qui est en erreur.**

## Les documents

Lis-les **en entier** avant de coder, pas en diagonale.

| Fichier | Autorité sur | Lire quand |
|---|---|---|
| `PRODUCT.md` | Positionnement, périmètre | |
| `DOMAIN.md` | Vocabulaire, entités, statuts, agrégation | Taux, statut agrégé, applicabilité |
| `SCORING.md` | **Tout calcul de conformité** | Idem — et toujours avec `DOMAIN.md` |
| `AUDIT_FLOW.md` | Parcours, états, règles d'affichage | Écran, état, message |
| `REFERENTIELS.md` | Données de référentiel, versionnement | Corpus RGAA, transformation |
| `DESIGN_SYSTEM.md` | Couleurs, typographie, composants, a11y | Couleur, composant, ARIA, focus |
| `ARCHITECTURE.md` | Couches, flux, persistance, build | Structure, dépendances |
| `DATA_MODEL.md` | Entités persistées, formats, invariants | Stockage, export, import |
| `DECISIONS.md` | Décisions arbitrées et alternatives écartées | « Pourquoi c'est comme ça ? » |
| `ROADMAP.md` | Découpage en lots | Ouverture d'un chantier |

**Avant de proposer un changement contraire à une décision, lis son entrée dans `DECISIONS.md`** :
plusieurs décisions apparemment illogiques corrigent une erreur antérieure, documentée sur place ;
les entrées « remplacée » sont conservées exprès. `design/` est une **illustration**, pas une
source de vérité — ses couleurs sont périmées. `docs/suivi/PROTOCOLE.md` décrit le déroulé
pratique et n'a **aucune autorité**.

## Les disciplines de vérification

**Un critère se constate sur une sortie réelle. Il ne s'affirme jamais.** « J'ai vérifié que »
n'est pas une vérification : c'est ce qu'on dit quand on n'a rien regardé.

- **Le résultat se lit dans la sortie** — `npm test`, le fichier produit, l'écran rendu. Cite-la.
- **Les tests se mettent en défaut avant d'être crus.** Neutralise la règle, vois tomber
  **exactement** les tests attendus et rien d'autre, rétablis, dis-le. Un test qui ne tombe pas ne
  garantit rien ; un test qui en fait tomber d'autres ne dit pas ce qu'on croit.
- **Un taux ne se lit jamais à l'œil** : il se compare à un jeu de `SCORING.md` §9.
- **Le contraste se mesure** (`DESIGN_SYSTEM.md` §2.2, `npm run test:contrast`).
- **Le parcours se joue au clavier**, sans souris (`ROADMAP.md` 6f).

La deuxième est la seule qui coûte quelque chose, et la seule qui attrape un test creux. Elle
n'est exigée que des tickets dont la colonne `Règle` nomme ce qu'il faut neutraliser.

## Protocole

**Déclencheur : `/decoupe`, `/ticket`, `/cloture`, ou un message « Lot 2 ».** Le déroulé complet
est dans ces commandes — applique-les sans qu'on ait à te le rappeler. Ce qui ne se négocie pas :

- **Un chantier est un lot de `ROADMAP.md`**, ou l'un de ses sous-lots quand il en a. Un lot
  subdivisé est un regroupement : c'est le sous-lot qui porte le critère.
- **La découpe se mène en plan mode. Aucun fichier écrit avant validation.** Le plan validé *est*
  la liste des tickets.
- **Étape 0 : rien n'est découpé** tant que les constats visant le lot ne sont pas tranchés ou
  reportés avec leur raison. Les laisser ouverts, c'est découper sur une base qui bougera.
- **Un ticket à la fois.** Sa colonne `Lire` est tout le contexte à charger. Sa colonne `Règle`
  dit ce qu'il faut neutraliser pour l'éprouver, ou `—`.
- **Les tests de `domain/` s'écrivent avant le code.** Une tâche ne traverse pas deux couches :
  si tu touches `domain/` et `ui/`, signale-le plutôt que de continuer.
- **`npm test` en entier** à chaque ticket, puis un message de commit préfixé de l'identifiant
  (`1-3 — libellé`). **Le commit et le vidage de contexte sont faits par l'humain.**
- **`Critère vérifié : oui`** seulement quand le critère de `ROADMAP.md` est constaté au vert.

## Le journal

Tu écris dans `docs/suivi/journal/lot-N.md`, **en ajout uniquement**. `docs/JOURNAL.md` en est
l'index généré, et porte le gabarit d'une entrée. Six types : `PIEGE`, `CONTOURNEMENT`, `DETTE`,
`INCOHERENCE`, `MANQUE`, `DESACCORD`.

- **Nomme la destination** — `· **Concerne le lot N**`. C'est le *seul* mécanisme qui fera
  remonter le constat, à l'étape 0 de ce lot. Sans mention il est **sans destination** : compté à
  part, mais réveillé par personne. Le lot de naissance ne compte pas — quand il se clôt, son
  étape 0 a déjà eu lieu.
- `DESACCORD` ne t'autorise pas à dévier : tu appliques la décision **et** tu la consignes.
- Ne consigne pas ce qui est déjà dans un document — seulement ce qui s'en écarte ou lui manque.
- `Statut` ne prend que `ouvert` sous ta plume. **Le statut et une ligne finale `Arbitrage.` sont
  les seuls champs modifiables** d'une entrée, et seulement quand l'humain tranche.
- L'index ne dépasse pas **200 lignes**. S'il déborde, il y a trop de constats non arbitrés : on
  les traite, **on ne relève pas le plafond**.

## Commandes

`npm test` · `test:domain` · `test:arch` · `test:contrast` · `build:referentiel` · `dev`
`npm run etat` et `npm run journal` vérifient les index — `-- --ecrire` régénère.
`npm run manifeste:maj` après modification délibérée d'un fichier protégé.

## Interdictions

Aucune exception. Plusieurs paraîtront incohérentes : elles sont intentionnelles, et leur motif
est dans le document cité.

**Calcul**
- Pondérer un critère ou une page — aucune pondération n'existe dans le RGAA
- Faire entrer les **tests** dans un calcul — ils sont informatifs (ADR-9)
- Compter un « non testé » comme conforme ou non applicable
- Retourner `0`, `100`, `null` ou `NaN` en cas de division par zéro — c'est « non calculable »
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

**Suivi**
- Éditer à la main `docs/JOURNAL.md` ou `docs/suivi/ETAT.md` — ils sont générés
- Modifier ou supprimer une entrée de `docs/suivi/journal/`, hors statut et ligne `Arbitrage.`
- Relever le plafond de 200 lignes plutôt que d'arbitrer des constats
- Déclarer un chantier `fait` sans son critère de vérification au vert
- Créer une fiche de chantier avant validation du plan
- Proposer des tickets avant que les constats visant le lot soient tranchés ou reportés
- Affirmer qu'un critère est atteint sans montrer la sortie qui l'établit
- Croire un test qu'on n'a pas mis en défaut, quand le ticket nomme une règle

**Interface**
- Un quatrième bouton radio pour « non testé » — c'est un bouton distinct, hors du groupe
- Le statut porté par la seule couleur
- Replier les cas particuliers — ils sont normatifs et visibles
- Présenter les tests comme une saisie attendue
- Confondre progression et conformité dans un même composant
- Un bouton désactivé sans explication de ce qui manque

---

## Pièges connus

- **Les deux taux du RGAA sont différents et divergent fortement.** Taux moyen 90 % et taux global
  0 % sur le même audit est un résultat correct. Test T1 de `SCORING.md` §9 : s'il échoue,
  l'implémentation confond les deux formules.
- **L'agrégation processus s'applique avant le calcul du taux de page.** Inverser produit des taux
  faux et plausibles.
- **Les tests sont saisis mais jamais calculés.** Ce n'est pas une incohérence à corriger.
- **Les deux axes de parcours sont deux projections d'une même table**, pas deux modes. Ne jamais
  dupliquer les résultats par axe.
- **Un `NA` est le seul levier de falsification du taux.** Tout ce qui le rend plus facile ou moins
  visible est une régression. Un `NA` n'est jamais reportable sur plusieurs pages.
- **Dans un processus, une page `NA` garde son `NA`.** L'agrégation ne porte que sur les pages où
  le critère est applicable.
- **L'ordre des gardes de `SCORING.md` §8.0 est impératif.** Un échantillon vide ne produit jamais
  de fourchette. La garde « tous `NA` » se teste sur les statuts, **jamais** sur
  `applicables_échantillon = 0` : sur un audit en cours ce dénominateur vaut zéro alors que rien
  n'est décidé. Test T12.
- **Le drapeau de représentativité ne couvre que les 7 pages obligatoires.** Les autres règles de
  composition ne sont pas calculables et ne doivent pas être devinées.
- **`à vérifier` n'est pas `fait`.** Tous les tickets peuvent être faits sans que le lot soit
  livré : c'est le critère de `ROADMAP.md` qui tranche. Seul endroit du suivi où une ligne verte
  peut mentir.
- **Un constat sans `Concerne le lot N` n'est rattaché à aucun lot** — surtout pas à celui où il
  est né, dont l'étape 0 a déjà eu lieu. Rien ne le fera remonter.
