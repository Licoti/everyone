# ROADMAP.md — Découpage du développement

> **Statut : source de vérité pour l'ordonnancement.**
> Ce document découpe le développement en lots, chacun avec un périmètre fermé et un critère de
> vérification objectif. Il ne décrit ni les règles métier, ni l'architecture.

Documents liés : tous les documents de `/docs`.

---

## 1. Principes de découpage

**1. Un lot = un domaine, un livrable, un critère de vérification.** Si le critère de
vérification ne peut pas s'énoncer en une phrase objective, le lot est mal découpé.

**2. Ce qui est invisible se construit en premier.** Une erreur dans le moteur de calcul ne se
voit pas à l'écran : elle produit un chiffre plausible et faux. Le moteur précède donc toute
interface.

**3. Les garde-fous sont exécutables avant d'être utiles.** Les tests d'un lot sont écrits
avant son code, pas après.

**4. Une tâche ne traverse pas plusieurs domaines fonctionnels.** Si une modification touche
`domain/` et `ui/` en même temps, elle est scindée.

**5. Aucun lot n'est « terminé » sans son critère de vérification au vert.**

---

## 2. Lots

### Lot 0 — Socle

**Objet.** Dépôt, structure, outillage, intégration continue.

**Contenu.**
- Arborescence de `ARCHITECTURE.md` §7
- Fichiers officiels du RGAA dans `data/source/rgaa/4.1.2/`, verbatim
- `CLAUDE.md`, `/docs`, `netlify.toml`
- Exécuteur de tests natif de Node, sans framework
- Contrôle du sens des dépendances (`ARCHITECTURE.md` §3)
- Contrôle de vocabulaire : aucun terme proscrit dans le code (ADR-7)
- **Manifeste des fichiers protégés** : `tests/architecture/manifeste.json`, sommes de contrôle
  de `CLAUDE.md`, `docs/*.md` (sauf `JOURNAL.md`) et `data/source/**`. Un test compare les
  sommes et échoue en cas d'écart
- `docs/JOURNAL.md` initialisé
- `npm run build:referentiel` déléguant à `python3`, avec échec explicite si Python est absent
- `README.md` documentant les prérequis : Node 20+, et Python 3.10+ pour le seul build du
  référentiel (`ARCHITECTURE.md` §9.1)
- Déploiement Netlify d'une page vide

**Vérification.** La chaîne d'intégration s'exécute et passe sur un dépôt sans code applicatif.
Le site se déploie. Modifier une ligne d'un document de `/docs` fait échouer `npm test` — à
démontrer.

**Intention du manifeste.** Il ne rend pas la modification impossible, il la rend impossible
**en silence**. Mettre à jour le manifeste est un acte délibéré, visible dans le diff.

---

### Lot 1 — Données de référentiel

**Objet.** Le corpus, transformé et vérifié.

**Référence.** `REFERENTIELS.md`

**Contenu.**
- Script de transformation (`scripts/build-referentiel.py`) — **une base existe, elle est
  incomplète** : voir « Écarts connus » ci-dessous
- Conversion Markdown → HTML restreinte et stricte (`ARCHITECTURE.md` §5.2)
- Assainissement par liste blanche, échec du build hors liste
- Contrôles d'intégrité : 13 / 106 / 258, ancres de glossaire, méthodologies orphelines
- Production de `referentiel.json` et `referentiel.sample.json`

**Vérification.** Le script produit un `referentiel.json` conforme au schéma de
`REFERENTIELS.md` §4.3, avec ses sept invariants. `data/derived/rgaa/4.1.2/` est peuplé et
commité. Le script échoue bruyamment sur une donnée altérée et sur une ancre non résolue non
déclarée — à démontrer par deux tests qui corrompent volontairement l'entrée.

**Écarts connus du script existant**, à corriger dans ce lot :

| # | Écart | Document |
|---|---|---|
| 1 | Émet `formatContenu: markdown` et laisse l'assainissement au rendu | `ARCHITECTURE.md` §5.2 |
| 2 | Aucun convertisseur Markdown → HTML, aucune liste blanche | `ARCHITECTURE.md` §5.2 |
| 3 | Chemins relatifs à `scripts/`, pas à `data/` | `ARCHITECTURE.md` §7 |
| 4 | Reclasse silencieusement toute ancre non résolue en externe | `REFERENTIELS.md` §4.3 |

**Le lot 1 n'est donc pas un lot de constat.** Le script est une base éprouvée sur le corpus
réel — les compteurs 13 / 106 / 258 tombent juste — mais il ne satisfait pas encore le contrat
de `REFERENTIELS.md` §4.3.

**Piège.** Ne pas employer de bibliothèque Markdown généraliste : elle accepterait
silencieusement des constructions non prévues.

---

### Lot 2 — Moteur de conformité

**Objet.** Le calcul, pur, sans interface. **Le lot le plus important du projet.**

**Référence.** `SCORING.md` intégralement, `DOMAIN.md` §5 à §10

**Contenu.**
- `domain/statuts.js` — statuts, motifs de non-applicabilité
- `domain/agregation.js` — processus, puis échantillon
- `domain/conformite.js` — les deux taux, fourchette, cas limites
- `domain/representativite.js` — drapeau (7 pages obligatoires uniquement, `DOMAIN.md` §9)

**Hors de ce lot :** `domain/applicabilite.js` est **reporté au lot 5d**. Il dépend d'une table
de correspondance contexte → critères qui n'existe pas encore et relève du contenu éditorial
(`REFERENTIELS.md` §5.1). L'implémenter ici imposerait de l'inventer.

**Vérification.** **Tous** les jeux de `SCORING.md` §9 passent, **écrits avant le code**.
L'ordre des gardes de §8.0 est respecté. Aucun module de `domain/` n'importe quoi que ce soit.

**T12 est le test décisif de ce lot** : un audit vierge, et un audit où seuls des `NA` ont été
saisis, doivent produire une **fourchette**, jamais « non calculable », jamais l'avertissement
de §8.3.

**Pièges.**
- T1 (90 % de taux moyen pour 0 % de taux global) attrape la confusion entre les deux formules.
  S'il échoue, l'implémentation est fausse à la racine.
- L'agrégation processus s'applique **avant** le calcul du taux de page. Inverser produit des
  taux faux et plausibles.
- « Non calculable » est une valeur de retour à part entière, jamais `0`, `null` ou `NaN`.
- Dans un processus, une page `NA` **conserve son `NA`** : l'agrégation ne porte que sur les
  pages où le critère est applicable (`SCORING.md` §5).
- T8 est un test unitaire de la comparaison au seuil, pas une configuration d'audit — aucun
  taux global ne peut valoir 49,96 %.
- La garde 3 de §8.0 teste « **tous** les critères sont `NA` », jamais
  « `applicables_échantillon = 0` ». Les deux ne sont équivalentes que sur un audit complet.

---

### Lot 3 — Persistance

**Objet.** Stockage local, export, import.

**Référence.** `DATA_MODEL.md`, `ARCHITECTURE.md` §6

**Contenu.**
- Magasins et index IndexedDB (`DATA_MODEL.md` §3)
- Vérification des invariants 1 à 5 **à l'écriture**
- Suppressions en cascade transactionnelles
- Export et import avec contrôles préalables
- `navigator.storage.persist()` et surveillance du quota
- Versionnement de schéma

**Vérification.** Aller-retour export → import sans perte, preuves comprises. Un fichier
altéré est refusé sans écriture partielle. Un audit dont la version de référentiel n'est **pas
embarquée** s'ouvre en lecture seule ; une version antérieure mais embarquée s'ouvre
normalement. Aucun enregistrement orphelin après suppression
d'un audit, d'une page, d'un processus.

**Piège.** Les preuves sont des `Blob` en stockage et du base64 à l'export seulement.

---

### Lot 4 — Socle d'interface

**Objet.** Jetons, primitives, règles d'accessibilité outillées.

**Référence.** `DESIGN_SYSTEM.md`

**Contenu.**
- Jetons CSS de §2.1, **valeurs corrigées** (ne pas reprendre celles de la maquette)
- Typographie, espacements, formes
- Flux unidirectionnel : état → rendu → DOM (`ARCHITECTURE.md` §4)
- Préservation du focus au rendu
- Style de focus visible, global
- Primitives : bouton, champ, dépliant, fenêtre modale, région `aria-live`
- Contrôle automatisé des contrastes depuis les jetons

**Vérification.** Le contrôle des contrastes passe sur **toutes** les lignes du tableau de
§2.2 — le test itère sur le tableau, il ne code aucun effectif en dur. Un test démontre
qu'un rendu de zone contenant l'élément focalisé restitue le focus. Modifier une couleur en
dessous de son seuil fait échouer la chaîne d'intégration.

---

### Lot 5 — Configuration d'un audit

**Référence.** `AUDIT_FLOW.md` §4 à §7

#### 5a — Accueil et création

Accueil, liste des audits, état vide, avertissement de persistance. Création : identité, site,
référentiel figé.

**Vérification.** Un audit créé est persisté, rouvrable après rechargement, et son référentiel
n'est modifiable par aucun chemin d'interface.

#### 5b — Échantillon

Ajout, modification, suppression, réordonnancement de pages. Saisie multiple d'URLs. Suppression
avec confirmation mentionnant le nombre de résultats perdus.

**Vérification.** Ajouter une URL reste un geste rapide. La suppression d'une page supprime ses
résultats et ses preuves, sans orphelin.

#### 5c — Représentativité

Liste de contrôle vivante à trois états, déclaration d'inexistence, drapeau de
représentativité, message pédagogique.

**Vérification.** Le drapeau est correct sur trois cas réels : un site sans mentions légales
déclarées inexistantes (représentatif), un premier audit sans page de déclaration
(représentatif), une page obligatoire ni présente ni déclarée (non représentatif).
L'appariement se fait par `Page.type`, jamais par l'URL. La portée limitée du drapeau est
affichée à côté de lui.

**Piège.** Déclarer une page inexistante coûte un clic, sans confirmation ni avertissement.
Ne jamais afficher d'objectif chiffré du type « au moins N pages ».

#### 5d — Processus, contexte de page, applicabilité, métadonnées

Création de processus et rattachement de pages, avec l'explication de la règle d'agrégation.
Contexte de page en second plan du formulaire. Métadonnées techniques.

**Livrable supplémentaire :** la table éditoriale de suggestions d'applicabilité
(`REFERENTIELS.md` §5.1) et `domain/applicabilite.js`, reportés du lot 2. Le **chargement** du
fichier d'explications accessibles (`REFERENTIELS.md` §5.2) relève du lot 6a ; son **contenu**
n'est requis par aucun lot.

**Vérification.** Le contexte distingue bien `true`, `false` et `null`. Le modifier sur une page
déjà auditée ne change aucun résultat. Tout identifiant de la table est validé contre le
référentiel. L'absence de table désactive les suggestions sans casser l'audit.

**Arbitrage requis avant ce lot.** Le contenu de la table n'est pas décidé : il doit être
établi critère par critère et validé. Ne pas l'inventer.

---

### Lot 6 — Écran d'audit

**Objet.** Le cœur. **Le lot le plus difficile.**

**Référence.** `AUDIT_FLOW.md` §9, `DESIGN_SYSTEM.md` §4.1 à §4.5

#### 6a — Carte de critère, en lecture seule

Ordre imposé de `DESIGN_SYSTEM.md` §4.2. Cas particuliers visibles, tests en retrait et
repliés, méthodologie accessible sans navigation, notes et références repliées.

**Vérification.** Le critère 1.3 (9 tests, 2 cas particuliers, 12 termes) et le critère 2.1
(1 test, 0 cas particulier, 2 termes) s'affichent dans le **même gabarit**, sans rupture ni
vide. Un critère sans cas particulier affiche un bloc explicite. Un critère **sans explication
accessible** affiche la carte sans ce bloc, sans texte de remplacement
(`REFERENTIELS.md` §5.2).

**Comprend le responsive de la carte et de la matrice** (`DESIGN_SYSTEM.md` §7.1), y compris
la bascule en cartes empilées sous 1024 px. Concevoir le tableau sans sa forme étroite
obligerait à refaire le lot 6.

**À faire en premier et seul.** Si le gabarit ne tient pas sur les deux extrêmes de contenu et
aux quatre largeurs, tout le reste du lot 6 est à refaire.

#### 6b — Sélecteur de statut et persistance

Sémantique radio, icônes distinctives, cibles 44 px, état non testé. Écriture et suppression
d'un `Resultat`.

**Vérification.** Le bouton « Effacer la décision » (`DESIGN_SYSTEM.md` §4.1) supprime
l'enregistrement, demande confirmation si un constat ou une preuve existe, et restitue le focus
au groupe de statuts. Aucun calcul dans `ui/`.

**Piège.** `aria-pressed` est incompatible avec `role="radiogroup"`. Le statut n'est jamais
porté par la seule couleur.

#### 6c — Motif de non-applicabilité

Quatre motifs, sélection du cas particulier invoqué, justification obligatoire pour
`EXEMPTE` et `DEROGE`, explications par option.

**Vérification.** Aucun `NA` enregistrable sans motif. La validation reste inactive avec
l'explication de ce qui manque.

#### 6d — Constat et report

Deux champs distincts, preuves, tests en échec, report de la **décision** sur d'autres pages
avec marquage « à relire ».

**Vérification.** Le report n'est proposé que depuis un `NC`. Il copie le statut et le constat,
marque `aRelire`, et ne copie **jamais** les preuves. Aucun chemin d'interface ne permet de
reporter un `NA`.

#### 6e — Bascule d'axe

Vue par critère et vue par page, sur la même table et les deux index composites.

**Vérification.** La bascule conserve la position et le focus. Aucune saisie n'est perdue. Un
statut saisi dans une vue est immédiatement visible dans l'autre. Aucune duplication de données
par axe.

#### 6f — Navigation, filtres, glossaire

Navigation par thématique avec unité nommée, filtres par statut dont « à traiter », termes de
glossaire activables au clavier, critères probablement non applicables avec confirmation
groupée.

**Vérification.** Parcours complet au clavier, sans souris. La confirmation groupée applique
le motif `INEXISTANT` et reste réversible.

---

### Lot 7 — Rapport

**Objet.** Restitution et explication.

**Référence.** `AUDIT_FLOW.md` §10, `SCORING.md` §10

#### 7a — En-tête et base de calcul

Les deux états — fourchette et taux définitif. Base de calcul ventilée par motif, accolée au
chiffre. Avertissement de représentativité avant le chiffre. État de conformité.

**Vérification.** Aucun taux affiché tant qu'un critère est indéterminé. Un taux n'est jamais
affiché sans sa base de calcul. Un taux exact de 49,96 % s'affiche « 50,0 % » et l'état reste
« non conforme ».

#### 7b — Vues par critère et par page

**Vérification.** Chaque non-conformité est atteignable depuis les deux vues, avec son constat.

#### 7c — Vue suivi et descente explicative

Taux moyen en section secondaire, expliqué. Descente du taux global vers les critères, les
pages, les constats.

**Vérification.** Le taux moyen n'apparaît que dans cette vue, jamais en en-tête ni à côté du
taux global.

---

### Lot 8 — Exports

**Objet.** Livrables.

**Référence.** `AUDIT_FLOW.md` §11, `SCORING.md` §10.3, `DATA_MODEL.md` §6.3

**Contenu.**
- Sauvegarde d'audit (déjà au lot 3), rapport d'audit, déclaration d'accessibilité
- Conditions de déblocage, nommées et actionnables
- Avertissements de portée **dans les fichiers**

**Vérification.** L'export de déclaration n'est disponible que si les **quatre** conditions de
`SCORING.md` §10.3 sont réunies, dont « taux global calculable ». Chaque condition manquante est
nommée avec son action de résolution. Aucun bouton désactivé muet.

**Point ouvert.** Format du rapport exporté — à trancher à l'ouverture du lot.

---

### Lot 9 — Accessibilité et stabilisation

**Objet.** Rendre l'outil exemplaire, puis le prouver.

**Contenu.**
- Responsive des écrans autres que l'écran d'audit (celui-ci est traité au lot 6a)
- États vides, erreurs, chargements
- Parcours clavier complet, ordre de tabulation, régions `aria-live`
- Essais avec lecteur d'écran (NVDA ou VoiceOver)
- Gestion des erreurs de stockage, saturation de quota
- Contenus explicatifs relus

**Vérification finale.** **L'outil s'audite lui-même.** Un audit RGAA de l'application, mené
dans l'application, avec un échantillon représentatif. Objectif : conformité totale, et à
défaut, chaque non-conformité documentée et justifiée.

---

## 3. Ordre et dépendances

```
0 ─→ 1 ─→ 2 ─→ 3 ─┐
                   ├─→ 5a→5b→5c→5d ─→ 6a→6b→6c→6d→6e→6f ─→ 7a→7b→7c ─→ 8 ─→ 9
              4 ───┘
```

Les lots 3 et 4 sont indépendants et peuvent être menés dans un ordre quelconque. Tous les
autres sont séquentiels.

**Sur le découpage fin.** Les lots 5, 6 et 7 sont subdivisés parce qu'ils traversent trop de
sujets pour tenir dans une seule tâche vérifiable. Chaque sous-lot a son propre critère : c'est
lui qui commande, pas le volume de code.

**[Règle] Le lot 2 précède toute interface, sans exception.** C'est du calcul pur, entièrement
spécifié et entièrement testable. Le construire après l'écran reviendrait à valider les
formules à l'œil sur des chiffres plausibles.

---

## 4. Hors périmètre V1

Rappel de `PRODUCT.md` §7 — à ne pas entreprendre, même si l'occasion paraît favorable.

Analyse automatique du site · crawler · tests automatisés · analyse par IA · mode d'audit WCAG ·
vue WCAG dérivée · ré-audit et comparaison · plan de correction priorisé · bibliothèque de
recommandations · comptes et collaboration · synchronisation · audit d'éco-conception.

---

## 5. Après la V1

Par valeur décroissante estimée, sans engagement.

| Sujet | Motif |
|---|---|
| Plan de correction priorisé | Le document que les équipes utilisent réellement |
| Vue WCAG dérivée | Donnée déjà présente, coût de collecte nul |
| Ré-audit et comparaison | Besoin réel, modèle déjà compatible |
| Accueil du RGAA 5 | Échéance connue (fin 2026) — contenu explicatif avant tout |
| Guides et ressources | Vision plateforme |
| Audit d'éco-conception | Vision plateforme |

---

## 6. Journal

| Date | Modification |
|---|---|
| — | Création. Neuf lots, ordonnés du calcul vers l'interface. |
| — | Subdivision des lots 5, 6 et 7 en sous-lots à critère unique. Ajout du manifeste des fichiers protégés au lot 0. |
| — | Revue préalable : `applicabilite.js` reporté du lot 2 au lot 5d, responsive de la matrice intégré au lot 6a, report restreint aux `NC` au lot 6d, quatrième condition de déblocage au lot 8, prérequis Python au lot 0. |
| — | Deuxième revue : lot 1 requalifié avec ses quatre écarts connus ; T12 posé en test décisif du lot 2 ; effacement de décision au lot 6b ; dégradation gracieuse des explications au lot 6a ; compteurs figés supprimés. |
