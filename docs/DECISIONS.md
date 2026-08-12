# DECISIONS.md — Journal des décisions d'architecture

> **Statut : source de vérité.**
> Ce document consigne les décisions structurantes du projet, leur motif et les alternatives
> écartées. Il existe pour éviter qu'une décision soit redéfaite par méconnaissance de ce qui
> l'a motivée.
>
> **Règles d'usage :**
> - Une décision n'est jamais supprimée. Elle est remplacée par une nouvelle, qui la référence.
> - Une décision marquée « remplacée » est conservée : elle documente une erreur et son motif.
> - Avant de proposer un changement contraire à une décision active, lire son entrée entière.
> - Toute nouvelle décision structurante s'ajoute ici **avant** d'être implémentée.

---

## Index

| # | Décision | Statut |
|---|---|---|
| 1 | RGAA seul en V1, WCAG écarté comme mode d'audit | Active |
| 2 | Outil de saisie local, sans interaction avec le site audité | Active |
| 3 | Positionnement indicatif, sans portée déclarative | **Remplacée par 4** |
| 4 | Gradient jusqu'à la déclaration d'accessibilité | Active |
| 5 | Implémenter les taux normatifs, sans formule maison | Active |
| 6 | Hiérarchie stricte entre taux global et taux moyen | Active |
| 7 | Vocabulaire : « taux de conformité », jamais « score » | Active |
| 8 | Saisie au niveau du critère, pas du test | Active |
| 9 | Tests informatifs, jamais scorants | Active |
| 10 | Fourchette de conformité sur audit incomplet | Active |
| 11 | Règles d'échantillon indicatives + drapeau de représentativité | Active |
| 12 | Dérogation hors périmètre V1 | **Remplacée par 13** |
| 13 | La dérogation est un motif de non-applicabilité | Active |
| 14 | Motif obligatoire sur tout `NA`, quatre motifs | Active |
| 15 | Le questionnaire de contexte suggère, ne décide pas | Active |
| 16 | Le contexte est une étape distincte du parcours | **Remplacée par 17** |
| 17 | Le contexte est une propriété de la page | Active |
| 18 | Constat en deux champs distincts | Active |
| 19 | Pas de bibliothèque de recommandations pré-rédigées | Active |
| 20 | Outils automatiques : mention informative, aucune intégration | Active |
| 21 | Corpus transformé depuis la source officielle, deux couches | Active |
| 22 | Gel de l'audit sur sa version de référentiel | Active |
| 23 | Deux axes de parcours, projections d'une même matrice | Active |
| 24 | Unité de progression : l'évaluation (critère × page) | Active |
| 25 | Page sans critère applicable exclue du taux moyen | Active |
| 26 | Agrégation processus : interprétation des `NA` et `NT` | Active |
| 27 | Méthodologie de test visible au moment de statuer | Active |
| 28 | Local-first sans synchronisation distante | Active |
| 29 | Identifiants non présumés stables entre versions majeures | Active |
| 30 | Représentativité restreinte aux pages obligatoires | Active |
| 31 | Table de suggestions d'applicabilité : contenu éditorial versionné | Active |
| 32 | Report restreint aux résultats non conformes | Active |
| 33 | Agrégation processus : les pages non applicables gardent leur statut | Active |
| 34 | Outillage mixte assumé : Python pour le build du référentiel | Active |
| 35 | La fourchette prime sur la division par zéro | Active |
| 36 | Explications accessibles : éditorial facultatif à dégradation gracieuse | Active |
| 37 | Intégrité du corpus vérifiée au chargement, pas par le manifeste | Active |

---

# Positionnement et périmètre

## ADR-1 — RGAA seul en V1, WCAG écarté comme mode d'audit

**Statut :** active

**Contexte.** Le cadrage initial plaçait RGAA et WCAG comme deux référentiels au choix.

**Décision.** La V1 propose le RGAA uniquement. L'architecture permet l'ajout ultérieur d'un
référentiel, mais aucun second référentiel n'est développé.

**Motif.** Ce ne sont pas deux alternatives équivalentes mais deux niveaux d'abstraction. Le
RGAA est une méthode de test qui décline les WCAG en critères opérationnels. Les WCAG énoncent
des exigences sans procédure de test associée : proposer « auditer en WCAG » reviendrait à
demander à l'utilisateur d'improviser sa méthodologie — exactement ce que le produit prétend
éviter. Le WCAG n'a par ailleurs pas de taux de conformité : la conformité y est par page,
tout ou rien, à un niveau donné.

**Alternatives écartées.**
- *Deux référentiels au choix* : produirait un chiffre normatif d'un côté et inventé de l'autre.
- *WCAG seul* : perte de la méthode de test et de la portée réglementaire française.

**Conséquences.** Une vue WCAG dérivée d'un audit RGAA reste possible ultérieurement sans coût
de collecte : la correspondance est déjà dans le corpus. Elle ne produira jamais un taux.

---

## ADR-2 — Outil de saisie local, sans interaction avec le site audité

**Statut :** active

**Contexte.** Trois architectures possibles : application web de saisie, extension navigateur,
backend headless.

**Décision.** Application web de saisie. L'outil n'accède jamais au site audité : ni DOM, ni
capture, ni test automatique. C'est l'auditeur qui teste.

**Motif.** L'extension navigateur seule permettrait l'accès au DOM et les tests automatiques,
au prix d'un coût de développement et de distribution élevé. Le backend contredirait le
local-first. La saisie couvre le besoin principal — structurer, calculer, restituer — pour un
coût très inférieur.

**Alternatives écartées.**
- *Extension navigateur* : coût élevé, contraintes de store, hors budget V1.
- *Backend headless* : contraire au principe local-first.

**Conséquences.** Les preuves sont saisies manuellement (extrait de code, description,
capture fournie par l'auditeur). Les tests automatiques restent hors périmètre (ADR-20). Les
champs de preuve sont conçus comme de la saisie manuelle assumée, pas comme des emplacements
en attente d'automatisation.

---

## ADR-3 — Positionnement indicatif, sans portée déclarative

**Statut : remplacée par ADR-4**

**Décision initiale.** L'outil produit une auto-évaluation indicative, sans valeur juridique,
sur l'hypothèse que l'audit RGAA exige un auditeur tiers indépendant.

**Motif du remplacement.** Hypothèse fausse. Le RGAA prévoit explicitement que l'audit puisse
être effectué par l'organisme lui-même (auto-évaluation) ou par un tiers. Les exigences portent
sur la fiabilité de l'évaluation et la représentativité de l'échantillon, non sur l'identité de
l'auditeur.

**Conservée pour mémoire.** L'erreur venait d'une intuition partagée mais non vérifiée en
source primaire. Elle aurait bridé le produit sans motif normatif.

---

## ADR-4 — Gradient jusqu'à la déclaration d'accessibilité

**Statut :** active — remplace ADR-3

**Décision.** L'outil couvre un gradient continu : regarder où on en est → mesurer sérieusement
→ publier. Il n'interdit rien et ne préjuge de rien ; il indique en permanence où se situe
l'utilisateur et ce qui manque pour l'étape suivante.

**Motif.** L'auto-évaluation est une modalité légale reconnue. La portée d'un résultat dépend
de la qualité de l'audit, jamais d'une posture de l'outil.

**Conséquences.** Seul l'export de déclaration d'accessibilité est conditionné : audit complet,
échantillon représentatif, métadonnées renseignées. Le rapport d'audit reste disponible en
permanence, assorti de ses avertissements de portée. Aucune règle de calcul n'est affectée.

---

# Calcul de la conformité

## ADR-5 — Implémenter les taux normatifs, sans formule maison

**Statut :** active

**Contexte.** Le cadrage initial demandait de définir une formule de score, ses pondérations et
son agrégation.

**Décision.** Aucune formule n'est définie. Les deux taux du RGAA sont implémentés tels que le
référentiel les définit : taux de conformité global et taux moyen de conformité. Aucune
pondération de critère ni de page.

**Motif.** Le RGAA définit déjà sa méthode de calcul. Toute pondération ajoutée rendrait le
chiffre non opposable et non comparable.

**Conséquences.** Le scoring n'est pas un module transverse de la plateforme mais un module
**fourni par le référentiel**. Un futur référentiel apportera sa propre méthode, ou n'en aura
pas.

---

## ADR-6 — Hiérarchie stricte entre taux global et taux moyen

**Statut :** active

**Décision.** Le taux global est le chiffre : en tête du rapport, seul, dominant. Le taux moyen
est un indicateur secondaire de suivi des corrections, cantonné à une section dédiée. Affichage
côte à côte interdit. Taux moyen interdit dans l'export de déclaration.

**Motif.** Les deux taux divergent fortement — cas canonique : 90 % de taux moyen pour 0 % de
taux global. Le taux moyen est systématiquement supérieur, sensible à la composition de
l'échantillon et manipulable. Présentés sans hiérarchie, le lecteur retient le plus flatteur.
Seul le taux global est obligatoire dans la déclaration ; le taux moyen y est facultatif.

**Alternative écartée.** *Ne montrer que le taux global* : perdrait un indicateur réellement
utile au suivi des corrections, que le taux global ne capte pas.

---

## ADR-7 — Vocabulaire : « taux de conformité », jamais « score »

**Statut :** active

**Décision.** Le terme « score » est banni de l'interface, du code et de la documentation. On
emploie « taux de conformité » et les quatre statuts.

**Motif.** « Score » suggère une mesure de qualité globale, alors qu'un taux de conformité
mesure le respect d'une liste de critères. Un site peut être conforme à 100 % et rester
difficile à utiliser.

**Conséquences.** Applicable aux noms d'écrans, de composants, de variables et de fichiers. Une
règle de lint interdisant les termes proscrits est recommandée.

---

## ADR-10 — Fourchette de conformité sur audit incomplet

**Statut :** active

**Décision.** Tant qu'au moins un résultat est « non testé », aucun taux n'est affiché. L'outil
affiche une fourchette : borne basse en comptant les non testés comme non conformes, borne
haute en les comptant comme conformes.

**Motif.** Calculer un taux sur les seuls critères tranchés produit un chiffre faux et flatteur
pendant l'essentiel de la durée d'usage. La fourchette est mathématiquement honnête — un « non
testé » résolu en `NA` donne toujours une valeur intermédiaire — et rend impossible la capture
d'écran d'un taux sur un audit à moitié rempli.

**Conséquences.** Le passage de la fourchette au taux unique est le déclencheur du déblocage de
l'export de déclaration. Résout aussi la distinction progression / conformité de façon plus
lisible que deux jauges côte à côte.

---

## ADR-25 — Page sans critère applicable exclue du taux moyen

**Statut :** active

**Décision.** Une page dont tous les critères sont non applicables est exclue du calcul du taux
moyen, et son exclusion est signalée dans le rapport.

**Motif.** Le référentiel est muet sur ce cas. La compter à 0 % écraserait le taux ; à 100 %, le
gonflerait. L'exclure est le seul traitement qui n'invente pas une valeur.

**Limite assumée.** C'est le seul endroit où un silence de la norme est comblé sur une
**formule** plutôt que sur une procédure. Cas rare et probablement pathologique.

---

## ADR-26 — Agrégation processus : interprétation des `NA` et `NT`

**Statut :** active

**Contexte.** Le RGAA énonce qu'un critère n'est validé pour une page d'un processus que s'il
l'est pour toutes les pages du processus. Il ne dit rien du traitement des `NA` et des `NT`.

**Décision.** La règle du processus est calquée sur celle de l'échantillon. Ordre de priorité :
`NT` prime sur `NC`, qui prime sur `C`. Un critère `NA` sur toutes les pages du processus est
`NA`.

**Motif.** Lecture la plus cohérente avec l'esprit du référentiel : un processus ne vaut que par
son maillon le plus faible.

**À vérifier.** Interprétation non confirmée en source primaire. Mérite validation auprès d'un
auditeur praticien.

---

# Saisie et parcours

## ADR-8 — Saisie au niveau du critère, pas du test

**Statut :** active

**Décision.** L'auditeur statue au niveau du critère, pour un couple (critère, page). Les 258
tests ne sont pas saisis individuellement.

**Motif.** La grille d'audit officielle enregistre un statut par critère et par page. Aligner le
modèle sur l'artefact normatif de sortie supprime tout risque de décalage à l'export, et divise
par environ 2,4 la surface de saisie.

**Alternative écartée.** *Saisie au niveau du test, statut de critère dérivé* : plus fidèle et
plus traçable, mais surface de saisie prohibitive pour l'utilisateur cible.

**Limite assumée.** Certains critères comportent des tests dont l'applicabilité varie
indépendamment. À cette granularité, le `NA` est un jugement humain global, non décomposable.

---

## ADR-9 — Tests informatifs, jamais scorants

**Statut :** active

**Décision.** Les tests sont affichés à titre informatif. L'auditeur peut pointer ceux qui
échouent. Cette information n'entre dans aucun calcul.

**Motif.** Compense la perte de traçabilité d'ADR-8 sans réintroduire son coût. Permet de
pré-remplir la description d'un constat à partir de l'intitulé du test échoué.

**Conséquences.** Des tests saisis mais non calculés paraîtront incohérents à un lecteur, humain
ou machine. **Ce n'est pas une incohérence, c'est la règle.** Les tests sont en retrait visuel
et repliés, pour ne pas ressembler à une saisie attendue.

---

## ADR-11 — Règles d'échantillon indicatives + drapeau de représentativité

**Statut :** active

**Décision.** Les règles de composition d'échantillon du RGAA sont affichées mais non
bloquantes. L'audit porte un drapeau de représentativité calculé, qui conditionne la portée du
résultat et l'export de déclaration.

**Motif.** L'utilisateur cible n'est pas expert et ne doit pas être bloqué par une règle qu'il
ne comprend pas. Mais un audit sur trois pages arbitraires ne mesure pas la conformité du
service : la distinction doit être visible, pas préjugée.

**Précisions.** L'échantillon RGAA est défini par sa **composition**, jamais par un effectif :
aucun minimum ni maximum de pages. Les pages obligatoires ne sont exigées que **lorsqu'elles
existent** ; une page déclarée inexistante ne rend pas l'échantillon non représentatif. Cas
structurel : un premier audit n'a jamais de page « déclaration d'accessibilité ».

---

## ADR-12 — Dérogation hors périmètre V1

**Statut : remplacée par ADR-13**

**Décision initiale.** La dérogation pour charge disproportionnée était écartée de la V1, par
crainte d'un interrupteur permettant d'augmenter le taux sans corriger quoi que ce soit.

**Motif du remplacement.** La crainte était fondée, la solution mauvaise. Le RGAA structure la
dérogation non comme un statut mais comme un motif de non-applicabilité, avec son propre
garde-fou normatif.

---

## ADR-13 — La dérogation est un motif de non-applicabilité

**Statut :** active — remplace ADR-12

**Décision.** Il n'existe pas de statut « dérogation ». La dérogation est l'un des motifs de
`NA`, et n'écarte un critère que si le contenu dérogé propose une alternative numérique
accessible.

**Motif.** C'est la structure normative : si le contenu sous dérogation ne propose pas
d'alternative accessible, les critères concernés restent applicables. Le garde-fou est dans la
norme, pas à inventer.

**Conséquences.** Réintégrable en V1 sans risque. Sert directement la déclaration
d'accessibilité, qui distingue non-conformités, dérogations et contenus exemptés.

---

## ADR-14 — Motif obligatoire sur tout `NA`, quatre motifs

**Statut :** active

**Décision.** Tout résultat `NA` porte un motif obligatoire parmi `INEXISTANT`,
`CAS_PARTICULIER`, `EXEMPTE`, `DEROGE`. Un `NA` sans motif est refusé à la saisie.
`CAS_PARTICULIER` référence le cas invoqué dans le référentiel ; `EXEMPTE` et `DEROGE` exigent
une justification textuelle.

**Motif.** Le `NA` est le seul statut qui retire un critère de la base de calcul, donc le seul
levier de falsification du taux. Le motif rend chaque sortie traçable. La déclaration
d'accessibilité exige par ailleurs de distinguer ces catégories : sans motif, elle n'est pas
productible.

**Sur `CAS_PARTICULIER`.** Les cas particuliers du RGAA sont une source normative de
non-applicabilité : lorsqu'un critère invoque un cas particulier présent, il est non applicable.
Probablement le motif le plus fréquent après `INEXISTANT`. Conséquence d'interface : les cas
particuliers sont **visibles au moment de statuer**, contrairement aux tests et aux notes
techniques qui sont en retrait.

---

## ADR-15 — Le questionnaire de contexte suggère, ne décide pas

**Statut :** active

**Contexte.** Le cadrage initial prévoyait qu'un questionnaire préalable écarte les critères
sans objet.

**Décision.** Les réponses produisent des **suggestions**. Les critères concernés sont repliés
et marqués « probablement non applicables », mais restent « non testés » jusqu'à confirmation
explicite. Une confirmation groupée est autorisée.

**Motif.** La prémisse du questionnaire est une déclaration non vérifiée. Un champ de recherche
oublié dans un en-tête écarterait toute la thématique Formulaires — une douzaine de critères
hors du dénominateur, sans que personne ne le voie.

**Conséquences.** Le questionnaire ne peut suggérer que le motif `INEXISTANT`. Les motifs
`EXEMPTE` et `DEROGE` relèvent d'une appréciation juridique et ne sont jamais suggérés.

---

## ADR-16 — Le contexte est une étape distincte du parcours

**Statut : remplacée par ADR-17**

**Décision initiale.** Le contexte des pages constituait la troisième étape du parcours de
configuration.

**Motif du remplacement.** Une fois le questionnaire réduit à un rôle de confort d'affichage
(ADR-15), une étape entière du parcours était disproportionnée.

---

## ADR-17 — Le contexte est une propriété de la page

**Statut :** active — remplace ADR-16

**Décision.** Le contexte est saisi avec la page, dans l'étape Échantillon. Le parcours de
configuration passe de quatre à trois étapes.

**Motif.** Même objet, même geste, même moment. Retire une étape avant le travail réel.

**Conséquences.** Le contexte ne doit pas alourdir l'ajout d'une page : le geste principal reste
« coller une URL », le contexte est replié ou en second plan. Modifier le contexte d'une page
déjà auditée ne touche aucun résultat existant, seulement l'affichage.

---

## ADR-18 — Constat en deux champs distincts

**Statut :** active

**Décision.** Un constat comporte une description de l'anomalie et une recommandation, dans deux
champs séparés.

**Motif.** Deux natures d'information : le constat est factuel et daté, la recommandation est une
préconisation qui peut évoluer. Fusionnés, ils deviennent un champ fourre-tout que personne ne
relit.

**Conséquences.** Rend possible un futur plan de correction regroupé par problème et priorisé,
distinct du rapport d'audit.

---

## ADR-19 — Pas de bibliothèque de recommandations pré-rédigées

**Statut :** active

**Décision.** L'outil ne fournit pas de recommandations de correction pré-écrites par critère.
Il renvoie vers les notes techniques du référentiel et la documentation W3C.

**Motif.** Travail éditorial considérable, vieillissement rapide, et une recommandation
générique appliquée à un contexte particulier est souvent fausse.

**Portée.** N'interdit pas le contenu pédagogique expliquant un critère — seulement la
prescription automatique d'une solution.

---

## ADR-20 — Outils automatiques : mention informative, aucune intégration

**Statut :** active

**Décision.** À l'entrée dans l'audit, un panneau non bloquant recommande de passer d'abord un
outil de test automatique et en cite quelques-uns. Aucune intégration technique.

**Motif.** Environ un quart des critères sont détectables automatiquement, et le travail manuel
est plus fiable sur une interface déjà écrémée. Mais ADR-2 exclut toute interaction avec le site.
La mention a une valeur pédagogique réelle pour un coût technique nul.

**Conséquences.** Aucun lien profond, aucune API, aucune dépendance. Cette limite est
volontaire et ne doit pas être « améliorée ».

---

## ADR-23 — Deux axes de parcours, projections d'une même matrice

**Statut :** active

**Décision.** L'écran d'audit propose deux axes : par critère (défaut) et par page. Ce ne sont
pas deux modes mais deux projections du même jeu de résultats, indexé par couple
(critère, page).

**Motif du défaut par critère.** Comprendre un critère RGAA a un coût cognitif élevé. Le
parcours par critère paie ce coût une fois pour *n* pages ; le parcours par page le paie *n*
fois. Il favorise aussi la cohérence des décisions.

**Conséquences.** Bascule libre, illimitée, dans les deux sens, sans perte ni recalcul. Aucun
mode n'est choisi au début de l'audit. La bascule conserve la position courante : passer de
(critère 4.3, page 2) à la vue page atterrit sur la page 2 au critère 4.3.

---

## ADR-24 — Unité de progression : l'évaluation

**Statut :** active

**Contexte.** La documentation indiquait « *n* critères traités sur *N* » sans définir l'unité,
ce qui a produit un affichage ambigu en conception.

**Décision.** L'unité de progression est l'évaluation, soit un couple (critère, page). Le total
est le nombre de critères multiplié par le nombre de pages. La multiplication doit être
explicite dans le libellé.

**Motif.** C'est l'unité de saisie réelle. Un dénominateur supérieur au nombre de critères du
référentiel est correct mais incompréhensible sans son origine.

**Conséquences.** Un second compteur dérivé — critères entièrement traités sur 106 — est utile
en vue par critère. Les deux compteurs ne doivent jamais être affichés sans distinction nette :
dénominateurs différents, rythmes différents.

---

## ADR-27 — Méthodologie de test visible au moment de statuer

**Statut :** active

**Contexte.** Des conditions de non-applicabilité figurent dans le texte des méthodologies de
test, et pas seulement dans le champ des cas particuliers. Elles ne sont donc pas extractibles
de façon structurée.

**Décision.** La méthodologie complète est consultable depuis l'écran de saisie, sans
navigation.

**Alternatives écartées.**
- *Extraire ces notes par analyse du texte* : fragile, se casse à chaque révision du corpus.
- *Les recopier à la main dans nos données* : duplication d'un contenu normatif, dérive assurée.

**Conséquences.** Densifie encore l'écran d'audit, déjà le plus chargé. C'est le prix de ne pas
masquer des conditions de non-applicabilité qu'on ne sait pas extraire.

---

# Données et technique

## ADR-21 — Corpus transformé depuis la source officielle, deux couches

**Statut :** active

**Décision.** Le corpus n'est jamais saisi ni recopié. Les fichiers officiels sont committés
verbatim dans `source/`, et un script déterministe produit `derived/`.

**Motif.** Le RGAA est publié en JSON par la DINUM sous Licence Ouverte 2.0. Une mise à jour
devient une revue de différentiel plutôt qu'une ressaisie.

**Conséquences.**
- Les fichiers de `source/` ne sont jamais modifiés.
- Les fichiers de `derived/` sont régénérés, jamais corrigés à la main : une correction manuelle
  serait perdue et créerait une divergence silencieuse avec la norme.
- Le script échoue bruyamment sur toute donnée inattendue. Contrôles obligatoires :
  13 thématiques, 106 critères, 258 tests, cohérence des renvois de glossaire.
- La source n'est jamais téléchargée à l'exécution : reproductibilité et fonctionnement hors
  ligne.

---

## ADR-22 — Gel de l'audit sur sa version de référentiel

**Statut :** active

**Décision.** Un audit est figé sur une version de référentiel à sa création. Aucune migration,
jamais, même si le changement paraît anodin. Un audit dont la version n'est plus embarquée
s'ouvre en lecture seule, motif affiché.

**Motif.** Un audit doit rester interprétable dans le temps. Une migration silencieuse
invaliderait les résultats sans que personne s'en aperçoive.

**Contexte renforcé.** Une version 5 du RGAA est annoncée pour fin 2026, avec reformulation des
critères, intégration des WCAG 2.2 et extension aux applications mobiles et documents
bureautiques. Les déclarations publiées avant resteront valables 18 mois, dans la limite des
3 ans à compter de leur publication.

**Conséquences.** L'arrivée d'une nouvelle version créera un besoin de contenu explicatif :
quelle version choisir, ce que devient un audit en cours, à quelle échéance rauditer. C'est du
contenu, pas de l'architecture. Aucune préparation technique n'est justifiée tant que le corpus
V5 n'est pas publié.

---

## ADR-28 — Local-first sans synchronisation distante

**Statut :** active

**Décision.** Les données d'audit restent locales au navigateur. Aucune synchronisation, aucun
compte, aucun envoi vers un serveur sans action explicite. Le partage passe par l'export.

**Motif.** Confidentialité, et absence de besoin V1.

**Conséquences.** Le local-first est une responsabilité autant qu'une promesse : un audit se
déroule sur plusieurs jours et un nettoyage de cache le détruit. L'outil doit informer de la
localisation des données et de la fragilité du stockage, et proposer l'export comme sauvegarde.

---

## ADR-29 — Identifiants non présumés stables entre versions majeures

**Statut :** active

**Contexte.** Une première rédaction supposait les identifiants de critères stables entre
versions quand le contenu l'est.

**Décision.** Les identifiants sont stables **au sein d'une version**. Aucune fonctionnalité ne
repose sur leur stabilité entre versions majeures.

**Motif.** Le RGAA 5 annonce une reformulation et une simplification des critères. La
correspondance entre 4.1.2 et 5 ne peut pas être présumée.

---

## ADR-30 — Représentativité restreinte aux pages obligatoires

**Statut :** active

**Contexte.** `DOMAIN.md` §9 définissait le drapeau comme « l'échantillon satisfait les règles
de composition du référentiel ». Or quatre de ces règles — une page par type de service, un
document téléchargeable, les pages d'aspect distinct, les 10 % de pages aléatoires — ne sont pas
calculables à partir du modèle de données : elles supposent une connaissance du site que l'outil
n'a pas.

**Décision.** Le drapeau porte sur les **seules 7 pages obligatoires** : présentes ou déclarées
inexistantes. Les autres règles sont affichées comme recommandations, hors calcul. La portée
limitée du drapeau est indiquée à côté de lui.

**Alternatives écartées.**
- *Ajouter les champs manquants au modèle* : demanderait à l'utilisateur de déclarer ce qu'est
  un « type de service » et quelles pages sont « aléatoires » — déclaratif, invérifiable,
  laborieux.
- *Laisser la définition en l'état* : l'implémentation aurait tranché en silence, ce
  qu'interdit `SCORING.md` §1.

**Conséquences.** Un drapeau vert ne garantit pas la représentativité complète. L'interface doit
le dire, sans quoi le drapeau devient un faux gage de conformité.

**Précision.** L'appariement d'une page à un rôle obligatoire se fait par `Page.type`, jamais
par l'URL.

---

## ADR-31 — Table de suggestions d'applicabilité : contenu éditorial versionné

**Statut :** active

**Contexte.** Le questionnaire de contexte (ADR-15) suppose une correspondance entre les champs
déclarés et les critères concernés. Cette correspondance n'existe pas dans le RGAA.

**Décision.** Elle est produite par nous, marquée comme **contenu éditorial sans autorité
normative**, versionnée dans `data/editorial/`, distincte de `source/` et de `derived/`.

**Conséquences.**
- `domain/applicabilite.js` quitte le lot 2 pour le lot 5d : l'implémenter sans la table
  reviendrait à l'inventer.
- La table est facultative : son absence désactive les suggestions sans casser l'audit.
- Tout identifiant y est validé contre le référentiel.
- Son contenu reste **à établir critère par critère**, et n'est pas arbitré à ce jour.

**Erreur relevée au passage.** Deux documents citaient « 12 critères Multimédia » : la
thématique 4 en compte **13**. Corrigé.

---

## ADR-32 — Report restreint aux résultats non conformes

**Statut :** active

**Contexte.** `DATA_MODEL.md` §5 décrivait un report copiant statut, motif et justification,
sans restreindre le statut source. Un `NA` était donc techniquement reportable.

**Décision.** Le report n'est possible que depuis un résultat `NC`.

**Motif.** Reporter un `NA` retirerait des critères du dénominateur sur plusieurs pages en un
seul geste, sans que l'auditeur ait examiné chacune — c'est le levier de falsification du taux
(`SCORING.md` §1). La seule action groupée autorisée sur un `NA` reste la confirmation du motif
`INEXISTANT` issue du contexte de page.

**Conséquence secondaire résolue.** `aRelire` vit dans `constat`, lui-même `null` hors `NC` : un
`NA` reporté n'aurait laissé aucune trace. La restriction rend le problème sans objet.

---

## ADR-33 — Agrégation processus : les pages non applicables gardent leur statut

**Statut :** active — précise ADR-26

**Contexte.** La première rédaction de `SCORING.md` §5 appliquait le statut agrégé à **toutes**
les pages du processus. Conséquence non voulue : un `C` sur une page ramenait à `C` les pages où
l'auditeur avait saisi `NA`, les remettant au dénominateur.

**Décision.** L'agrégation ne porte que sur les pages où le critère est applicable. Une page
`NA` conserve son `NA` et son motif.

**Motif.** Le comportement précédent était conforme au texte que j'avais écrit, mais aurait été
lu comme un bug — et surtout, il annulait silencieusement une décision explicite de l'auditeur.

**Précision.** « Première page du processus » désigne `ordreProcessus` minimal, jamais `ordre`.

---

## ADR-34 — Outillage mixte assumé

**Statut :** active

**Contexte.** Le script de transformation est en Python, alors que l'application et les tests
sont en Node sans dépendance.

**Décision.** La mixité est assumée. Le script reste en Python. `data/derived/` est **commité**,
donc ni Netlify ni l'intégration continue n'ont besoin de Python : seul le développeur qui
régénère le corpus en a besoin.

**Motif.** Le script est écrit et éprouvé sur le corpus réel. Le porter n'apporterait qu'une
homogénéité d'outillage, sans bénéfice fonctionnel.

**Conséquence.** Les prérequis sont documentés dans `README.md` et `ARCHITECTURE.md` §9.1. Le
portage reste possible comme tâche isolée si la mixité devient gênante.

---

## ADR-35 — La fourchette prime sur la division par zéro

**Statut :** active

**Contexte.** L'ordre des gardes de `SCORING.md` §8.0, introduit pour traiter l'échantillon
vide, plaçait « aucun critère applicable » avant « au moins un `INDETERMINE` ». Or sur un audit
en cours, aucun critère n'est encore `C` ni `NC` : le dénominateur vaut zéro sans que rien soit
décidé.

**Conséquence non voulue.** Tout audit vierge — et tout audit commencé par la confirmation
groupée des critères non applicables, que l'interface encourage — était déclaré « non
calculable » et recevait un avertissement l'accusant d'une erreur de saisie.

**Décision.** La garde « tous les critères sont `NA` » est évaluée **après** la garde
`INDETERMINE`, et testée comme telle — jamais comme « `applicables_échantillon = 0` ».

**Motif.** Les deux formulations ne sont équivalentes que sur un audit complet. Tant qu'un
critère est indéterminé, l'audit est **inachevé**, pas en défaut.

**Conséquence.** T12 est ajouté à `SCORING.md` §9 avec trois cas — audit vierge, audit
uniquement `NA` non terminé, audit complet tout `NA` — précisément pour discriminer les deux
lectures. Sans lui, l'implémentation aurait tranché en silence.

---

## ADR-36 — Explications accessibles : éditorial facultatif à dégradation gracieuse

**Statut :** active

**Contexte.** `DESIGN_SYSTEM.md` §4.2 impose une « explication accessible » au rang 4 de la
carte de critère, et `DOMAIN.md` §11 exige que les contenus explicatifs soient de la donnée
versionnée. Aucun fichier, aucun schéma, aucun lot ne les produisait.

**Décision.** Traitement identique à ADR-31 : fichier `data/editorial/`, schéma spécifié
(`REFERENTIELS.md` §5.2), contenu non arbitré — **avec dégradation gracieuse**. Un critère sans
explication affiche la carte sans le bloc, sans texte de remplacement.

**Motif.** Rédiger 106 explications relève du travail éditorial qu'ADR-19 a refusé pour les
recommandations. La dégradation gracieuse permet de livrer l'outil sans ce contenu et de
l'enrichir progressivement, plutôt que d'en faire un préalable.

**Distinction avec ADR-19.** Une explication éclaire un critère existant ; une recommandation
prescrit une solution dépendant d'un contexte inconnu. La première est utile même imparfaite,
la seconde est dangereuse dès qu'elle est générique.

---

## ADR-37 — Intégrité du corpus vérifiée au chargement, pas par le manifeste

**Statut :** active

**Contexte.** Le manifeste du lot 0 protège `data/source/**` et `docs/`, mais pas
`data/derived/**` — le corpus effectivement consommé par l'application pouvait donc diverger
sans qu'aucun test ne le détecte.

**Décision.** `data/derived/**` n'entre pas au manifeste. L'intégrité est garantie autrement :
un schéma opposable (`REFERENTIELS.md` §4.3) avec sept invariants, vérifiés par le script à la
production **et** par l'application au chargement.

**Motif.** Le manifeste protège des fichiers écrits à la main. `derived/` est régénéré : y
inscrire des sommes de contrôle imposerait de les mettre à jour à chaque exécution, ce qui les
viderait de leur sens. La vérification au chargement protège aussi contre une altération
manuelle, tout en restant compatible avec la régénération.

**Conséquence.** L'application refuse un corpus non conforme avec un message explicite, plutôt
que de fonctionner sur des données silencieusement fausses.

---

## Journal

| Date | Modification |
|---|---|
| — | Création. Consigne les décisions du cadrage initial, y compris les trois révisées après vérification en source primaire (ADR-3/4, ADR-12/13, ADR-16/17). |
| — | ADR-30 à 34, issues de la revue documentaire préalable au développement. Corrections associées : seuil de 50 % confirmé `[N]`, quatre motifs de `NA` explicités, T8 respécifié, ordre des gardes fixé, condition « taux calculable » ajoutée au déblocage de la déclaration, portée de l'interdiction de « note » restreinte, paires de contraste complétées, `line-strong` corrigé, responsive arbitré. |
