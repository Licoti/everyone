# JOURNAL.md — Constats d'implémentation

> **Statut : écrit par Claude Code, en ajout uniquement.**
> Ce fichier recueille ce qui s'écarte de la documentation ou lui manque : pièges rencontrés,
> contournements, dettes assumées, incohérences documentaires, désaccords.
>
> **Il n'a aucune autorité.** Une entrée ne modifie aucune règle : elle signale un point à
> arbitrer. Les décisions restent dans `DECISIONS.md`, les règles dans leurs documents
> respectifs.
>
> **Règles :** une entrée n'est jamais modifiée ni supprimée. Le statut `ouvert` est le seul
> que Claude Code peut poser ; le passage à `traité` ou `accepté` relève d'un arbitrage humain.

---

## Types d'entrée

| Type | Signification | Traitement attendu |
|---|---|---|
| `PIEGE` | Comportement correct qui paraît être un bug, ou l'inverse | À reporter dans `CLAUDE.md` si récurrent |
| `CONTOURNEMENT` | Solution non idéale retenue faute de mieux | À réexaminer |
| `DETTE` | Raccourci assumé | À planifier |
| `INCOHERENCE` | Deux documents se contredisent | **À corriger dans `/docs`** |
| `MANQUE` | Information absente de la documentation | **À compléter dans `/docs`** |
| `DESACCORD` | Décision appliquée mais jugée discutable | À arbitrer, éventuellement nouvel ADR |

`INCOHERENCE` et `MANQUE` sont les plus importants : ils signalent que la documentation a un
trou, et qu'une interprétation vit désormais dans le code. Les traiter en priorité.

---

## Format

```markdown
## [TYPE] Titre court
**Lot :** 6b · **Date :** 2026-08-11 · **Statut :** ouvert

**Constat.** Ce qui a été observé, factuellement.
**Document concerné.** `SCORING.md` §7.2, ou « aucun ».
**Ce que j'ai fait.** La décision effectivement prise dans le code.
**Ce qu'il faudrait.** Ce qui résoudrait durablement le point.
```

---

## Entrées

### Constats nés du lot 0

## [INCOHERENCE] Portée du contrôle de vocabulaire : le code seul, jamais les documents
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** ADR-7 bannit « score » « de l'interface, du code **et de la documentation** ». Or
`DECISIONS.md` ADR-5 emploie « une formule de score » et « Le scoring », et `DOMAIN.md` §3
qualifie le critère d'« unité de notation » — l'emploi que ce même §3 proscrit huit lignes plus
bas. Ces trois fichiers sont protégés par le manifeste : un contrôle qui les scanne échouerait
sans correctif possible.
**Document concerné.** `DECISIONS.md` ADR-7, `DOMAIN.md` §3.
**Ce que j'ai fait.** Le contrôle porte sur `src/`, `scripts/`, `tests/` et `index.html`,
conformément à `CLAUDE.md` (« aucun terme proscrit dans le code »).
**Ce qu'il faudrait.** Retirer « et de la documentation » d'ADR-7, ou corriger `DOMAIN.md` §3
(« unité d'évaluation ») et ADR-5.

## [PIEGE] Le nom d'un document source de vérité déclenche le contrôle de vocabulaire
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** Le document qui définit les calculs s'appelle `SCORING.md`. Le protocole de
`CLAUDE.md` impose de citer en commentaire le document qui fonde une décision. Toute citation
déclenchait donc le contrôle.
**Document concerné.** `CLAUDE.md` (protocole de lot), ADR-7.
**Ce que j'ai fait.** Les citations de nom de fichier sont neutralisées avant analyse : citer
un document n'est pas employer le terme qu'il contient. Couvert par un test dédié.
**Ce qu'il faudrait.** Rien à court terme. Si le document devait un jour être renommé, la
liste `CITATIONS` de `tests/architecture/vocabulaire.test.js` devient inutile.

## [PIEGE] Le contrôle de vocabulaire signalera « à noter que » en commentaire
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** `DOMAIN.md` §3 proscrit explicitement la forme `noter`. Or « à noter que » est une
tournure banale d'un commentaire en français, sans rapport avec la notation.
**Document concerné.** `DOMAIN.md` §3.
**Ce que j'ai fait.** J'applique la règle telle qu'elle est écrite : `noter` est refusé.
**Ce qu'il faudrait.** Employer « à relever », « à signaler ». Si les faux positifs se
multiplient, restreindre `noter` aux identifiants plutôt qu'au texte.

## [INCOHERENCE] `ARCHITECTURE.md` §7 annonce 11 jeux de tests, `SCORING.md` §9 en compte 12
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** L'arborescence de `ARCHITECTURE.md` §7 porte « `tests/domain/` dont les **11** jeux
de `SCORING.md` §9 ». Le §9 en énumère douze, T12 ayant été ajouté par ADR-35 — et `ROADMAP.md`
en fait le test décisif du lot 2. C'est en outre l'effectif figé que `DESIGN_SYSTEM.md` §2.2 et
`ROADMAP.md` interdisent ailleurs.
**Document concerné.** `ARCHITECTURE.md` §7.
**Ce que j'ai fait.** Rien : sans effet tant que `tests/domain/` est vide.
**Ce qu'il faudrait.** Écrire « tous les jeux de `SCORING.md` §9 », sans effectif.

## [CONTOURNEMENT] `node --test` : forme glob retenue, qui suppose Node ≥ 22
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** Sur Node 24, passer un répertoire à `node --test` échoue
(`MODULE_NOT_FOUND`), y compris lorsqu'il contient des fichiers de test. Seules la forme sans
argument et la forme glob fonctionnent. Or la forme glob n'est pas disponible sur toutes les
versions ≥ 20 annoncées par `ARCHITECTURE.md` §9.1.
**Document concerné.** `ARCHITECTURE.md` §9.1.
**Ce que j'ai fait.** Les commandes `npm test`, `test:domain`, `test:arch` emploient la forme
glob. Un répertoire de tests vide passe alors à zéro test, sans erreur — c'est ce qui permet à
`test:domain` d'exister avant le lot 2. L'intégration continue est épinglée sur Node 24.
**Ce qu'il faudrait.** Vérifier le comportement sur Node 20 et, le cas échéant, relever le
prérequis de `ARCHITECTURE.md` §9.1 et du `README.md` à Node 22.

## [DETTE] Quatre fichiers hors de l'arborescence documentée
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** `ARCHITECTURE.md` §7 ne prévoit ni `tests/architecture/manifeste.mjs` (logique de
calcul et de comparaison, partagée entre le test et la commande de mise à jour), ni
`scripts/serveur-dev.mjs` (`npm run dev`, qu'aucun document ne spécifie), ni
`scripts/build-referentiel.mjs` (l'enveloppe Python exigée par le lot 0), ni
`.github/workflows/ci.yml`.
**Document concerné.** `ARCHITECTURE.md` §7.
**Ce que j'ai fait.** Ces quatre fichiers existent. Aucun n'introduit de dépendance.
**Ce qu'il faudrait.** Les inscrire dans l'arborescence de `ARCHITECTURE.md` §7.

## [MANQUE] Aucun document ne nomme le fournisseur d'intégration continue
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** `ARCHITECTURE.md` §3 et §8 renvoient à « l'intégration continue » sans jamais dire
laquelle. `ROADMAP.md` lot 0 en fait un critère de vérification.
**Document concerné.** `ARCHITECTURE.md` §8, `ROADMAP.md` lot 0.
**Ce que j'ai fait.** GitHub Actions, le dépôt ayant un distant GitHub. Aucune installation,
aucun build : `npm test` seul.
**Ce qu'il faudrait.** L'inscrire dans `ARCHITECTURE.md` §9, ou choisir autrement.

## [MANQUE] La politique de sécurité devra accueillir `blob:` pour les preuves
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert

**Constat.** `netlify.toml` applique `default-src 'self'` sans exception, conformément à
`ARCHITECTURE.md` §9. Or les preuves sont stockées en `Blob` (`DATA_MODEL.md` §2.5) et seront
affichées via `URL.createObjectURL`, ce qui exige `img-src 'self' blob:`.
**Document concerné.** `ARCHITECTURE.md` §9, `DATA_MODEL.md` §2.5.
**Ce que j'ai fait.** Politique stricte sans `blob:` — aucune preuve n'existe avant le lot 6d.
**Ce qu'il faudrait.** Étendre `img-src` au lot 6d, et non plus tôt.

---

### Constats de la revue préalable, à traiter au lot indiqué

## [INCOHERENCE] « Le taux moyen est systématiquement supérieur au taux global » est faux
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 2**

**Constat.** L'affirmation est marquée `[N]`, donc non négociable. Contre-exemple : 2 pages,
10 critères ; page 1 : critère 1 `NC`, critères 2 à 10 `NA` ; page 2 : tout `C`. Taux de page :
0 % et 100 %, donc **taux moyen 50 %**. Statuts échantillon : critère 1 `NC`, critères 2 à 10
`C`, donc **taux global 90 %**. Le taux moyen est inférieur. Le RGAA établit que les deux taux
divergent ; le sens de la divergence est une inférence, pas une règle normative.
**Document concerné.** `DOMAIN.md` §7.2, `SCORING.md` §7.3, `DECISIONS.md` ADR-6.
**Ce que j'ai fait.** Rien encore. Le moteur ne doit comporter aucune assertion `moyen ≥ global`.
**Ce qu'il faudrait.** Requalifier l'affirmation en `[P]` et la reformuler. La hiérarchie
d'affichage d'ADR-6 tient sans elle : le taux moyen reste manipulable et sensible à la
composition de l'échantillon.

## [MANQUE] Ce qu'affichent le bandeau et le rapport dans les états `VIDE` et `BROUILLON`
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 2, puis 7a**

**Constat.** `AUDIT_FLOW.md` §2 n'accorde à `BROUILLON` que « Configuration », et §3 ne prévoit
la conformité que pour `EN_COURS` et `COMPLET`. Mais `SCORING.md` T12 cas A exige qu'un audit
vierge produise une fourchette 0 %–100 % : c'est précisément l'état `BROUILLON`. Pour `VIDE`,
T11 interdit toute fourchette sans dire ce qui s'affiche à la place.
**Document concerné.** `AUDIT_FLOW.md` §2 et §3, `SCORING.md` §8.0, T11, T12.
**Ce que j'ai fait.** Rien encore. Le moteur suivra `SCORING.md` sans réserve.
**Ce qu'il faudrait.** Trancher l'affichage : fourchette 0 %–100 % en `BROUILLON`, ou libellé
« audit non commencé ». Et le libellé de `VIDE`.

## [MANQUE] Type de retour de l'avertissement « aucun critère applicable »
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 2**

**Constat.** `SCORING.md` T9 et T12 exigent qu'un avertissement soit « émis » ou « non émis ».
§8.6 spécifie « non calculable » comme valeur de retour à part entière, mais rien n'est dit de
la forme des avertissements.
**Document concerné.** `SCORING.md` §8.3, §8.6, §9.
**Ce que j'ai fait.** Rien encore.
**Ce qu'il faudrait.** Fixer la signature au lot 2 : liste d'avertissements typés plutôt qu'un
booléen, l'export du rapport devant les reproduire.

## [MANQUE] L'invariant 4 du corpus n'est pas implémentable
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 1**

**Constat.** `REFERENTIELS.md` §4.3 impose « tout renvoi de critère à critère référence un `id`
existant ». Le schéma ne comporte aucun champ pour ces renvois, et le corpus n'en contient
aucun sous forme de lien : les 116 ancres distinctes pointent toutes vers le glossaire, sauf
l'unique ancre externe déclarée. Les renvois entre critères sont du texte.
**Document concerné.** `REFERENTIELS.md` §4.3, invariant 4.
**Ce que j'ai fait.** Rien encore. En l'état, le lot 1 ne peut pas satisfaire son critère de
vérification (« ses sept invariants »).
**Ce qu'il faudrait.** Retirer l'invariant, ou ajouter le champ et la règle d'extraction.

## [PIEGE] La liste blanche de balises se heurte aux balises citées en code
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 1**

**Constat.** `ARCHITECTURE.md` §5.2 énonce que « toute balise hors liste fait échouer le
build ». Le corpus des critères contient 594 occurrences de `<`, dont 586 **à l'intérieur de
code en ligne** : `` `<script>` ``, `` `<marquee>` ``, `` `<canvas>` `` sont des noms de balises
cités, pas du balisage. Hors code en ligne, il ne reste que 8 occurrences réelles — `<a>` deux
fois, `<span>` six fois — toutes sur la liste blanche. Le corpus comporte en outre 17 champs où
un lien Markdown est imbriqué dans du code en ligne.
**Document concerné.** `ARCHITECTURE.md` §5.2, `REFERENTIELS.md` §4.1.
**Ce que j'ai fait.** Rien encore : c'est le périmètre du lot 1.
**Ce qu'il faudrait.** Préciser que la liste blanche porte sur le HTML **produit**, jamais sur
le texte source, et fixer l'ordre des passes : code en ligne d'abord, échappement de `<`,
aucun lien créé à l'intérieur d'un code.

## [INCOHERENCE] Import d'un audit dont la version de référentiel n'est pas embarquée
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 3**

**Constat.** `DATA_MODEL.md` §6.2 énonce les deux traitements. Sa liste de contrôles préalables
place « version de référentiel embarquée » parmi les contrôles bloquants, suivie de « aucun
import partiel : un contrôle échoue, rien n'est écrit » ; trois lignes plus bas, le même §6.2
dit que l'audit « s'importe en lecture seule ». `AUDIT_FLOW.md` §12 et ADR-22 disent lecture
seule. S'y ajoute une question non traitée : sans le corpus, on n'a ni intitulé de critère, ni
base de calcul, ni cas particuliers — ce qu'affiche cet écran n'est décrit nulle part.
**Document concerné.** `DATA_MODEL.md` §6.2, `AUDIT_FLOW.md` §12, ADR-22.
**Ce que j'ai fait.** Rien encore.
**Ce qu'il faudrait.** Trancher, et spécifier le contenu de l'écran dégradé si la lecture seule
est retenue.

## [INCOHERENCE] Le report écrase sans confirmation ce que l'effacement protège
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 6d**

**Constat.** `DATA_MODEL.md` §5 fait « créer/**écraser** le Resultat » sur chaque page cible.
Reporter un `NC` sur huit pages peut donc détruire huit décisions `C` ou `NA` et leurs
constats en un geste, sans confirmation ni décompte — alors que `DESIGN_SYSTEM.md` §4.1 impose
une confirmation chiffrée pour effacer **une seule** décision portant un constat. Le sort des
preuves de la cible écrasée n'est pas défini : `§4` ne décrit la cascade que sur la suppression.
**Document concerné.** `DATA_MODEL.md` §5 et §4, `DESIGN_SYSTEM.md` §4.1.
**Ce que j'ai fait.** Rien encore.
**Ce qu'il faudrait.** Décider si le report ignore les pages déjà statuées, les liste pour
confirmation, ou écrase — et le sort des preuves existantes.

## [INCOHERENCE] L'anneau de focus échoue sur les boutons de statut sélectionnés
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne les lots 4 et 6b**

**Constat.** `DESIGN_SYSTEM.md` §6.1 exige 3:1 entre l'anneau de focus et le fond adjacent
(WCAG 2.4.11) et ne prévoit le passage au blanc que sur fond `brand`. Recalculé depuis les
jetons : `brand` sur `ok` = **2,61**, `brand` sur `ko` = **2,63**. Par ailleurs `blanc` sur
`ink-700` — le bouton « Non applicable » sélectionné (§4.1) — vaut 8,26 mais ne figure pas dans
un tableau §2.2 déclaré « exhaustif et opposable », donc littéralement non autorisé.
**Document concerné.** `DESIGN_SYSTEM.md` §2.2, §4.1, §6.1.
**Ce que j'ai fait.** Rien : le lot 4 livre les jetons. Les 41 lignes du tableau §2.2 ont été
recalculées par ailleurs — aucun écart supérieur à 0,02, aucune ligne sous son seuil.
**Ce qu'il faudrait.** Étendre l'anneau blanc à tout fond de statut plein, et ajouter les
paires manquantes au tableau, faute de quoi le contrôle du lot 4 passera au vert sur un écran
non conforme.

## [INCOHERENCE] Deux jetons prescrits pour la bordure des blocs éditoriaux
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 4**

**Constat.** `DESIGN_SYSTEM.md` §6.3 prescrit un « filet `info-line` » pour les blocs
éditoriaux ; §2.2 liste `line-strong` / `info-tint` (3,60) comme « Bordure des blocs
éditoriaux ». Mesuré : `info-line` sur `info-tint` = **1,12**. Si le filet porte la distinction
normatif / éditorial (principe 4 du §1), il porte de l'information et 1,12 est disqualifiant.
**Document concerné.** `DESIGN_SYSTEM.md` §2.2 et §6.3.
**Ce que j'ai fait.** Rien.
**Ce qu'il faudrait.** Choisir l'un des deux jetons.

## [MANQUE] L'accueil affiche une conformité par audit, sans valeur dérivée persistée
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 5a**

**Constat.** `AUDIT_FLOW.md` §4 place la conformité dans la liste des audits. Or aucune valeur
dérivée n'est persistée (`DATA_MODEL.md` §1) et le référentiel est chargé « selon la version de
l'audit ouvert » (`ARCHITECTURE.md` §5.1) — or aucun audit n'est ouvert sur l'accueil.
L'afficher suppose de charger tous les résultats de tous les audits et chaque version de
référentiel concernée, sur l'écran le plus léger du produit.
**Document concerné.** `AUDIT_FLOW.md` §4, `ARCHITECTURE.md` §5.1.
**Ce que j'ai fait.** Rien.
**Ce qu'il faudrait.** Décider ce que porte la liste : l'état seul, calculable sans corpus
(présence de pages, présence de résultats), la conformité n'étant calculée qu'à l'ouverture.

## [MANQUE] La table de suggestions d'applicabilité n'est pas arbitrée
**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert · **Concerne le lot 5d**

**Constat.** `REFERENTIELS.md` §5.1 déclare son contenu « indicatif », « à établir critère par
critère avant implémentation » et « non arbitré ». `ROADMAP.md` 5d le confirme : « Arbitrage
requis avant ce lot. Ne pas l'inventer. »
**Document concerné.** `REFERENTIELS.md` §5.1, `ROADMAP.md` lot 5d.
**Ce que j'ai fait.** Rien. Aucun lot antérieur n'en dépend.
**Ce qu'il faudrait.** Décider qui produit cette table et quand. À défaut, le lot 5d se réduit
aux processus et aux métadonnées, et la suggestion d'applicabilité sort de la V1.
