# SCORING.md — Calcul de la conformité

> **Statut : source de vérité.**
> Ce document définit les règles de calcul de la conformité. Il ne contient aucune décision
> ouverte : tout y est soit normatif, soit arbitré.
> Toute divergence entre ce document et le code est un défaut du code.
> Aucune formule ne doit être « ajustée », « optimisée » ou « corrigée » sans décision
> préalable consignée dans `DECISIONS.md`.

Prérequis de lecture : `DOMAIN.md`, sections 5 à 10.
Conventions **[N]** / **[P]** identiques à `DOMAIN.md`.

---

## 1. Principe fondamental

> **Tout critère retiré de la base de calcul augmente mécaniquement le taux de conformité.**
> C'est le seul levier de falsification du RGAA.

**[P]** Il en découle une règle qui prime sur toute considération d'ergonomie ou de
performance : **aucun critère ne sort de la base de calcul sans un acte explicite, motivé,
attribuable et visible dans le rapport.**

**[P]** Corollaire pour l'implémentation : en cas de doute sur le traitement d'un cas non
prévu, retenir systématiquement l'option qui **maintient** le critère dans la base de calcul.
L'erreur qui sous-estime la conformité est récupérable ; celle qui la surestime ne l'est pas.

---

## 2. Le moteur de calcul est isolé

**[P]** Le calcul de la conformité est une fonction **pure**, sans effet de bord, sans accès
au stockage, sans dépendance à l'interface.

```
conformité = f(résultats, échantillon, référentiel)
```

**[P]** Aucune valeur de taux n'est persistée comme source de vérité. Les taux sont recalculés
à chaque affichage. Une valeur stockée peut diverger des résultats ; une valeur calculée
ne le peut pas.

**[P]** Le moteur est couvert par des tests unitaires exécutables, incluant au minimum les
jeux de §9. Ces tests sont non négociables : une modification qui les fait échouer est
rejetée, pas adaptée.

---

## 3. Données d'entrée

| Entrée | Description |
|---|---|
| `critères[]` | Les critères du référentiel figé de l'audit. |
| `pages[]` | L'échantillon. Chaque page peut appartenir à un processus. |
| `processus[]` | Regroupements ordonnés de pages. Optionnel. |
| `résultats[]` | Statut pour un couple (critère, page). Absent = `NT`. |

**[P]** L'absence de résultat pour un couple (critère, page) équivaut strictement au statut
`NT`. Le moteur ne distingue pas « jamais ouvert » de « ouvert et laissé en attente ».

---

## 4. Chaîne d'agrégation

**[N]** Trois niveaux, dans cet ordre impératif :

```
résultat brut (critère, page)
        ↓  [§5]  agrégation processus
statut effectif de page
        ↓  [§6]  taux de page  →  taux moyen  [§7.2]
        ↓  [§6]  agrégation échantillon
statut de critère sur l'échantillon
        ↓  [§7.1]
taux de conformité global
```

**[P]** L'agrégation processus s'applique **avant** tout autre calcul. Le taux d'une page
appartenant à un processus est calculé à partir de ses statuts **effectifs**, jamais de ses
statuts bruts. Inverser cet ordre produit des taux faux.

---

## 5. Agrégation processus

**[N]** Si une page fait partie d'un processus, un critère n'est validé pour cette page que
s'il est validé pour **toutes** les pages du processus.

**[P] Interprétation retenue** pour les statuts autres que « validé », que le référentiel ne
détaille pas explicitement : la règle du processus est calquée sur celle de l'échantillon
(§6). Un critère est applicable au processus dès qu'il l'est sur une de ses pages.

**[P] L'agrégation ne porte que sur les pages où le critère est applicable.** Une page dont le
statut brut est `NA` **conserve son `NA` et son motif** : elle n'est jamais ramenée à `C` ou
`NC` par l'agrégation. Sans cette règle, un `C` sur une page du processus remettrait au
dénominateur des pages que l'auditeur avait explicitement écartées.

Pour un critère donné et un processus donné, soit `S` l'ensemble des statuts bruts sur les
pages du processus **où le critère n'est pas `NA`** :

| Condition sur `S` | Statut effectif |
|---|---|
| `S` est vide (toutes les pages sont `NA`) | Chaque page garde son `NA` et son motif |
| `S` contient au moins un `NT` | `NT` sur toutes les pages de `S` |
| `S` contient au moins un `NC` | `NC` sur toutes les pages de `S` |
| `S` ne contient que des `C` | `C` sur toutes les pages de `S` |

**[P]** Ordre d'évaluation impératif : `NT` prime sur `NC`, qui prime sur `C`. Un processus
incomplet ne produit jamais de statut tranché.

**[P]** Les pages `NA` du processus ne figurent jamais dans `S` et ne sont jamais modifiées.

**[P]** Une page hors processus a un statut effectif égal à son statut brut.

**[P]** Une page ne peut appartenir qu'à un seul processus.

---

## 6. Agrégation échantillon

**[N]** Un critère est **validé** sur l'échantillon s'il est validé sur toutes les pages de
l'échantillon. Un seul invalide suffit à l'invalider.

**[N]** Un critère est **applicable** sur l'échantillon dès lors qu'il est applicable sur au
moins une page. Il n'est non applicable que s'il est non applicable sur **toutes** les pages,
sans exception.

Pour un critère donné, soit `E` l'ensemble de ses statuts **effectifs** sur toutes les pages :

| Condition sur `E` | Statut échantillon | Dans la base de calcul |
|---|---|---|
| Contient au moins un `NT` | `INDETERMINE` | Voir §8 |
| Contient au moins un `NC` | `NC` | Oui |
| Contient au moins un `C`, aucun `NC`, aucun `NT` | `C` | Oui |
| Uniquement des `NA` | `NA` | **Non** |

**[P]** Ordre d'évaluation impératif : `NT` → `NC` → `C` → `NA`.

**[P] Le statut `INDETERMINE` n'existe que dans le moteur.** Il n'est ni saisissable, ni
persisté, ni affiché comme un statut. Il alimente exclusivement le calcul de la fourchette
(§8).

**[P]** Un critère absent de toutes les pages (aucun résultat nulle part) est `INDETERMINE`,
jamais `NA`. Ne pas confondre « rien saisi » et « déclaré sans objet ».

---

## 7. Les deux taux

### 7.1 Taux de conformité global

**[N]** Calculé sur l'ensemble de l'échantillon :

```
conformes_échantillon = nombre de critères de statut échantillon C
applicables_échantillon = nombre de critères de statut échantillon C ou NC

taux_global = conformes_échantillon / applicables_échantillon
```

**[N]** Base de calcul fixe, plafonnée au nombre de critères du référentiel (106 pour
RGAA 4.1). Elle ne dépend ni du nombre de pages, ni de leur nature.

**[N]** C'est le seul taux qui fait foi et le seul obligatoire dans la déclaration
d'accessibilité.

### 7.2 Taux moyen de conformité

**[N]** Calculé page par page, puis moyenné :

```
pour chaque page p :
    conformes_p   = critères de statut effectif C sur p
    applicables_p = critères de statut effectif C ou NC sur p
    taux_p        = conformes_p / applicables_p

taux_moyen = moyenne des taux_p
```

**[P]** Une page dont `applicables_p = 0` est **exclue** de la moyenne (voir §8.4). Elle n'est
pas comptée comme 0 %, ce qui écraserait artificiellement le taux, ni comme 100 %, ce qui le
gonflerait.

**[P]** La moyenne est **non pondérée** : chaque page pèse identiquement, quel que soit son
nombre de critères applicables. C'est la lecture littérale du référentiel — « la moyenne des
taux de conformité de chaque page ». Ne pas introduire de pondération.

### 7.3 Règles de restitution

**[N]** Le taux moyen est **facultatif** dans la déclaration d'accessibilité. Le taux global
y est obligatoire.

**[P]** Contraintes d'affichage, opposables au design :

| | Taux global | Taux moyen |
|---|---|---|
| Rôle | Mesure de conformité | Indicateur d'avancement des corrections |
| Place | En tête du rapport, seul, dominant | Section secondaire « suivi » |
| Affichage côte à côte | **Interdit** | **Interdit** |
| Export déclaration | Obligatoire | **Interdit** |

Justification : le taux moyen est systématiquement supérieur au taux global et sensible à la
composition de l'échantillon. Présentés ensemble sans hiérarchie, le lecteur retient le
chiffre le plus flatteur.

### 7.4 Arrondi

**[P]** Les taux sont calculés en précision flottante et **jamais arrondis en interne**.

**[P]** L'arrondi est un fait d'affichage : une décimale, arrondi au plus proche.

**[P]** **Les comparaisons de seuil (§10) portent sur la valeur exacte, jamais sur la valeur
affichée.** Un taux de 49,96 % s'affiche « 50,0 % » mais reste en dessous du seuil de
conformité partielle. Le rapport doit alors expliquer l'écart apparent plutôt que de le
masquer.

---

## 8. Audit incomplet et cas limites

### 8.0 Ordre des gardes

**[P] Impératif.** Les cas ci-dessous sont évalués **dans cet ordre**, et le premier qui
s'applique produit le résultat. Inverser l'ordre produit des valeurs absurdes — notamment une
fourchette « entre 0 % et 100 % » sur un échantillon vide.

```
1. Aucune page                          → non calculable     [§8.2]
2. Au moins un critère INDETERMINE      → fourchette         [§8.1]
3. Tous les critères sont NA            → non calculable     [§8.3]
4. Sinon                                → taux définitifs
```

**[P] La garde 3 teste « tous les critères sont `NA` », pas « `applicables_échantillon = 0` ».**
Les deux formulations sont équivalentes **uniquement** sur un audit complet. Sur un audit en
cours, aucun critère n'est encore `C` ni `NC` : `applicables_échantillon` vaut zéro alors que
rien n'est décidé. La lecture littérale déclarerait « non calculable » et émettrait
l'avertissement de §8.3 sur tout audit vierge, et sur tout audit commencé par la confirmation
groupée des critères non applicables — que l'interface encourage pourtant (`AUDIT_FLOW.md`
§9.4).

**[P] La fourchette prime donc sur la division par zéro.** Tant qu'un critère est
`INDETERMINE`, l'audit n'est pas en défaut : il est inachevé. L'avertissement de §8.3 ne
s'adresse qu'à un audit **complet** dont tous les critères ont été explicitement déclarés non
applicables.

### 8.1 Fourchette de conformité

**[P]** Tant qu'au moins un critère est `INDETERMINE`, **aucun taux n'est affiché**. L'outil
affiche une fourchette :

```
borne_basse = taux calculé en traitant tous les NT comme NC
borne_haute = taux calculé en traitant tous les NT comme C
```

**[P] Démonstration que ces bornes sont correctes.** Un `NT` peut se résoudre en `C`, `NC` ou
`NA`. Résolu en `C`, il ajoute 1 au numérateur et au dénominateur : le taux se rapproche de
100 %. Résolu en `NC`, il ajoute 1 au seul dénominateur : le taux se rapproche de 0 %. Résolu
en `NA`, il ne modifie ni l'un ni l'autre : le taux est inchangé, donc compris entre les deux
précédents. Les bornes `NC` / `C` encadrent donc bien toutes les résolutions possibles.

**[P]** La fourchette s'applique aux **deux** taux, selon la même règle.

**[P]** Affichage attendu :

```
Conformité provisoire : entre 41,2 % et 68,4 %
38 critères restent à tester
```

**[P]** Lorsque plus aucun critère n'est `INDETERMINE`, les deux bornes convergent et le taux
définitif est affiché. Le passage de la fourchette au taux unique est le seul déclencheur du
déblocage de l'export de déclaration (§10.3).

### 8.2 Échantillon vide

**[P]** Aucune page : tous les taux sont **non calculables**. Ne pas retourner 0, ne pas
retourner 100. L'interface affiche « aucune page à auditer », pas un chiffre.

### 8.3 Tous les critères non applicables

**[P]** Sur un audit **complet** dont tous les critères sont `NA` : le taux global est **non
calculable** (division par zéro). Ne jamais retourner 100 % — un audit sans critère applicable
ne démontre aucune conformité.

**[P] Ce cas ne se constate que sur un audit complet** (garde 3 de §8.0). Sur un audit en
cours, un dénominateur nul signifie « rien n'est encore tranché », pas « rien n'est
applicable ».

**[P]** Sur un audit complet, ce cas déclenche un avertissement explicite : il révèle presque
toujours une erreur de saisie ou un abus du questionnaire de contexte. **Cet avertissement
n'est jamais émis sur un audit en cours.**

### 8.4 Page sans critère applicable

**[P]** `applicables_p = 0` : le taux de cette page est **non défini**. La page est exclue du
calcul du taux moyen (§7.2) et le rapport signale son exclusion.

**[P]** Si toutes les pages sont dans ce cas, le taux moyen est non calculable.

### 8.5 Processus à une seule page

**[P]** Cas valide. L'agrégation §5 s'applique sans effet observable. Ne pas traiter comme une
erreur.

### 8.6 Récapitulatif

| Situation | Résultat attendu |
|---|---|
| Aucune page | Non calculable |
| Aucun critère applicable sur l'échantillon | Taux global non calculable |
| Toutes les pages sans critère applicable | Taux moyen non calculable |
| Au moins un `INDETERMINE` | Fourchette, pas de taux |
| Aucun `INDETERMINE` | Taux définitifs |

**[P]** « Non calculable » est une valeur de retour à part entière du moteur, distincte de
zéro. Le type de retour doit la représenter explicitement, jamais par un `0`, un `null`
silencieux ou un `NaN` propagé.

---

## 9. Jeux de tests obligatoires

**[P]** Ces douze cas doivent être implémentés comme tests unitaires du moteur. Les valeurs
attendues sont normatives.

### T1 — Divergence des deux taux (cas canonique)

10 pages, 10 critères. Sur chaque page, 9 critères `C` et 1 `NC`. Le critère non conforme
diffère sur chaque page.

| Attendu | Valeur |
|---|---|
| Taux de chaque page | 90 % |
| Taux moyen | **90 %** |
| Taux global | **0 %** |

Ce test verrouille la différence entre les deux formules. S'il échoue, l'implémentation
confond les deux taux.

### T2 — Un `NC` unique invalide le critère

3 pages, 1 critère. `C` sur les pages 1 et 2, `NC` sur la page 3.

| Attendu | Valeur |
|---|---|
| Statut échantillon du critère | `NC` |
| Taux global | 0 % |

### T3 — `NA` partiel n'exclut pas le critère

3 pages, 1 critère. `NA` sur les pages 1 et 2, `C` sur la page 3.

| Attendu | Valeur |
|---|---|
| Statut échantillon | `C` |
| Applicables échantillon | 1 |
| Taux global | 100 % |

### T4 — `NA` total exclut le critère

3 pages, 2 critères. Critère A : `C` partout. Critère B : `NA` partout.

| Attendu | Valeur |
|---|---|
| Applicables échantillon | 1 |
| Taux global | 100 % |

Vérifie que le `NA` total sort bien du dénominateur, et **seulement** dans ce cas.

### T5 — Fourchette

10 critères applicables. 4 `C`, 2 `NC`, 4 `NT`.

| Attendu | Valeur |
|---|---|
| Borne basse | 4/10 = **40 %** |
| Borne haute | 8/10 = **80 %** |
| Taux définitif | Non produit |

### T6 — Agrégation processus

Processus P = pages 1 et 2. Critère X : `C` sur page 1, `NC` sur page 2.

| Attendu | Valeur |
|---|---|
| Statut effectif sur page 1 | `NC` |
| Statut effectif sur page 2 | `NC` |
| Taux de la page 1 | Calculé avec `NC`, pas avec `C` |

Vérifie que l'agrégation processus précède le calcul du taux de page.

### T7 — Ordre de priorité dans un processus

Processus P = pages 1, 2, 3. Critère X : `C`, `NC`, `NT`.

| Attendu | Valeur |
|---|---|
| Statut effectif sur les trois pages | `NT` |

Vérifie que `NT` prime sur `NC`.

### T8 — Précision d'arrondi au seuil

**Test unitaire de la fonction de comparaison au seuil**, sans passer par une configuration
d'audit.

| Entrée (taux exact) | Affichage attendu | État attendu |
|---|---|---|
| `0.4996` | 50,0 % | **Non conforme** |
| `0.49999` | 50,0 % | **Non conforme** |
| `0.50` | 50,0 % | Partiellement conforme |
| `0.9999` | 100,0 % | **Partiellement conforme** |
| `1.0` | 100,0 % | Totalement conforme |

**Pourquoi un test unitaire et non une configuration.** Aucun taux global ne peut tomber dans
l'intervalle [49,95 % ; 50 %) : le dénominateur est plafonné à 106, et la valeur la plus proche
sous le seuil est 52/105 = 49,52 %. La règle de §7.4 reste nécessaire — elle protège la
fonction de comparaison, et elle s'applique au **taux moyen**, dont le dénominateur n'est pas
plafonné — mais elle ne peut pas être éprouvée par une configuration d'audit.

Les deux dernières lignes sont aussi importantes que les premières : la conformité totale exige
100 % exact, jamais un arrondi à 100 %.

### T9 — Division par zéro

3 pages, 5 critères, tous `NA` partout.

| Attendu | Valeur |
|---|---|
| Taux global | Non calculable |
| Taux moyen | Non calculable |
| Avertissement | Émis |

### T10 — Page sans critère applicable

2 pages. Page 1 : 10 critères applicables, 8 `C`. Page 2 : tous `NA`.

| Attendu | Valeur |
|---|---|
| Taux page 1 | 80 % |
| Taux page 2 | Non défini |
| Taux moyen | **80 %** (page 2 exclue) |

### T11 — Échantillon vide

Aucune page. Le référentiel est chargé.

| Attendu | Valeur |
|---|---|
| Taux global | Non calculable |
| Taux moyen | Non calculable |
| Fourchette | **Non produite** |

Vérifie la garde 1 de §8.0 : l'échantillon vide prime sur tout le reste. Un résultat « entre
0 % et 100 % » constitue un échec.

### T12 — Audit vierge et audit partiellement non applicable

**Le test qui discrimine les deux lectures de la garde 3.**

*Cas A — audit vierge.* 3 pages, aucun résultat saisi.

| Attendu | Valeur |
|---|---|
| Fourchette | **0 % – 100 %** |
| Taux global | Non produit |
| Avertissement « aucun critère applicable » | **Non émis** |

*Cas B — que des `NA` saisis, le reste non testé.* 3 pages, 13 critères confirmés `NA`
(motif `INEXISTANT`), 93 critères non touchés.

| Attendu | Valeur |
|---|---|
| Fourchette | **0 % – 100 %** |
| Taux global | Non produit |
| Avertissement | **Non émis** |

*Cas C — audit complet, tous `NA`.* Identique à T9.

| Attendu | Valeur |
|---|---|
| Taux global | Non calculable |
| Avertissement | **Émis** |

Si A ou B produisent « non calculable » ou l'avertissement, l'implémentation a retenu la
lecture littérale de la garde 3 : c'est un échec.

---

## 10. Restitution réglementaire

### 10.1 État de conformité

**[N]** Trois états, déterminés par le **taux global** :

| Condition | État |
|---|---|
| Taux global exactement 100 % | **Conformité totale** |
| Taux global ≥ 50 % et < 100 % | **Conformité partielle** |
| Taux global < 50 % | **Non-conformité** |
| Taux global non calculable | **Aucun état affiché** (§10.1 bis) |
| Aucun résultat d'audit valide | **Non-conformité** (état réglementaire du service) |

**[P]** Le seuil est inclusif : 50,0 % exactement est une conformité partielle. La comparaison
porte sur la valeur exacte (§7.4).

**[P] Ne pas confondre les deux dernières lignes.** « Aucun résultat d'audit valide » décrit
l'état réglementaire d'un **service** qui n'a jamais été audité — c'est une règle sur le site,
pas sur un calcul. Elle ne signifie **jamais** qu'un taux non calculable vaut 0 % (§8.3).
Lorsque le taux est non calculable, l'outil n'affiche **aucun état de conformité** et explique
pourquoi.

**[P]** La conformité totale exige 100 %, pas un arrondi à 100 %.

**[N]** Ces mêmes états déterminent la mention obligatoire en page d'accueil du site audité :
« Accessibilité : totalement conforme / partiellement conforme / non conforme ».

### 10.2 Base de calcul et exclusions

**[P]** Le rapport expose systématiquement la base de calcul, avec les exclusions **ventilées
par motif** :

```
Base de calcul : 78 critères applicables sur 106
28 critères écartés — 20 sans objet, 4 cas particuliers, 3 exemptés, 1 dérogé
```

**[P]** Ne jamais agréger les motifs en un total unique. Un `EXEMPTE` et un `DEROGE` engagent
la responsabilité de l'organisme ; un `INEXISTANT` et un `CAS_PARTICULIER` non.

### 10.3 Conditions de déblocage de l'export « déclaration d'accessibilité »

**[P]** Les quatre conditions sont cumulatives :

1. aucun critère `INDETERMINE` (audit complet) ;
2. **taux global calculable** — au moins un critère applicable sur l'échantillon ;
3. drapeau de représentativité vrai (`DOMAIN.md` §9) ;
4. métadonnées de déclaration renseignées.

**[P] Condition 2.** Un audit dont tous les critères seraient non applicables satisfait
« aucun `INDETERMINE` » et serait donc `COMPLET`, sans qu'aucun taux existe. Sans cette
condition, il deviendrait `DECLARABLE` avec un taux non calculable.

**[P] Condition 4 — seuil précis.** Les trois listes de `contexteTechnique` — `technologies`,
`baseReference`, `outils` — comportent chacune **au moins une entrée non vide**. Aucune autre
exigence de contenu.

**[P]** Si une condition manque, l'export de déclaration est indisponible et l'outil **indique
précisément laquelle et comment y remédier** (`DOMAIN.md` §11).

**[P]** L'export du **rapport d'audit** n'est soumis à aucune de ces conditions. Il reste
disponible en permanence, assorti des avertissements correspondants, y compris dans le fichier
exporté.

---

## 11. Interdictions

**[P]** Ces règles n'admettent aucune exception. Elles visent explicitement les modifications
qu'un développeur ou un agent pourrait juger « cohérentes ».

| Interdit | Raison |
|---|---|
| Pondérer les critères | Aucune pondération n'existe dans le référentiel |
| Pondérer les pages dans le taux moyen | Contraire à la définition normative |
| Faire entrer les tests dans un calcul | Les tests sont informatifs (`DOMAIN.md` §6) |
| Compter un `NT` comme `C` ou comme `NA` | Fabrique de la conformité |
| Retourner 0 % ou 100 % en cas de division par zéro | Affirme un résultat non démontré |
| Arrondir avant une comparaison de seuil | Franchit le seuil réglementaire à tort |
| Exclure un critère sans motif enregistré | Sortie non traçable de la base de calcul |
| Persister un taux comme source de vérité | Divergence possible avec les résultats |
| Afficher un taux sur un audit incomplet | Illusion de conformité |
| Afficher le taux moyen aussi visiblement que le global | Le lecteur retient le plus flatteur |
| Inférer un `NA` depuis le questionnaire sans confirmation | Gonfle le taux à l'insu de l'auditeur |

---

## 12. Journal

| Date | Modification |
|---|---|
| — | Création. Fondé sur `DOMAIN.md` après vérification en source primaire (RGAA 4.1, §1.5.4, 1.5.5, 1.6.1, 1.8.1). |
| — | Revue préalable : ordre des gardes fixé (§8.0), agrégation processus corrigée — les pages `NA` gardent leur statut (§5, ADR-33), T8 respécifié en test unitaire, T11 ajouté, condition « taux calculable » ajoutée au déblocage (§10.3), désambiguïsation de « aucun résultat d'audit valide » (§10.1). |
| — | Deuxième revue : ordre des gardes corrigé — la fourchette prime sur la division par zéro (§8.0, §8.3, ADR-35) ; T12 ajouté ; T10/T11 réordonnés ; bornes d'état de conformité rendues exactes (§10.1). |
