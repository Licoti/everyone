# REFERENTIELS.md — Source, structure et versionnement des données de référentiel

> **Statut : source de vérité pour le schéma.**
> Ce document définit d'où viennent les données de référentiel, comment elles sont
> transformées et comment elles sont versionnées. Il ne contient pas les données elles-mêmes.

Documents liés : `DOMAIN.md` (règles métier), `SCORING.md` (calculs).

---

## 1. Principe

**[P] Un référentiel est une donnée, pas du code.**

Aucun intitulé de critère, aucun test, aucun contenu normatif ne figure dans un composant
d'interface ou dans une logique métier.

**[P] Un référentiel n'est pas qu'une liste de critères.** C'est un triplet :

```
Référentiel = corpus de critères
            + méthode d'évaluation
            + méthode de calcul
```

Le corpus est de la donnée. La méthode de calcul est du code, **propre au référentiel**
(`SCORING.md`). Ne pas supposer qu'un futur référentiel réutilisera le moteur de calcul du
RGAA : le WCAG, par exemple, n'a pas de taux de conformité.

---

## 2. Source officielle

**[N] Le RGAA est publié en JSON par la DINUM**, dans le dépôt du site officiel :

```
DISIC/accessibilite.numerique.gouv.fr  →  /RGAA
    ├── criteres.json          version courante
    ├── glossaire.json
    ├── methodologies.json
    └── 4.1/                   versions antérieures conservées
```

**[N] Version applicable : RGAA 4.1.2**, publiée le 18 avril 2023. Le dépôt conserve la 4.1
dans un sous-dossier : **le versionnement par répertoire est le modèle officiel**, nous le
reprenons (§6).

**[N] Licence.** Contenus sous **Licence Ouverte 2.0**, code du dépôt sous MIT. La
réutilisation est libre sous réserve d'attribution.

**[P] Obligations qui en découlent :**

- mentionner la source et la licence dans l'application et dans les données (`licence`,
  `source`) ;
- mentionner la version exacte du référentiel dans tout rapport et tout export ;
- ne pas présenter les contenus normatifs comme nôtres (§5).

---

## 3. Conséquence majeure : nous transformons, nous ne saisissons pas

**[P] Le corpus n'est jamais saisi ni recopié à la main.** Il est **importé depuis la source
officielle et transformé** par un script reproductible.

```
Fichiers officiels (verbatim, jamais modifiés)
            ↓
    Script de transformation
            ↓
Données dérivées (indexées, jointes, prêtes à l'usage)
            ↓
      Application
```

**[P] Deux couches distinctes dans le dépôt :**

| Couche | Contenu | Modifiable |
|---|---|---|
| `source/rgaa/4.1.2/` | Les trois fichiers officiels, **octet pour octet** | Jamais |
| `derived/rgaa/4.1.2/` | Résultat du script de transformation | Régénérable, jamais édité à la main |

**[P] Règles :**

1. Les fichiers source sont **committés** dans le dépôt, pas téléchargés à l'exécution. Une
   version du corpus doit rester reproductible même si la source évolue ou disparaît.
2. Les données dérivées sont **régénérées, jamais corrigées à la main**. Une correction
   manuelle serait perdue à la régénération suivante et créerait une divergence silencieuse
   avec la norme.
3. La transformation est **déterministe** : mêmes entrées, mêmes sorties.
4. Le script échoue bruyamment sur toute donnée inattendue. Il ne devine pas, ne complète pas,
   n'ignore pas silencieusement (`DOMAIN.md`, règle « ne pas inventer »).
5. Contrôles obligatoires en fin de transformation : **13 thématiques, 106 critères, 258
   tests**, cohérence des renvois de glossaire, aucune méthodologie orpheline, aucune ancre non
   résolue hors de la liste déclarée (§4.3). La liste complète des invariants est en §4.3.

**[P] Bénéfice recherché.** À la publication d'un RGAA 4.1.3 : déposer les nouveaux fichiers
source, relancer le script, comparer les sorties. Le coût d'une mise à jour devient celui
d'une revue de différentiel, pas d'une ressaisie.

---

## 4. Anatomie d'un critère

Structure **relevée sur les fichiers officiels** (RGAA 4.1.2) et validée par le script de
transformation.

### 4.0 Format source

```
criteres.json      { wcag: {version}, topics: [ { topic, number, criteria: [ {criterium} ] } ] }
                   criterium = { number, title, tests, references,
                                 technicalNote?, particularCases? }
                   tests      = { "1": [énoncé, condition, condition…], "2": [...] }
                   references = [ {wcag: […]}, {techniques: […]} ]   (bloc vide possible)

glossaire.json     { glossary: [ { title, body } ] }        body = HTML
methodologies.json { "1.3.1": "…markdown…" }                258 entrées

Volumétrie : 13 thématiques · 106 critères · 258 tests · 119 termes
```

```
Thématique  (13 au total)
  └── Critère  (106 au total)
        ├── numéro                 ex. « 1.3 »
        ├── intitulé               formulé en question, parfois suffixé
        │                          « (hors cas particuliers) »
        ├── tests[]                ex. « 1.3.1 »
        │     ├── énoncé           formulé en question
        │     ├── conditions[]     sous-conditions alternatives ou cumulatives
        │     └── méthodologie     dans methodologies.json, clé = identifiant du test
        ├── casParticuliers[]      → rendent le critère NON APPLICABLE (§7)
        ├── notesTechniques[]
        ├── references
        │     ├── wcag[]           critères de succès + niveau (A / AA)
        │     └── techniques[]     techniques suffisantes et échecs WCAG
        └── termesGlossaire[]      renvois vers le glossaire
```

### 4.1 Contraintes issues du format source

| Constat | Conséquence |
|---|---|
| Les intitulés contiennent du **Markdown** avec ancres de glossaire `[terme](#ancre)` | **Converti en HTML à la transformation**, pas au runtime (`ARCHITECTURE.md` §5.2) |
| **Le glossaire n'a pas d'identifiant**, seulement un titre | Les ancres sont reconstituées par slugification. **L'apostrophe typographique est un séparateur** : `d’information` → `d-information`. Sans cette règle, 18 ancres sur 116 ne résolvent pas |
| Le glossaire compte **119 termes**, mais seules **116 ancres** sont référencées, dont une externe | 115 termes sont liés depuis un critère ; 4 ne le sont depuis aucun (`image-texte-objet`, `indication-du-type-de-donnees-et-ou-de-format`, `site-web`, `type-et-format-de-donnees`). Ce n'est pas une anomalie : ils restent consultables dans le glossaire |
| Le glossaire contient du **HTML** dans `body` | **Assaini à la transformation**, liste blanche stricte |
| La méthodologie est dans un fichier séparé, indexée par identifiant de test | Jointure à la transformation |
| Cas particuliers et notes techniques mêlent **paragraphes et listes à puces** (`{"ul": […]}`) | Normalisation en blocs typés `paragraphe` / `liste` |
| Quatre critères ont un **bloc de références vide** | Toléré explicitement, pas une erreur |
| Une ancre pointe hors du glossaire (`#table-descriptions-techniques`) | Lien vers le site officiel, exposé dans `ancresExternes` |
| **Des conditions de non-applicabilité figurent dans les méthodologies**, pas seulement dans les cas particuliers | Voir §7.2 — limite connue |

**[P] Conversion et assainissement à la transformation.** Le corpus étant fixe et de
confiance, la conversion Markdown → HTML et l'assainissement ont lieu une fois dans le script,
pas à chaque rendu. `derived/` ne contient que du HTML déjà propre.

Conséquences (détail dans `ARCHITECTURE.md` §5.2) :
- **aucune dépendance d'exécution** dans l'application ;
- le convertisseur ne gère que le sous-ensemble Markdown réellement employé et **échoue** sur
  toute autre syntaxe, au lieu de l'ignorer ;
- liste blanche portant sur le **HTML produit** : toute balise hors liste fait échouer le
  build, tout attribut hors liste est retiré à l'assainissement (`ARCHITECTURE.md` §5.2).

Le champ `formatContenu` du schéma indique donc `html` pour les deux corpus une fois
transformés.

### 4.2 Points d'attention pour la conception

| Fait | Conséquence |
|---|---|
| De **1 à 9 tests** par critère (mesuré) | L'écran doit tenir dans les deux cas |
| De **0 à 4 cas particuliers**, dont des listes à puces | Bloc de taille très variable, et **visible** (§7) |
| De **2 à 12 termes de glossaire** par critère | Densité de liens dans le texte |
| Conditions imbriquées dans les tests | Hiérarchie sur trois niveaux à afficher |
| Le glossaire est central à la conduite d'un audit | Consultable sans quitter le critère |
| Les termes de glossaire sont **liés dans le corps du texte** | Le lien doit être activable en ligne |

---

## 4.3 Schéma de `derived/referentiel.json` — contrat opposable

**[P] Ce schéma est le contrat entre le lot 1 et tout ce qui consomme le corpus.** Il fait foi.
Le script s'y conforme ; s'il en diverge, c'est le script qui est en erreur.

```jsonc
{
  "id": "rgaa", "version": "4.1.2", "label": "…", "langue": "fr",
  "source": "…", "licence": "…",
  "formatContenu": { "criteres": "html", "glossaire": "html" },

  "metriques": {
    "nombreThematiques": 13, "nombreCriteres": 106, "nombreTests": 258,
    "nombreTermesGlossaire": 119,
    "criteresParThematique": { "1": 9, "2": 2, "…": 0 }
  },

  "ancresExternes": ["table-descriptions-techniques"],

  "thematiques": [{
    "id": "1", "numero": 1, "titre": "Images",
    "criteres": [{
      "id": "1.3", "numero": "1.3", "thematiqueId": "1",
      "intitule": "…",                     // HTML assaini
      "horsCasParticuliers": true,
      "tests": [{
        "id": "1.3.1", "numero": "1.3.1",
        "enonce": "…",                     // HTML assaini
        "conditions": ["…"],               // HTML assaini
        "methodologie": "…"                // HTML assaini
      }],
      "casParticuliers": [
        { "id": "1.3.cp1", "type": "paragraphe", "texte": "…" },
        { "id": "1.3.cp2", "type": "liste", "items": ["…"] }
      ],
      "notesTechniques": [ /* mêmes types */ ],
      "references": {
        "wcag": [{ "critere": "1.1.1", "intitule": "…", "niveau": "A" }],
        "techniques": ["G94"]
      },
      "termesGlossaire": ["image-porteuse-d-information"]
    }]
  }],

  "glossaire": [{ "id": "…", "terme": "…", "definition": "…" }]   // HTML assaini
}
```

**[P] Invariants du corpus produit**, à vérifier par le script **et** au chargement :

| # | Invariant |
|---|---|
| 1 | 13 thématiques, 106 critères, 258 tests |
| 2 | `formatContenu` vaut `html` pour les deux corpus |
| 3 | Tout `termesGlossaire[]` référence une entrée existante du glossaire |
| 4 | Tout renvoi de critère à critère référence un `id` existant |
| 5 | Chaque bloc de `casParticuliers` et `notesTechniques` a un `type` connu |
| 6 | Aucune balise hors liste blanche dans un champ de contenu |
| 7 | `ancresExternes` est **explicitement énuméré**, jamais alimenté par défaut |

**[P] L'invariant 4 se vérifie à zéro renvoi.** Le schéma ne porte aucun champ de renvoi de
critère à critère, et le corpus 4.1.2 n'en contient aucun : les renvois entre critères y sont
du texte. Le script vérifie donc qu'aucun renvoi n'est produit ; l'invariant est satisfait, et
le resterait si une version ultérieure du RGAA en introduisait.

**[P] L'invariant 7 corrige un défaut du script.** Reclasser silencieusement toute ancre non
résolue en « externe » ferait passer une ancre mal orthographiée pour un lien légitime. La
liste des ancres externes attendues est **déclarée** dans le script ; toute ancre non résolue
qui n'y figure pas fait **échouer le build**.

**[P] Vérification au chargement.** L'application vérifie les invariants 1 à 3 à l'ouverture du
corpus et refuse un référentiel non conforme avec un message explicite. Le manifeste du lot 0
ne couvre pas `data/derived/**` — c'est cette vérification qui tient lieu de garde-fou.

---

## 5. Contenu normatif et contenu éditorial

**[P] Deux natures de contenu, strictement séparées.**

| | Contenu normatif | Contenu éditorial |
|---|---|---|
| Origine | Source officielle | Nous |
| Exemples | Intitulés, tests, cas particuliers, méthodologies, glossaire | Reformulations accessibles, aides à la saisie |
| Modifiable | **Jamais** | Oui |
| Stockage | `source/` puis `derived/` | Fichier distinct, mêmes identifiants |
| Affichage | Identifiable comme normatif | Identifiable comme une aide |

**[P]** Séparation structurelle, pas cosmétique. L'utilisateur doit toujours pouvoir
distinguer ce que dit le référentiel de ce que dit l'outil. C'est aussi une exigence de la
Licence Ouverte : ne pas dénaturer l'information réutilisée.

**[P]** L'outil ne fournit pas de bibliothèque de recommandations de correction
(`DOMAIN.md` §12). Le contenu éditorial explique le critère ; il ne prescrit pas la solution.

### 5.1 Table de suggestions d'applicabilité

**[P] Contenu éditorial, sans aucune autorité normative.** La correspondance entre les champs
de contexte d'une page et les critères concernés n'existe **pas** dans le RGAA. Elle est
produite par nous et sert uniquement au confort d'affichage (`DOMAIN.md` §10.2).

**Emplacement :** `data/editorial/rgaa/4.1.2/suggestions-applicabilite.json`. Versionnée avec
le référentiel, distincte de `source/` comme de `derived/`.

```jsonc
{
  "referentiel": "rgaa", "version": "4.1.2",
  "avertissement": "Contenu éditorial. Suggestions d'affichage uniquement.",
  "correspondances": {
    "multimedia":            { "thematiques": ["4"], "criteres": [] },
    "tableauxDeDonnees":     { "thematiques": ["5"], "criteres": [] },
    "formulaires":           { "thematiques": ["11"], "criteres": [] },
    "documentsTelechargeables": { "thematiques": [], "criteres": ["13.3", "13.4"] },
    "composantsInteractifs": { "thematiques": ["7"], "criteres": [] },
    "contenusEnMouvement":   { "thematiques": [], "criteres": ["13.8"] },
    "contenusMultilingues":  { "thematiques": [], "criteres": ["8.7", "8.8"] }
  }
}
```

**[P] Règles.**
- Une correspondance ne produit **jamais** de statut, seulement une suggestion à confirmer.
- Elle ne peut suggérer que le motif `INEXISTANT`.
- Tout identifiant y est validé contre le référentiel : un critère inconnu fait échouer le build.
- Elle est facultative : son absence désactive les suggestions sans casser l'audit.

**[P] Le contenu ci-dessus est indicatif et doit être établi critère par critère avant
implémentation.** Il n'est pas arbitré. C'est un livrable du lot 5d, pas du lot 2.

### 5.2 Explications accessibles des critères

**[P] Contenu éditorial, facultatif, à dégradation gracieuse.**

`DESIGN_SYSTEM.md` §4.2 place une « explication accessible » au rang 4 de la carte de critère.
Ce contenu n'existe pas dans le RGAA : c'est une reformulation produite par nous.

**Emplacement :** `data/editorial/rgaa/4.1.2/explications.json`.

```jsonc
{
  "referentiel": "rgaa", "version": "4.1.2",
  "avertissement": "Contenu éditorial. Ne se substitue pas au référentiel.",
  "explications": {
    "1.3": { "texte": "…", "revuePar": null, "revueLe": null }
  }
}
```

**[P] Règles.**
- **Facultatif par critère.** Un critère sans explication affiche la carte sans le bloc — pas
  de bloc vide, pas de texte de remplacement. La dégradation est silencieuse.
- Ne reformule jamais une condition normative : explique l'intention, ne réénonce pas la règle.
- Visuellement identifié comme éditorial (`DESIGN_SYSTEM.md` §6.3).
- Tout identifiant est validé contre le référentiel ; un critère inconnu fait échouer le build.

**[P] Ampleur du travail.** Rédiger 106 explications relève du même ordre de travail éditorial
qu'ADR-19 a refusé pour les recommandations de correction. La différence : une explication
éclaire un critère existant, là où une recommandation prescrit une solution qui dépend d'un
contexte inconnu. Le contenu **n'est pas arbitré** et peut rester vide indéfiniment sans que
l'outil en souffre : c'est le sens de la dégradation gracieuse.

---

## 6. Versionnement

**[N]** Un audit est figé sur une version de référentiel à sa création (`DOMAIN.md` §13).

**[P] Règles :**

1. Une version = un répertoire, **complet et autonome**. Jamais de version exprimée comme un
   différentiel.
2. La publication d'une nouvelle version **ne migre aucun audit existant**, jamais, même si le
   changement paraît anodin.
3. Un audit dont la version n'est plus présente dans l'application s'ouvre en **lecture
   seule**, motif affiché.
4. L'identifiant de version est celui de la source officielle, sans réinterprétation.
5. Les versions antérieures restent embarquées tant que des audits peuvent y référer.

**[P] Ne pas anticiper.** Aucune couche d'abstraction spéculative. La structure à deux couches
(§3) suffit à absorber une évolution ; l'inventer par avance ne l'améliorerait pas.

### 6.1 RGAA 5 — évolution annoncée

**[N] Une version 5 du RGAA est en préparation, prévue pour fin 2026.** Le RGAA 4.1.2 reste en
vigueur jusque-là. Les critères du RGAA 5 préciseront ou compléteront ceux du 4.1.2 **sans les
réfuter**. Les déclarations publiées avant la parution resteront valables 18 mois, dans la
limite des 3 ans à compter de leur publication.

**[N] Évolutions annoncées :**

| Domaine | Évolution |
|---|---|
| Obligations légales | L'Arcom devient autorité de contrôle ; téléservice de dépôt des déclarations |
| Champ | Critères et tests pour les **applications mobiles** et les **documents bureautiques** |
| Corpus | Intégration des **WCAG 2.2** |
| Rédaction | **Reformulation et simplification** des critères |

**[P] Conséquences :**

1. **La règle 4 de §4 est invalidée pour la V5.** La reformulation des critères signifie que
   les identifiants ne seront **pas stables** entre 4.1.2 et 5. Ne bâtir aucune fonctionnalité
   sur l'hypothèse d'identifiants pérennes entre versions majeures.
2. **Le gel des audits sur leur version est confirmé et renforcé.** Un audit en 4.1.2 reste en
   4.1.2, y compris après parution de la V5, quel que soit l'écart apparent.
3. **Un contenu explicatif de transition devient nécessaire** (`DOMAIN.md` §11) : quelle
   version choisir pour un nouvel audit, ce que devient un audit en 4.1.2, à quelle échéance
   il faudra rauditer. L'échéance des 18 mois donne un contenu concret à cette explication.
4. **Le champ dépasse le web.** Applications mobiles et documents bureautiques ne se
   décrivent pas comme des « pages » identifiées par une URL. **Noté, pas anticipé** : ne pas
   généraliser le modèle par avance, mais ne pas l'ancrer non plus dans des hypothèses
   gratuites sur la nature d'une page.

**[P] Ce qui n'est pas à faire maintenant :** aucune préparation technique à la V5. Le corpus
n'est pas publié, ses identifiants sont inconnus, sa structure de fichiers l'est aussi. Toute
anticipation serait de la spéculation.

---

## 7. Cas particuliers et non-applicabilité

### 7.1 Statut normatif

**[N] Les cas particuliers ne sont pas de la documentation.** Ils répertorient les situations
où il n'est jamais possible de rendre un contenu accessible. Lorsqu'un critère invoque un cas
particulier et que celui-ci est présent, **le critère est non applicable pour ce contenu**.

**[P] Conséquences :**

1. Chaque cas particulier est une **entrée structurée**, référençable depuis un résultat.
2. Ils constituent le motif `CAS_PARTICULIER` (`DOMAIN.md` §5.1).
3. Un `NA` ainsi motivé **référence le cas invoqué** ; aucune justification libre n'est exigée.
4. Ils sont présentés **au moment de statuer**, pas repliés dans une section documentaire. Un
   cas particulier ignoré produit un `NC` qui aurait dû être un `NA`.

### 7.2 Limite connue

**[P]** Des conditions de non-applicabilité figurent également dans le **texte des
méthodologies de test**, sous forme de notes, et non dans le champ des cas particuliers.

**Elles ne sont donc pas entièrement extractibles de façon structurée.**

Traitement retenu :

| Option | Retenue | Motif |
|---|---|---|
| Extraire ces notes par analyse du texte | Non | Fragile, se casse à chaque révision |
| Les recopier à la main dans nos données | Non | Duplication d'un contenu normatif, dérive assurée |
| **Afficher la méthodologie complète au moment de statuer** | **Oui** | L'information reste visible, la responsabilité reste à l'auditeur |

**[P]** Conséquence : la méthodologie de test n'est pas un contenu secondaire. Elle est
consultable depuis l'écran de saisie, sans navigation. C'est le seul moyen de ne pas masquer
des conditions de non-applicabilité que nous ne savons pas extraire.

---

## 8. Correspondance WCAG

**[P]** Chaque critère RGAA porte ses critères de succès WCAG et leur niveau. Cette donnée est
**déjà présente dans la source** : il n'y a pas de table de correspondance à construire.

**[P]** Elle rend possible, sans nouveau mode d'audit, une **vue WCAG dérivée** d'un audit
RGAA — hors périmètre V1, mais l'absence de coût de collecte justifie de conserver la donnée.

**[P]** Cette vue ne produira **jamais un taux**. La conformité WCAG est une évaluation par
page, tout ou rien, à un niveau donné.

---

## 9. Jeu de données réduit pour la conception

**[P]** La conception n'a pas besoin des 106 critères, mais des **cas extrêmes** — sans quoi
les maquettes seront calibrées sur des critères moyens et casseront sur les autres.

| Critère | Ce qu'il éprouve |
|---|---|
| 2.1 | Cas minimal : un test, quelques lignes |
| 1.1 | Nombreux tests à conditions alternatives |
| 1.3 | Densité maximale : tests nombreux, conditions imbriquées |
| 3.2 | Bloc de cas particuliers à plusieurs entrées |
| 4.1 | Cas particuliers massifs, renvois vers d'autres critères |
| 7.1 | Note technique longue, références croisées, termes de glossaire |

**[P]** Y joindre : les métriques réelles (13 thématiques, 106 critères), la liste des
thématiques avec leur nombre de critères, et les entrées de glossaire référencées par ces six
critères — pour que le rendu des liens de glossaire soit éprouvé.

**[P] Le jeu réduit est produit par le script de transformation**, filtré sur ces
identifiants. Il n'est pas constitué à la main : sa structure doit être rigoureusement celle
de l'implémentation.

---

## 10. Interdictions

| Interdit | Raison |
|---|---|
| Coder un intitulé, un test ou un cas particulier dans un composant | Le référentiel est une donnée |
| Saisir ou recopier le corpus à la main | La source officielle fait foi (§3) |
| Modifier un fichier de `source/` | Rompt la traçabilité avec la norme |
| Corriger à la main un fichier de `derived/` | Perdu à la régénération, divergence silencieuse |
| Reformuler un contenu normatif dans les données | Déforme la norme, contraire à la licence |
| Traiter les cas particuliers comme du texte décoratif | Source normative de `NA` (§7) |
| Masquer la méthodologie de test derrière une navigation | Contient des conditions de `NA` (§7.2) |
| Convertir ou assainir le contenu au runtime | Doit être fait à la transformation (§4.1) |
| Employer une bibliothèque Markdown généraliste | Accepterait silencieusement des constructions non prévues |
| Migrer un audit vers une nouvelle version | Rend l'audit non interprétable |
| Construire une table de correspondance WCAG maison | Elle existe déjà dans la source |
| Télécharger la source à l'exécution | Reproductibilité, fonctionnement hors ligne |

---

## 11. Points ouverts

| Point | Impact |
|---|---|
| Structure des huit catégories de contenus exemptés | Aide à la saisie du motif `EXEMPTE` |
| Forme de l'attribution Licence Ouverte dans l'interface | Mention obligatoire |

---

## 12. Journal

| Date | Modification |
|---|---|
| — | Création. Structure vérifiée sur le référentiel publié. Ajout du motif `CAS_PARTICULIER` (§7), reporté dans `DOMAIN.md`. |
| — | Source officielle identifiée (dépôt DISIC, JSON). Version 4.1.2, Licence Ouverte 2.0. Passage d'un corpus saisi à un corpus **transformé** : architecture à deux couches (§3), limite d'extraction des non-applicabilités documentée (§7.2). |
| — | Schéma relevé sur les fichiers réels et validé par le script (§4). Contrôles d'intégrité au vert : 13 / 106 / 258. |
| — | Ajout de §6.1 (RGAA 5, fin 2026). Hypothèse d'identifiants stables entre versions majeures retirée. |
| — | Conversion Markdown → HTML déplacée à la transformation (§4.1). L'application n'a plus aucune dépendance d'exécution. |
| — | Revue préalable : table de suggestions d'applicabilité spécifiée comme contenu éditorial versionné (§5.1, ADR-31), écart 119 termes / 116 ancres expliqué (§4.1). |
| — | Deuxième revue : schéma de `derived/referentiel.json` rendu opposable avec sept invariants (§4.3, ADR-37) ; explications accessibles spécifiées (§5.2, ADR-36) ; contrôles du script alignés (§3). |
| — | Invariant 4 précisé : il se vérifie à zéro renvoi (§4.3). Assainissement HTML tranché dans `ARCHITECTURE.md` §5.2 et retiré des points ouverts (§11) ; puce de §4.1 alignée. |
