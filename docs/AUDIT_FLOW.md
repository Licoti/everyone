# AUDIT_FLOW.md — Parcours et états

> **Statut : dérivé.**
> Ce document découle de `DOMAIN.md` et `SCORING.md`. En cas de contradiction, ce sont eux
> qui priment.
> Il décrit le parcours, les états et les règles d'affichage. Il ne décrit ni les maquettes,
> ni les composants, ni l'architecture technique.

**Destinataire principal : la phase de conception UX/UI.**

---

## 1. Vue d'ensemble

```
Accueil
   │
   ├── Reprendre un audit
   ├── Importer un audit
   └── Créer un audit
              │
    ┌─────────┴─────────────────────────────────┐
    │  CONFIGURATION (étapes 1 à 3, révisables) │
    └─────────┬─────────────────────────────────┘
              │
        1. Identité de l'audit
        2. Échantillon (pages, contexte, processus)
        3. Métadonnées techniques
              │
              ▼
        4. Réalisation de l'audit          ← le cœur
              │
              ▼
        5. Rapport
              │
              ▼
        6. Exports
```

**[P] Le parcours est séquentiel à la première visite, libre ensuite.** Après un premier
passage, l'utilisateur navigue directement vers n'importe quelle étape. Un audit se déroule
sur plusieurs jours : imposer une progression linéaire à chaque reprise serait inutilisable.

**[P] Aucune étape n'est bloquante.** Un échantillon incomplet, un contexte non renseigné, des
métadonnées absentes n'empêchent jamais d'avancer. Ils conditionnent uniquement la portée du
résultat et la disponibilité de l'export de déclaration.

**[P] Trois étapes de configuration, pas quatre.** Le contexte d'une page est une propriété de
cette page, saisie en même temps qu'elle (§6.5). En faire une étape distincte allongerait le
parcours avant le travail réel, pour une information qui n'a qu'un rôle de confort d'affichage.

---

## 2. États de l'audit

**[P]** L'état est **calculé**, jamais saisi ni stocké.

**[P] Gardes ordonnées.** L'état est le premier de la liste dont la condition est satisfaite.
Sans cet ordre, un audit sans page satisferait à la fois `BROUILLON` (aucun résultat) et
`COMPLET` (aucun `INDETERMINE`).

| # | État | Condition | Ce qui est disponible |
|---|---|---|---|
| 1 | `VIDE` | Aucune page dans l'échantillon | Configuration seule |
| 2 | `BROUILLON` | Aucun résultat saisi | Configuration |
| 3 | `EN_COURS` | Au moins un `INDETERMINE` | Fourchette, rapport partiel |
| 4 | `COMPLET` | Aucun `INDETERMINE` | Taux définitifs, rapport, export d'audit |
| 5 | `DECLARABLE` | `COMPLET` **et** les quatre conditions de `SCORING.md` §10.3 | Export de déclaration |

**[P] `DECLARABLE` exige quatre conditions**, pas trois : audit complet, **taux global
calculable**, échantillon représentatif, métadonnées renseignées. La deuxième écarte le cas
d'un audit complet dont tous les critères seraient non applicables.

**[P]** L'état `VIDE` n'est pas une erreur : c'est l'état normal d'un audit qu'on vient de
créer.

**[P]** Ces états ne sont pas des jalons à franchir mais une lecture de la situation. Aucun
n'est présenté comme un objectif à atteindre — sauf `DECLARABLE`, quand l'utilisateur cherche
explicitement à publier.

---

## 3. Bandeau permanent

**[P]** Visible sur toutes les étapes après la création :

| Élément | Règle |
|---|---|
| Nom de l'audit et du site | — |
| Référentiel et version | Figés, non modifiables |
| **Progression** | Voir §3.1. Jamais un pourcentage isolé |
| **Conformité** | Fourchette si `EN_COURS`, taux global si `COMPLET` |
| Indicateur de sauvegarde locale | Date de dernière écriture |

**[P] Contrainte opposable au design : progression et conformité ne partagent jamais le même
composant, ni la même unité visuelle, ni la même couleur.** C'est la confusion la plus
probable et la plus dommageable du produit. Si les deux doivent coexister dans un bandeau,
elles doivent être visuellement dissociées sans ambiguïté.

**[P]** Enregistrement automatique et permanent. Aucun bouton « enregistrer ». L'utilisateur
doit savoir en permanence que ses données sont locales et sauvegardées.

### 3.1 Unité de progression

**[P] L'unité de progression est l'évaluation, c'est-à-dire un couple (critère, page).** C'est
l'unité de saisie réelle (`DOMAIN.md` §4). Le total est donc :

```
total des évaluations = nombre de critères × nombre de pages
```

**[P] La multiplication doit être explicite dans le libellé.** Un dénominateur supérieur au
nombre de critères du référentiel est correct, mais incompréhensible sans son origine — le
lecteur croira à une erreur, ou pire, croira que le RGAA compte plus de critères qu'il n'en a.

```
142 / 318 évaluations        ← ambigu, à proscrire
142 / 318 évaluations (106 critères × 3 pages)   ← correct
```

**[P]** Un second compteur, dérivé, est utile en vue « par critère » : le nombre de critères
**entièrement** traités, c'est-à-dire dont toutes les pages sont statuées. Il se rapporte au
nombre de critères du référentiel et ne prête donc à aucune confusion.

**[P]** Ne jamais afficher les deux compteurs sans les distinguer nettement : ils ont des
dénominateurs différents et progressent à des rythmes différents.

---

## 4. Accueil

**[P] Contenu** : liste des audits locaux (nom, site, état, conformité, dernière
modification), création, import.

**[P] État vide** — premier usage. Explique en quelques lignes : ce que fait l'outil, ce qu'il
ne fait pas (il n'analyse pas le site), et le principe local-first. Sans emphase ni
argumentaire commercial.

**[P] Avertissement de persistance.** Les données vivent dans le navigateur. Un nettoyage de
cache les détruit. L'outil le dit une fois, clairement, et propose l'export comme sauvegarde.
Ce n'est pas une clause de non-responsabilité : c'est une information dont l'utilisateur a
besoin pour agir.

---

## 5. Étape 1 — Identité de l'audit

**[P] Saisie** : nom de l'audit, nom du site, URL racine, contexte (libre, optionnel).

**[P]** Le référentiel et sa version sont affichés et **figés à la création** (`DOMAIN.md`
§13). En V1, RGAA uniquement — l'interface doit néanmoins présenter ce choix comme un choix,
pour que l'ajout d'un référentiel ultérieur ne soit pas une rupture.

**[P] Message pédagogique** : rappeler que l'audit se déroule localement et que l'outil
n'accède pas au site — c'est l'auditeur qui teste.

---

## 6. Étape 2 — Échantillon

L'étape la plus structurante pour la validité du résultat, et celle que l'utilisateur cible
maîtrise le moins.

### 6.1 Saisie

Ajouter, modifier, supprimer une page : URL, titre, type, notes, contexte (§6.5).
Rattachement optionnel à un processus. Saisie multiple d'URLs.

**[P]** La saisie multiple d'URLs crée des pages sans contexte renseigné. C'est un usage
valide : le contexte reste facultatif et complétable à tout moment.

### 6.2 Assistance à la constitution

**[P]** L'outil affiche une **liste de contrôle vivante** des pages attendues par le
référentiel (`DOMAIN.md` §9), avec l'état de chacune :

```
Pages attendues par le RGAA
  ✓ Accueil                      → https://exemple.fr/
  ✓ Contact                      → https://exemple.fr/contact
  ○ Mentions légales             — manquante
  ○ Déclaration d'accessibilité  — manquante
  ○ Plan du site                 — manquante
  — Authentification             — déclarée absente du site
```

**[P]** Trois états par entrée : présente, manquante, **déclarée inexistante sur le site**. Le
troisième n'est pas un cas de bord : le référentiel n'exige ces pages que **lorsqu'elles
existent**, et de nombreux sites n'en ont pas.

**[P] Cas structurel : la déclaration d'accessibilité.** Un site audité pour la première fois
n'a pas de page « déclaration d'accessibilité » — elle n'existera qu'à l'issue de cet audit.
Exiger sa présence rendrait tout premier audit non représentatif. L'outil doit donc proposer
« cette page n'existe pas encore » comme une réponse **normale et attendue**, pas comme une
dérogation à justifier.

**[P]** Déclarer une page inexistante doit coûter un clic, sans confirmation ni avertissement.
C'est une information sur le site, pas un aveu.

**[P]** Cette liste **informe, ne bloque pas**. L'utilisateur peut lancer un audit sur trois
pages.

### 6.3 Drapeau de représentativité

**[P] L'échantillon RGAA est défini par sa composition, jamais par un nombre de pages.** Le
référentiel ne fixe aucun minimum ni maximum. Ne présenter nulle part un objectif chiffré du
type « au moins N pages » : ce serait un critère inventé.

**[P]** Une page obligatoire **déclarée inexistante** ne rend pas l'échantillon non
représentatif. Seule une page manquante **et non déclarée inexistante** le fait.

**[P] Le drapeau ne couvre que les 7 pages obligatoires** (`DOMAIN.md` §9). Les autres règles
de composition ne sont pas calculables et sont affichées comme **recommandations**, dans un
bloc distinct de la liste de contrôle. L'interface indique explicitement la portée du drapeau,
pour qu'un drapeau vert ne se lise pas comme une garantie de représentativité complète.

Formulation attendue à côté du drapeau : « Cette vérification porte sur les pages obligatoires
du RGAA. La représentativité complète dépend aussi de règles que l'outil ne peut pas
vérifier — voir les recommandations ci-dessous. »

**[P]** Calculé et affiché en permanence sur cette étape. Quand il est faux, l'outil applique
la structure pédagogique (`DOMAIN.md` §11) :

> **Échantillon incomplet**
> La page « mentions légales » n'est ni dans votre échantillon, ni déclarée absente du site.
> Le RGAA attend cette page quand elle existe, parce qu'elle concentre des contenus qu'on ne
> trouve nulle part ailleurs ; sans elle, des critères échappent à l'audit et le taux ne
> reflète pas le service.
> Ajoutez-la à votre échantillon, ou indiquez qu'elle n'existe pas sur ce site.

**[P] Ton : explicatif, jamais culpabilisant.** Ce n'est pas une erreur de l'utilisateur, c'est
un état de l'audit.

### 6.4 Processus

**[P]** Un processus regroupe des pages ordonnées (formulaire multi-étapes, transaction). La
règle d'agrégation associée est contre-intuitive et doit être expliquée à la création :

> Un critère non conforme sur une seule étape du processus est considéré non conforme sur
> **toutes** ses étapes. Un processus ne vaut que par son maillon le plus faible : un
> utilisateur bloqué à l'étape 3 n'a pas accès au service, même si les étapes 1 et 2 sont
> parfaites.

**[P]** Les pages d'un processus sont visuellement regroupées partout où elles apparaissent.

### 6.5 Contexte de la page

**[P]** Le contexte est une **propriété de la page**, saisie avec elle (`DOMAIN.md` §10.2).
Une page peut contenir un formulaire quand les autres n'en ont pas.

**[P] Saisie** : quelques cases à cocher — présence de contenus multimédias, formulaires,
tableaux de données, documents téléchargeables, composants interactifs, contenus en mouvement,
contenus multilingues.

**[P] Effet strictement limité à la suggestion.** Une réponse négative marque les critères
concernés « probablement non applicables ». Elle ne crée **aucun** `NA`. Les critères restent
`NT` jusqu'à confirmation explicite pendant l'audit (§9.4).

**[P] Message à afficher au premier usage :**

> Ces cases ne servent qu'à alléger votre liste de critères. Elles ne décident rien : vous
> confirmerez chaque critère non applicable au moment de l'audit. Une réponse inexacte ne
> faussera pas votre taux.

**[P]** Entièrement facultatif. Une page sans contexte renseigné présente simplement tous les
critères. L'interface ne doit ni le réclamer, ni signaler son absence comme un manque.

**[P] Contrainte de conception.** Le contexte ne doit pas alourdir l'ajout d'une page. Le geste
principal reste « ajouter une URL » ; le contexte est secondaire, replié ou en second plan
dans le formulaire de page.

---

## 7. Étape 3 — Métadonnées techniques

**[P] Saisie** : technologies du site, base de référence (combinaisons navigateur / lecteur
d'écran), outils utilisés pour l'évaluation.

**[P]** Étape facultative, mais **requise pour l'export de déclaration**. L'affichage le dit
sans en faire une obligation : « Ces informations sont exigées dans une déclaration
d'accessibilité. Vous pouvez les renseigner plus tard. »

---

## 8. Avant de commencer — panneau informatif

**[P]** Affiché à la première entrée dans l'étape 4. Non bloquant, refermable définitivement.

> **Avant de dérouler les critères à la main**
> Environ un quart des critères du RGAA sont détectables automatiquement. Passer d'abord un
> outil de test automatique élimine les erreurs techniques les plus courantes — et rend le
> travail manuel qui suit plus rapide et plus fiable.
> Outils courants : axe, WAVE, Tanaguru, Asqatasun.
> Cet outil ne réalise pas ces tests et n'accède pas à votre site.

**[P] Aucune intégration technique.** Aucun lien profond, aucune API, aucune dépendance. Une
mention informative, rien de plus. Cette limite est volontaire et ne doit pas être
« améliorée ».

---

## 9. Étape 4 — Réalisation de l'audit

Le cœur du produit. 106 critères × *n* pages : c'est ici que se joue la fatigue de l'auditeur
et la qualité de l'audit.

### 9.1 Axe de parcours

**[P] Défaut : par critère.** L'auditeur ouvre un critère, en prend connaissance une fois, et
statue successivement sur toutes les pages de l'échantillon.

Justification : comprendre un critère RGAA a un coût cognitif élevé. Le parcours par critère
paie ce coût une fois pour *n* pages ; le parcours par page le paie *n* fois. Il favorise en
outre la cohérence des décisions, qui est un critère de fiabilité de l'audit.

**[P] Vue alternative : par page.** Utile pour finaliser une page ou traiter les reprises.
Elle doit exister, mais ne doit pas être le défaut.

**[P] Les deux axes ne sont pas exclusifs.** Ce sont deux **projections d'un même jeu de
résultats**, indexé par couple (critère, page) :

```
                 Page 1   Page 2   Page 3
Critère 1.1        C        C        NC     ← axe « par critère » : une ligne
Critère 1.2        NA       C        C
Critère 1.3        NT       NT       NT
                   ↑
          axe « par page » : une colonne
```

Conséquences, opposables à l'implémentation comme au design :

| Règle | Motif |
|---|---|
| La bascule est possible à tout moment, dans les deux sens, sans limite | Une seule source de données |
| Aucune saisie n'est perdue, invalidée ou recalculée à la bascule | Le résultat est attaché au couple, pas à la vue |
| Un statut saisi dans une vue est immédiatement visible dans l'autre | Même table |
| Aucun mode n'est « choisi » au début de l'audit | Ce ne sont pas des modes, mais des vues |

**[P] Conservation du contexte à la bascule.** Passer de la vue critère (critère 4.3, page 2)
à la vue page doit atterrir sur la page 2, positionné au critère 4.3 — jamais en tête de
liste. Sans cela, la bascule coûte plus qu'elle ne rapporte et personne ne l'utilisera.

> **Point d'attention pour la conception.** C'est la décision la plus structurante de l'écran
> d'audit : deux vues sur une même matrice, entre lesquelles on circule sans rupture.

### 9.2 Contenu d'un critère

| Élément | Règle |
|---|---|
| Thématique, numéro, intitulé | — |
| Explication accessible | Reformulation, pas la seule reprise du texte normatif |
| Tests associés | **Repliés par défaut**, informatifs |
| **Cas particuliers** | **Visibles**, source normative de `NA` (§9.3) |
| Notes techniques | Repliées, consultables |
| Statut par page | La saisie principale |

**[P] Contrainte forte : les tests ne doivent pas ressembler à une saisie attendue.** S'ils
sont présentés comme une liste de cases à cocher au même niveau que le statut, l'auditeur
croira devoir les remplir, et un « 2 tests cochés sur 4 » ne voudra rien dire. Ils sont
visuellement en retrait, présentés comme « ce que vérifie ce critère », et pointables
uniquement lorsque le statut est `NC`.

**[P] Amplitude réelle à absorber par le design** : de 1 test et deux lignes de texte
(critère 2.1) à 9 tests avec sous-conditions imbriquées, note technique et cas particuliers
(critères 1.3, 4.1). L'écran doit tenir dans les deux cas.

### 9.3 Saisie d'un statut

**[P]** Quatre statuts (`DOMAIN.md` §5). `NT` est l'état initial et ne doit jamais être
présélectionné comme un choix : c'est une absence de décision, pas une décision.

**[P] `NA` exige un motif** parmi `INEXISTANT`, `CAS_PARTICULIER`, `EXEMPTE`, `DEROGE`.
`CAS_PARTICULIER` exige de référencer le cas invoqué ; `EXEMPTE` et `DEROGE` exigent une
justification textuelle. Un `NA` sans motif est refusé à la saisie.

**[P]** Le formulaire de motif explique brièvement chaque option — la distinction entre
exemption et dérogation est juridique et mal connue.

**[P] Les cas particuliers d'un critère sont présentés au moment de statuer**, pas repliés
dans une section documentaire (`REFERENTIELS.md` §3). Ils sont une source normative de `NA` :
un cas particulier ignoré produit un `NC` qui aurait dû être un `NA`. Contrairement aux tests
et aux notes techniques, ils ne sont donc **pas** en retrait visuel.

**[P] `NC` ouvre le constat** : description de l'anomalie et recommandation, dans **deux champs
distincts** (`DOMAIN.md` §12), plus les preuves. Si des tests ont été pointés, leur intitulé
peut pré-remplir la description.

**[P] Report multi-pages, depuis un `NC` uniquement.** Une non-conformité récurrente (élément
d'en-tête présent partout) doit pouvoir être reportée sur les autres pages en une action. Sans
cela, la saisie devient punitive.

**[P] Un `NA` n'est jamais reportable** (`DATA_MODEL.md` §5). L'action groupée sur les `NA` est
réservée à la confirmation des critères probablement non applicables (§9.4), qui procède du
contexte de page et applique le seul motif `INEXISTANT`.

### 9.4 Critères probablement non applicables

**[P]** Issus du contexte de page (§6.5). Regroupés dans une section repliée, avec
confirmation groupée :

```
13 critères probablement non applicables (Multimédia)
D'après le contexte déclaré, cette page ne contient pas de média.
[ Confirmer comme non applicables ]   [ Vérifier un par un ]
```

**[P]** La confirmation groupée reste un acte explicite, daté, attribuable, et applique le
motif `INEXISTANT`. Elle est réversible.

### 9.5 Navigation et progression

**[P]** Visible en permanence : position dans le référentiel, critères restants, accès direct
aux thématiques, filtres par statut. Un filtre « à traiter » est le plus utile de tous.

**[P] Les compteurs par thématique sont en critères entièrement traités**, pas en évaluations,
et l'unité est nommée : « Images · 5/9 critères ». Un critère est entièrement traité lorsqu'il
est statué sur toutes les pages de l'échantillon. Ce compteur se rapporte au nombre de critères
du référentiel et ne prête donc à aucune confusion avec la progression globale (§3.1).

---

## 10. Étape 5 — Rapport

### 10.1 En-tête

**[P]** Selon l'état de l'audit :

| État | Affichage |
|---|---|
| `EN_COURS` | Fourchette + nombre de critères restants. **Aucun taux.** |
| `COMPLET` | Taux global, seul, dominant, avec l'état de conformité |

**[P]** Systématiquement accolée au chiffre : la base de calcul, ventilée par motif
(`SCORING.md` §10.2). **Un taux ne s'affiche jamais seul.**

**[P]** Si le drapeau de représentativité est faux : avertissement de portée, en tête, avant
le chiffre — et présent dans le fichier exporté.

### 10.2 Vues

| Vue | Contenu |
|---|---|
| Globale | Taux, base de calcul, répartition des statuts, exclusions ventilées |
| Par critère | Statut sur l'échantillon, détail par page, constats |
| Par page | Taux de la page, critères non conformes, constats |
| Suivi | **Taux moyen**, en section secondaire, expliqué comme indicateur d'avancement |

**[P]** Le taux moyen n'apparaît **que** dans la vue suivi, jamais en en-tête, jamais à côté du
taux global (`SCORING.md` §7.3).

### 10.3 Explication du taux

**[P]** Le rapport doit permettre de répondre à « pourquoi ce taux ? » sans quitter l'écran :
descente du taux global vers les critères, puis vers les pages, puis vers les constats.

---

## 11. Étape 6 — Exports

| Export | Conditions | Contenu |
|---|---|---|
| **Sauvegarde de l'audit** | Aucune | Fichier réimportable, données complètes |
| **Rapport d'audit** | Aucune | Résultats, constats, taux ou fourchette, avertissements |
| **Déclaration d'accessibilité** | `DECLARABLE` | Format réglementaire |

**[P]** Les avertissements de portée figurent **dans le fichier exporté**, pas seulement à
l'écran. Un fichier circule, l'écran non.

**[P]** Si l'export de déclaration est indisponible, l'outil indique précisément ce qui manque
et comment y remédier :

```
Export de déclaration indisponible
  ✓ Audit complet
  ○ Échantillon représentatif — 2 pages obligatoires manquantes  [ Compléter ]
  ○ Métadonnées techniques — base de référence non renseignée    [ Renseigner ]
```

**[P] Ne jamais afficher un bouton désactivé sans explication.** Chaque condition manquante est
nommée et actionnable.

---

## 12. Cas limites

| Situation | Comportement |
|---|---|
| Aucune page | Étape 4 inaccessible, message explicatif, renvoi vers l'échantillon |
| Suppression d'une page contenant des résultats | Confirmation explicite mentionnant le nombre de résultats perdus |
| Suppression d'une page d'un processus | Signaler l'effet sur l'agrégation |
| Modification du contexte d'une page déjà auditée | Ne modifie aucun résultat existant, seulement l'affichage |
| Tous critères `NA` | Avertissement : révèle presque toujours une erreur de saisie |
| Import d'un audit dont la version de référentiel **n'est pas embarquée** | Ouvert en lecture seule, motif expliqué |
| Import d'un audit d'une version antérieure **mais embarquée** | Ouvert normalement, modifiable, sur sa propre version |
| Import d'un fichier invalide | Erreur explicite, jamais d'import partiel silencieux |
| Stockage local saturé | Alerte avant perte, proposition d'export immédiat |

---

## 13. Écrans critiques pour la conception

Par ordre de difficulté :

1. **Écran d'audit (§9)** — densité, amplitude des contenus, deux axes de parcours, saisie
   répétitive. C'est lui qui fait ou défait le produit.
2. **En-tête de rapport (§10.1)** — un chiffre qui doit dominer sans que ses avertissements
   passent inaperçus.
3. **Constitution de l'échantillon (§6)** — assister sans bloquer, expliquer sans
   culpabiliser, intégrer le contexte de page sans alourdir l'ajout d'une URL.
4. **Bandeau permanent (§3)** — progression et conformité dissociées sans ambiguïté.

---

## 14. Journal

| Date | Modification |
|---|---|
| — | Création. Dérivé de `DOMAIN.md` et `SCORING.md`. |
| — | Fusion du contexte de page dans l'étape Échantillon. Le parcours de configuration passe de 4 à 3 étapes. |
| — | Revue préalable : portée du drapeau de représentativité affichée (§6.3), report restreint aux `NC` (§9.3), compteurs de thématique en critères entiers (§9.5), exemple Multimédia corrigé à 13 critères. |
| — | Deuxième revue : états d'audit ordonnés en gardes, ajout de `VIDE`, `DECLARABLE` réaligné sur quatre conditions (§2) ; critère de lecture seule à l'import aligné sur « version embarquée » (§12). |
