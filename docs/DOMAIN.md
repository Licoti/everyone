# DOMAIN.md — Modèle de domaine

> **Statut : source de vérité.**
> Ce document définit le vocabulaire, les entités et les règles métier de la plateforme.
> Il ne doit pas être modifié pour accommoder une contrainte d'implémentation ou d'interface.
> En cas de contradiction entre ce document et le code, c'est le code qui est en erreur.
> Toute modification doit être précédée d'une décision consignée dans `DECISIONS.md`.

---

## 1. Convention de lecture

Chaque règle de ce document est marquée par son origine :

| Marque | Signification |
|---|---|
| **[N]** | **Normatif.** Issu du RGAA. Non négociable. Le modifier produit un résultat faux. |
| **[P]** | **Choix produit.** Notre décision. Révisable via `DECISIONS.md`. |
| **[?]** | **À vérifier.** Affirmation non confirmée en source primaire. Ne pas implémenter sans vérification. |

Cette distinction est le principe le plus important du document. La confusion entre les deux
est la principale cause de dérive dans un outil d'audit : une règle normative traitée comme
un choix produit rend le résultat faux ; un choix produit traité comme normatif fige
inutilement le produit.

---

## 2. Positionnement

**[P]** La plateforme est un **outil de saisie d'audit d'accessibilité en local**.

Ce qu'elle est :
- un support structuré pour dérouler les critères d'un référentiel ;
- un calculateur de conformité conforme à la méthode du référentiel ;
- un producteur de rapport traçable ;
- un outil pédagogique qui explique ce qu'il mesure.

Ce qu'elle n'est pas :
- un analyseur automatique de pages web (aucune interaction avec le site audité) ;
- un producteur d'audit opposable **par défaut** (voir §9, représentativité) ;
- un outil de collaboration ou de gestion d'équipe (V1).

**[N] L'auto-évaluation est une modalité légale reconnue.** Le RGAA prévoit explicitement que
l'audit peut être effectué par l'organisme lui-même ou par un tiers. Les exigences portent sur
la **fiabilité** et la **représentativité** de l'évaluation, non sur l'identité de l'auditeur.

**[P] Conséquence.** L'outil n'est pas cantonné à l'indicatif. Un audit rigoureux, mené sur un
échantillon représentatif et complet, peut alimenter une déclaration d'accessibilité. La
portée du résultat dépend de la qualité de l'audit, pas de la nature de l'outil. L'outil doit
donc rendre cette frontière lisible plutôt que de la préjuger (voir §9).

**[P]** L'utilisateur cible n'est pas nécessairement un expert du référentiel. L'outil doit
supposer une connaissance partielle et compenser par l'explication (voir §11).

---

## 3. Vocabulaire

Ces termes sont contraignants. Le code, l'interface et la documentation doivent les employer
sans synonyme ni traduction approximative.

| Terme | Définition | Origine |
|---|---|---|
| **Référentiel** | Corpus normatif complet : une liste de critères, une méthode d'évaluation et une méthode de calcul. En V1 : RGAA. | [N] |
| **Version de référentiel** | Identifiant précis du corpus utilisé (ex. « RGAA 4.1 »). Un audit est figé sur une version. | [P] |
| **Thématique** | Regroupement de critères par sujet. Le RGAA en compte 13. | [N] |
| **Critère** | Unité d'évaluation. Le RGAA 4.1 en compte 106. **C'est l'unité de notation.** | [N] |
| **Test** | Condition de vérification d'un critère. Le RGAA 4.1 en compte 258. **Informatif dans cet outil, jamais scorant.** | [P] |
| **Site** | Le service numérique audité. Identifié par une URL racine. | [P] |
| **Page** | Une URL incluse dans l'audit. | [N] |
| **Échantillon** | L'ensemble des pages retenues pour l'audit. | [N] |
| **Audit** | Une campagne d'évaluation d'un site, sur un échantillon, avec un référentiel versionné. | [P] |
| **Résultat** | Le statut attribué à un couple (critère, page). **Unité de saisie.** | [N] |
| **Constat** | La documentation d'un résultat non conforme : description, recommandation, preuves. | [P] |
| **Statut** | Valeur d'un résultat : Conforme, Non conforme, Non applicable, Non testé. | [N] |
| **Base de calcul** | Le nombre de critères applicables. Dénominateur des taux. | [N] |
| **Taux de conformité global** | Taux calculé sur l'ensemble de l'échantillon. Seul taux faisant foi. | [N] |
| **Taux moyen de conformité** | Moyenne des taux par page. Indicateur de suivi. | [N] |

**Vocabulaire proscrit** : « score », « note » **au sens d'une notation**, « pourcentage
d'accessibilité », « conformité partielle » (hors du sens réglementaire), « validé » /
« invalidé » en interface. Employer « taux de conformité » et les quatre statuts.

**[P] Portée exacte de l'interdiction de « note ».** Elle vise le sens *notation* uniquement.
Les emplois documentaires restent légitimes et attendus : `Page.notes`, `notesTechniques[]`,
« Notes techniques » en interface. Le contrôle de vocabulaire du lot 0 ne doit donc pas
interdire la sous-chaîne, mais les seuls emplois de notation (`noter`, `notation`, `noteGlobale`
et assimilés).

**[P]** Le terme « score » est banni de l'interface et du code. Il suggère une mesure de
qualité globale, alors qu'un taux de conformité mesure le respect d'une liste de critères.
Un site peut être conforme à 100 % et rester difficile à utiliser.

---

## 4. Entités et relations

```
Référentiel (version figée)
    └── Thématique
            └── Critère
                    └── Test          [informatif]

Audit
 ├── métadonnées (nom, contexte, dates)
 ├── site (nom, URL racine)
 ├── référentiel + version           [figé à la création]
 ├── contexte technique              [technologies, base de référence, outils]
 ├── Page[]                          [l'échantillon]
 ├── Processus[]                     [regroupements de pages, optionnel]
 ├── Résultat[]                      [un par couple (critère, page) évalué]
 └── Conformité                      [dérivée, jamais stockée comme vérité]

Résultat
 ├── critère
 ├── page
 ├── statut                          [C | NC | NA | NT]
 ├── motif de NA                     [obligatoire si NA]
 ├── cas particulier invoqué         [obligatoire si motif CAS_PARTICULIER]
 ├── justification                   [obligatoire si motif EXEMPTE ou DEROGE]
 ├── tests en échec[]                [informatif, optionnel]
 ├── constat                         [si NC]
 └── horodatage
```

**[P]** La conformité (les deux taux, les compteurs, le drapeau de représentativité) est
**toujours calculée à la demande** à partir des résultats. Elle n'est jamais persistée comme
source de vérité. Une valeur de taux stockée peut diverger des résultats ; une valeur
calculée ne le peut pas.

**[P]** Un `Résultat` n'existe pas tant que l'auditeur n'a rien saisi. L'absence de résultat
équivaut au statut **Non testé** ; il n'est pas nécessaire de matérialiser 106 × N lignes
vides à la création de l'audit.

---

## 5. Statuts

**[N]** Quatre statuts, et quatre seulement en V1.

| Statut | Code | Signification | Effet sur le calcul |
|---|---|---|---|
| **Conforme** | `C` | Le critère est respecté sur cette page. | Numérateur + dénominateur |
| **Non conforme** | `NC` | Le critère n'est pas respecté sur cette page. | Dénominateur seul |
| **Non applicable** | `NA` | Le critère n'a pas d'objet sur cette page. | **Exclu du dénominateur** |
| **Non testé** | `NT` | L'auditeur ne s'est pas encore prononcé. | Voir §8 (audit incomplet) |

**[P]** `NT` est l'état initial de tout résultat. Il ne doit **jamais** être assimilé à
`C` ni à `NA`, ni dans le calcul, ni dans l'affichage, ni par défaut.

**[N] Il n'existe pas de statut « dérogation ».** La dérogation pour charge disproportionnée
n'est pas un statut : c'est l'un des trois **motifs** de non-applicabilité (voir §5.1).

### 5.1 Motifs de non-applicabilité

**[P] Quatre motifs dans ce modèle.** Trois correspondent aux raisons énoncées par le RGAA
pour qu'un critère ne soit pas applicable ; le quatrième, `CAS_PARTICULIER`, correspond aux cas
particuliers du référentiel, qui produisent la même conséquence par un autre chemin normatif.
Ce regroupement en une énumération unique est un choix de modélisation, pas une citation.

Énumération exhaustive et fermée :

| Motif | Description |
|---|---|
| `INEXISTANT` | Le critère concerne un contenu ou une fonctionnalité absent de la page. |
| `CAS_PARTICULIER` | Le critère invoque un cas particulier prévu par le référentiel, et ce cas est présent. |
| `EXEMPTE` | Le critère concerne un contenu exempté, hors du champ de l'obligation légale. |
| `DEROGE` | Le critère concerne un contenu sous dérogation pour charge disproportionnée **accompagné d'une alternative numérique accessible**. |

**[N] Les cas particuliers sont une source normative de non-applicabilité.** Ils répertorient
les situations où il n'est jamais possible de rendre un contenu accessible. Lorsqu'un critère
invoque un cas particulier et que celui-ci est présent, le critère est non applicable pour ce
contenu. Exemple : une image utilisée comme CAPTCHA, où toute alternative pertinente
détruirait l'objet du test.

**[P]** Un `NA` motivé par `CAS_PARTICULIER` **référence le cas invoqué** dans le référentiel
(`REFERENTIELS.md` §3). La justification textuelle libre n'est alors pas exigée : le
référentiel fait foi.

**[P]** Ce motif est probablement le plus fréquent après `INEXISTANT`. L'interface doit
présenter les cas particuliers d'un critère **au moment de statuer**, et non dans une section
documentaire repliée : un cas particulier ignoré produit un `NC` qui aurait dû être un `NA`.

**[N] Garde-fou normatif.** Si le contenu soumis à dérogation ne propose **pas** d'alternative
numérique accessible, les critères concernés sont **applicables**. La dérogation seule ne
retire donc rien de la base de calcul.

**[P]** Le motif est **obligatoire** dès lors qu'un résultat est `NA`. Un `NA` sans motif est
un état invalide, refusé à la saisie.

Justification : ce n'est pas une contrainte administrative. La déclaration d'accessibilité
distingue explicitement trois catégories de contenus non accessibles — non-conformités,
dérogations pour charge disproportionnée, contenus non soumis à l'obligation. Sans le motif,
la déclaration n'est pas productible. Le motif rend en outre visible et attribuable chaque
sortie de la base de calcul (voir §10).

---

## 6. Granularité de la saisie

**[P]** La saisie se fait **au niveau du critère**, pour un couple (critère, page).

Justification : la grille d'audit officielle enregistre un statut par critère et par page.
Aligner le modèle sur l'artefact normatif de sortie supprime tout risque de décalage à
l'export, et divise par ~2,4 la surface de saisie.

**[P]** Les **tests** associés à un critère sont affichés à titre informatif. L'auditeur peut
pointer ceux qui échouent. Cette information :
- enrichit le constat et peut pré-remplir sa description ;
- n'entre **jamais** dans le calcul d'un taux, quel qu'il soit ;
- est facultative : un audit sans aucun test pointé est parfaitement valide.

> **Règle destinée à l'implémentation.** Un développeur ou un agent constatant que les tests
> sont saisis mais non calculés pourra juger cela incohérent. Ce n'est pas une incohérence,
> c'est la règle. Ne pas « corriger ».

**[P] Limite assumée.** Certains critères comportent des tests dont l'applicabilité varie
indépendamment. À cette granularité, le `NA` est un jugement humain global sur le critère,
non décomposable. L'outil suit la granularité de la grille officielle ; l'appréciation de la
non-applicabilité relève de l'auditeur.

---

## 7. Règles d'agrégation

**[N]** Trois niveaux d'agrégation, dans cet ordre : page → processus → échantillon.

### 7.0 Processus

**[N]** Lorsqu'une page fait partie d'un **processus** (formulaire multi-étapes, transaction,
prise de rendez-vous), un critère n'est validé pour cette page que s'il est validé pour
**toutes les pages du processus**.

**[N]** L'ensemble des pages constituant un processus doit figurer dans l'échantillon.

**[P]** Une page peut être rattachée à un processus. Le processus est une entité de
l'échantillon, pas du référentiel. Le statut retenu pour une page appartenant à un processus
est le statut agrégé du processus, jamais son statut isolé.

### 7.1 Statut d'un critère au niveau de l'échantillon

**[N]** Un critère n'est conforme sur l'échantillon que s'il l'est sur **toutes** les pages
où il s'applique. Un critère est applicable sur l'échantillon dès lors qu'il l'est sur **au
moins une** page ; il n'est non applicable que s'il l'est sur toutes les pages sans exception.

| Situation sur l'échantillon | Statut échantillon | Base de calcul |
|---|---|---|
| `C` partout où applicable | Conforme | Inclus |
| Au moins un `NC` | Non conforme | Inclus |
| `NA` sur **toutes** les pages | Non applicable | **Exclu** |
| `NA` sur certaines pages, `C` sur les autres | Conforme | Inclus |
| Au moins un `NT` | Indéterminé (voir §8) | Voir §8 |

Le troisième cas est le **seul** qui retire un critère de la base de calcul.

**[P]** Le statut d'un critère au niveau échantillon est **toujours dérivé**, jamais saisi.
Aucune interface ne doit permettre de le fixer directement.

### 7.2 Les deux taux

**[N] Taux de conformité global** — calculé sur l'ensemble de l'échantillon :

```
taux global = critères conformes sur l'échantillon / critères applicables sur l'échantillon
```

Base de calcul fixe, plafonnée au nombre de critères du référentiel (106 pour RGAA 4.1).
C'est le seul taux qui fait foi et le seul qui figure dans une déclaration d'accessibilité.

**[N] Taux moyen de conformité** — calculé page par page, puis moyenné :

```
taux d'une page = critères conformes sur la page / critères applicables sur la page
taux moyen      = moyenne des taux de toutes les pages de l'échantillon
```

**[N]** Les deux taux mesurent des choses différentes et divergent fortement. Exemple
canonique : 10 pages, 10 critères, un critère non conforme différent sur chaque page →
taux moyen 90 %, taux global 0 %. Le taux moyen est **systématiquement supérieur** au taux
global.

**[P] Règles de restitution :**

| | Taux global | Taux moyen |
|---|---|---|
| Rôle | Mesure de conformité | Indicateur d'avancement des corrections |
| Place dans le rapport | En tête, seul, dominant | Section secondaire « suivi » |
| Affichage côte à côte | **Interdit** | **Interdit** |
| Export « déclaration d'accessibilité » | Obligatoire | **Interdit** |

Justification du cantonnement : le taux moyen est sensible à la composition de l'échantillon
et au mode de traitement des non-conformités récurrentes ; il est manipulable. Le taux global
ne l'est pas. Les afficher ensemble sans hiérarchie produit un rapport ambigu où le lecteur
retiendra le chiffre le plus flatteur.

### 7.3 Seuils réglementaires

**[N]** La déclaration d'accessibilité retient trois états, sur la base du **taux global** :

| Taux global | État |
|---|---|
| Exactement 100 % | Totalement conforme |
| Au moins 50 % et strictement moins de 100 % | Partiellement conforme |
| Moins de 50 % | Non conforme |

**[P]** Les bornes sont exactes, jamais arrondies (`SCORING.md` §7.4). Un taux de 99,99 % est
une conformité partielle, pas totale.

**[N]** Seuil confirmé en source primaire (RGAA 4.1.2, obligations de déclaration). Le seuil
est **inclusif** : 50,0 % exactement relève de la conformité partielle.

---

## 8. Audit incomplet : la fourchette de conformité

**[P]** Tant qu'au moins un résultat est `NT`, **aucun taux n'est affiché**. L'outil affiche
une **fourchette** :

```
borne basse = tous les NT comptés Non conforme
borne haute = tous les NT comptés Conforme
```

```
Conformité provisoire : entre 41 % et 68 %
38 critères restent à tester
```

La fourchette se resserre à mesure que l'audit avance et devient un point unique lorsqu'il
ne reste aucun `NT`. Le taux définitif et l'export de déclaration ne sont débloqués qu'à ce
moment.

Justification : calculer un taux sur les seuls critères tranchés produit un chiffre faux et
flatteur pendant l'essentiel de la durée d'usage. La fourchette est mathématiquement honnête
et rend structurellement impossible la capture d'écran d'un « 68 % » sur un audit à moitié
rempli.

**[P] Corollaire.** La **progression** (part de l'audit réalisée) et la **conformité** sont
deux mesures distinctes, jamais présentées dans le même composant, jamais dans la même unité
visuelle. « 72 % de l'audit est terminé » ne signifie pas « 72 % de conformité ».

---

## 9. Échantillon et représentativité

**[N] Pages obligatoires** — l'échantillon porte au moins sur ces pages, **lorsqu'elles
existent** :

1. page d'accueil (point d'entrée principal du service) ;
2. page contact (informations ou formulaire de contact) ;
3. page mentions légales ;
4. page accessibilité (contenant la déclaration d'accessibilité) ;
5. page plan du site ;
6. page d'aide ;
7. page d'authentification.

**[N] Pages additionnelles** — s'y ajoutent, lorsqu'elles existent :

- au moins une page pertinente par type de service fourni et par utilisation principale
  prévue, **y compris la fonctionnalité de recherche** ;
- au moins un document téléchargeable pertinent par type de service ;
- **l'ensemble des pages constituant un processus** (voir §7.0) ;
- des exemples de pages d'aspect sensiblement distinct ou de type de contenu différent
  (tableaux de données, éléments multimédia, illustrations, formulaires…).

**[N] Pages aléatoires** — s'ajoutent enfin des pages sélectionnées au hasard représentant
**au moins 10 %** des pages de l'échantillon décrit ci-dessus.

**[N]** La sélection et le nombre de pages doivent être représentatifs du service. Le nombre
de visiteurs par page peut être pris en compte.

**[N] L'échantillon est défini par sa composition, jamais par un effectif.** Le référentiel ne
fixe aucun nombre minimal ou maximal de pages. Toute règle du type « au moins N pages » serait
un critère inventé.

**[N]** Les pages obligatoires ne sont exigées que **lorsqu'elles existent**. Une page absente
du site ne rend pas l'échantillon non représentatif.

**[P]** Cas structurel : un site audité pour la première fois n'a pas encore de page
« déclaration d'accessibilité ». Son absence est l'état normal d'un premier audit et ne doit
jamais invalider la représentativité.

**[N]** Le référentiel **ne fixe aucun plafond** au nombre de pages. La limite de 20 pages
souvent citée provient de la grille de calcul DINUM, qui est un outil et non une norme.

**[P]** Ces règles sont **indicatives et non bloquantes** dans l'outil. Un utilisateur peut
auditer trois pages s'il le souhaite. L'outil informe, il n'interdit pas.

**[P] Le drapeau de représentativité porte sur les seules pages obligatoires.**

```
représentatif = pour chacune des 7 pages obligatoires,
                elle est présente dans l'échantillon
                OU déclarée inexistante sur le site
```

**[P] Périmètre volontairement restreint.** Les autres règles de composition — une page par
type de service, un document téléchargeable, les pages d'aspect distinct, les 10 % de pages
aléatoires — ne sont **pas calculables** à partir du modèle de données : elles supposent une
connaissance du site que l'outil n'a pas. Les inventer produirait un drapeau faux.

**[P]** Ces règles non calculables sont néanmoins **affichées comme recommandations** dans
l'étape Échantillon, sans entrer dans le calcul du drapeau. L'interface indique explicitement
que le drapeau ne couvre que les pages obligatoires, afin qu'un drapeau vert ne soit pas lu
comme une garantie de représentativité complète.

**[P] Appariement.** Une page de l'échantillon satisfait une page obligatoire par son champ
`type`, **jamais par son URL**. Le type est donc requis dès lors que la page tient un rôle
obligatoire.

| Drapeau | Conséquence |
|---|---|
| Vrai | Le rapport peut servir de base à une déclaration d'accessibilité (sous réserve des autres conditions). |
| Faux | Le rapport porte un avertissement de portée, en tête et **dans le fichier exporté**. |

**[P]** Un échantillon non représentatif ne bloque **jamais** la production du rapport. Il en
change la portée déclarée, pas la disponibilité.

**[P] Formulation de l'avertissement** (dans le rapport et son export) : le résultat porte
sur les pages auditées et non sur l'ensemble du service ; il ne peut pas fonder une
déclaration d'accessibilité en l'état.

**[N] L'indépendance de l'auditeur n'est pas exigée.** Le RGAA autorise explicitement
l'auto-évaluation. L'outil ne doit ni exiger ni suggérer le recours à un tiers. Les exigences
normatives portent sur la fiabilité de l'évaluation et la représentativité de l'échantillon.

**[N] Éléments à documenter pour la déclaration.** La déclaration d'accessibilité exige de
renseigner, en plus des résultats :

- les technologies utilisées pour la réalisation du site audité ;
- la **base de référence** : combinaisons navigateur / lecteur d'écran utilisées pour les
  tests de restitution ;
- les outils utilisés lors de l'évaluation ;
- la liste des pages ayant fait l'objet de la vérification.

**[P]** Ces informations sont des métadonnées de l'audit. Sans elles, l'export de déclaration
n'est pas productible. Elles sont saisies à la configuration de l'audit, modifiables ensuite.

---

## 10. Applicabilité et non-applicabilité

C'est le point le plus sensible du domaine : **tout critère retiré de la base de calcul
augmente mécaniquement le taux.**

### 10.1 Principe fondamental

**[P]** Aucun critère ne sort de la base de calcul sans un **acte explicite, attribuable et
visible dans le rapport**.

### 10.2 Questionnaire de contexte

**[P]** L'outil peut interroger l'utilisateur sur le contenu de chaque page (présence de
vidéos, formulaires, tableaux, contenus audio, composants interactifs…).

**[P]** Ce questionnaire est rattaché à **la page**, pas à l'audit. Un formulaire peut
n'exister que sur une page de l'échantillon.

**[P] La correspondance entre contexte et critères est un contenu éditorial**, pas une donnée
du référentiel. Elle est versionnée à part (`REFERENTIELS.md` §5.1) et n'a aucune autorité
normative.

**[P]** Les réponses produisent des **suggestions**, jamais des statuts :

| Interdit | Requis |
|---|---|
| La réponse écrit un `NA` | La réponse marque le critère « probablement non applicable » |
| Le critère disparaît de l'audit | Le critère est **replié**, et reste `NT` |
| Le `NA` entre au dénominateur immédiatement | Le `NA` n'existe qu'après **confirmation explicite** |

**[P]** Le questionnaire ne peut suggérer que le motif `INEXISTANT`. Les motifs `EXEMPTE` et
`DEROGE` relèvent d'une appréciation juridique et ne sont **jamais** suggérés par l'outil :
ils sont saisis à l'initiative de l'auditeur, avec justification obligatoire.

Une action groupée (« confirmer les 12 critères Multimédia comme non applicables ») est
autorisée : elle reste un acte conscient, daté et attribuable.

Justification : la prémisse du questionnaire est une déclaration non vérifiée. Un champ de
recherche oublié dans un en-tête peut écarter toute la thématique Formulaires — une douzaine
de critères hors du dénominateur, sans que personne ne le voie.

### 10.3 Exposition des exclusions

**[P]** Le rapport affiche systématiquement la base de calcul et le détail des exclusions :

```
Base de calcul : 78 critères applicables sur 106
28 critères écartés — 20 sans objet, 4 cas particuliers, 3 exemptés, 1 dérogé
```

**[P]** Les exclusions sont ventilées **par motif**, jamais agrégées en un total unique. Un
`EXEMPTE` et un `DEROGE` engagent la responsabilité de l'organisme ; un `INEXISTANT` et un
`CAS_PARTICULIER` non.

---

## 11. Principe pédagogique

**[P]** L'outil suppose une connaissance partielle du référentiel. Partout où il signale un
problème, une limite ou une non-conformité méthodologique, il applique la même structure :

```
1. Ce qui est constaté       — factuel, sans jugement
2. Pourquoi cela pose problème — le raisonnement, pas l'argument d'autorité
3. Ce qu'il faut faire        — actionnable
```

**[P] Conséquence structurelle : les contenus explicatifs sont de la donnée versionnée**, au
même titre que le référentiel. Ils ne sont pas des chaînes de caractères dans les composants.
Sinon ils deviennent impossibles à relire, corriger, auditer ou traduire.

**[P]** Ton : explicatif, jamais moralisateur. L'outil rend un raisonnement visible ; il ne
sanctionne pas l'utilisateur.

---

## 12. Constat

**[P]** Un résultat `NC` peut porter un constat. Deux champs **distincts** :

| Champ | Nature |
|---|---|
| **Description de l'anomalie** | Factuel, daté, lié à la page. Ce qui a été observé. |
| **Recommandation** | Préconisation. Peut évoluer indépendamment du constat. |

Ne pas fusionner : ce sont deux natures d'information et un champ unique devient un
fourre-tout que personne ne relit.

**[P]** Un constat peut porter des **preuves** : extrait de code, description textuelle de
l'emplacement, capture d'écran fournie par l'auditeur. Toutes saisies manuellement — l'outil
n'interagit pas avec le site audité. Les champs doivent être conçus comme de la saisie
manuelle assumée, pas comme des emplacements en attente d'automatisation.

**[P]** L'outil **ne fournit pas de bibliothèque de recommandations pré-rédigées**. Une
recommandation générique appliquée à un contexte particulier est souvent fausse, et un tel
corpus vieillit mal. L'outil renvoie vers les notes techniques du référentiel et la
documentation W3C.

---

## 13. Cycle de vie et intégrité

**[P]** Un audit est **figé sur une version de référentiel** à sa création. La sortie d'une
nouvelle version du référentiel ne migre **jamais** un audit existant. Un audit doit rester
interprétable dans le temps.

**[P]** Les données de l'audit sont **locales par défaut**. Aucun envoi vers un serveur sans
action explicite de l'utilisateur.

**[P]** Le local-first est une responsabilité autant qu'une promesse : un audit se déroule
sur plusieurs jours et un nettoyage de cache le détruit. L'outil doit informer l'utilisateur
de la localisation de ses données et de la fragilité de ce stockage. Les modalités
techniques relèvent de `ARCHITECTURE.md`.

---

## 14. Hors périmètre V1

Ces éléments ne sont pas dans le domaine V1. Ne pas les anticiper dans le code, mais ne pas
rendre leur ajout structurellement impossible.

- Référentiel WCAG comme mode d'audit autonome
- Vue WCAG dérivée d'un audit RGAA
- Ré-audit et comparaison entre campagnes
- Plan de correction regroupé par problème et priorisé
- Tests automatisés (axe-core ou équivalent)
- Audit d'éco-conception
- Collaboration, comptes, synchronisation

---

## 15. Vérifications effectuées

Source primaire : **RGAA 4.1, décembre 2020**, sections 1.2 à 1.8
(`accessibilite.numerique.gouv.fr/doc/RGAA-v4.1.pdf`).

| # | Point | Verdict |
|---|---|---|
| 1 | Plafond de 20 pages | **Non normatif.** Aucun plafond dans le référentiel (§9). |
| 2 | Statut « dérogation » | **Inexistant.** La dérogation est un motif de `NA` (§5.1). |
| 3 | Liste des pages obligatoires | **Confirmée**, sept pages + additionnelles + 10 % aléatoires (§9). |
| 4 | Seuil de 50 % | **Normatif.** Confirmé pour la déclaration et la mention d'accueil (§7.3). |
| 5 | Indépendance de l'auditeur | **Non exigée.** L'auto-évaluation est explicitement autorisée (§9). |

### Points restant à vérifier

| Point | Impact |
|---|---|
| Contenu exact de la grille de calcul DINUM | Format d'export, cohérence avec le taux calculé |
| Liste des huit catégories de contenus exemptés | Aide à la saisie du motif `EXEMPTE` |
| Version en vigueur du référentiel (4.1 vs 4.1.2) | Identifiant de version des données |

---

## 16. Journal

| Date | Modification |
|---|---|
| — | Création. Décisions issues du cadrage initial, consignées dans `DECISIONS.md`. |
| — | Vérification en source primaire (RGAA 4.1). Corrections : auto-évaluation légale (§2, §9), dérogation comme motif de `NA` (§5.1), agrégation au niveau processus (§7.0), liste normative des pages d'échantillon (§9), métadonnées de déclaration (§9). |
| — | Revue préalable : représentativité restreinte aux pages obligatoires (§9, ADR-30), quatre motifs de `NA` explicités (§5.1), seuil de 50 % confirmé `[N]` (§7.3), portée de l'interdiction de « note » restreinte (§3). |
| — | Deuxième revue : bornes d'état de conformité rendues exactes (§7.3) — l'intervalle (99 ; 100) n'était couvert par aucun état. |
