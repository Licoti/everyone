# Constats — lot 1

> **En ajout uniquement.** Une entrée n'est jamais modifiée ni supprimée. Le statut
> `ouvert` est le seul que Claude Code pose ; `traité` et `accepté` relèvent d'un
> arbitrage humain.
>
> L'index de tous les constats est `docs/JOURNAL.md`, régénéré par
> `npm run journal -- --ecrire`. Le gabarit d'une entrée y figure.

---

### Constats nés du lot 1
## [INCOHERENCE] La liste blanche d'assainissement rejette des balises et attributs présents dans le corpus officiel
**Lot :** 1 · **Date :** 2026-09-10 · **Statut :** ouvert · **Concerne le lot 1, puis les lots 6a et 6f**

**Constat.** `ARCHITECTURE.md` §5.2 fixe une liste blanche (`p`, `ul`, `ol`, `li`, `strong`,
`em`, `code`, `br`, `a`, `span` ; aucun attribut sauf `href` restreint aux ancres internes et à
`https:`, et `class`), impose que « toute balise ou attribut hors liste fait échouer le build »,
et énonce que « le corpus n'emploie qu'un sous-ensemble : liens vers le glossaire, code en
ligne, gras, listes ordonnées et non ordonnées ». La mesure sur `data/source/rgaa/4.1.2/`
contredit cette description :

- `glossaire.json` — 4 occurrences de `<abbr lang="en" title="web content accessibility
  guidelines">`, des `<span lang="en">`, et 4 liens `href="http://www.w3.org/TR/wai-aria-practices/"`
  (`http:`, non `https:`) ;
- `methodologies.json` — la méthodologie `11.13.1` porte un `<a rel="noreferrer noopener"
  target="_blank" title="…" href="…">` écrit en HTML brut au milieu du texte Markdown ;
- `criteres.json` — la note technique du critère 11.13 porte trois `<span lang="en">`, également
  en HTML brut dans le texte Markdown.

Appliquée à la lettre, la règle fait échouer le build sur le corpus officiel, qui est verbatim et
protégé par le manifeste : l'échec ne serait corrigeable ni dans la source, ni par le script.
`REFERENTIELS.md` §11 range d'ailleurs toujours « Assainissement HTML : liste blanche de balises
à arrêter » parmi les points ouverts, alors que §4.3 en fait l'invariant 6 du corpus produit.
Quatre décisions manquent, et aucune ne se déduit d'un document : le périmètre de la liste
blanche (HTML produit par le convertisseur, HTML déjà présent dans le texte source, ou les deux) ;
le sort des balises et attributs hors liste présents dans le corpus (`abbr`, `lang`, `title`,
`rel`, `target`) ; le sort des `href` en `http:` ; le traitement du HTML brut présent dans le
Markdown source, face à la règle « le convertisseur échoue sur toute autre syntaxe ».

**Document concerné.** `ARCHITECTURE.md` §5.2 ; `REFERENTIELS.md` §4.1, §4.3 (invariant 6) et §11.
**Ce que j'ai fait.** Rien. Le chantier est arrêté avant sa découpe : aucune fiche n'a été
écrite, aucun ticket n'existe, le script de transformation n'a pas été touché. Trancher l'un de
ces quatre points reviendrait à inventer une règle d'assainissement absente de la documentation.
**Ce qu'il faudrait.** Trancher les quatre points ci-dessus dans `ARCHITECTURE.md` §5.2, puis
retirer la ligne correspondante des points ouverts de `REFERENTIELS.md` §11 — la liste blanche
ne peut pas être à la fois opposable au build et déclarée ouverte. Tant que ce n'est pas fait,
le lot 1 ne peut pas produire un `referentiel.json` conforme à l'invariant 6 sans arbitrage.

## [DETTE] `tests/referentiel/` n'existe pas dans l'arborescence du dépôt documentée
**Lot :** 1 · **Date :** 2026-09-11 · **Statut :** ouvert

**Constat.** `ARCHITECTURE.md` §8 nomme une portée de test « Référentiel — contrôles d'intégrité
du script : 13 / 106 / 258 », mais l'arborescence de §7 n'énumère sous `tests/` que `domain/`,
`storage/` et `architecture/`. La portée existe donc sans emplacement dans le dépôt. Le ticket
1-1 exige ce test : il fallait lui donner un répertoire, et aucun des trois ne convient —
`architecture/` porte le contrôle du sens des dépendances de `src/` et du vocabulaire, pas la
vérification d'un fichier de données produit par un script.

**Document concerné.** `ARCHITECTURE.md` §7 (arborescence) et §8 (portée « Référentiel »).
**Ce que j'ai fait.** Créé `tests/referentiel/corpus.test.js`, hors de l'arborescence de §7. Le
répertoire est couvert par le glob de `npm test` (`tests/**/*.test.js`) et s'exécute donc avec
les autres, mais aucun document ne le mentionne.
**Ce qu'il faudrait.** Ajouter `tests/referentiel/` à l'arborescence de `ARCHITECTURE.md` §7, en
regard de la portée « Référentiel » déjà présente en §8. Le document est protégé par le
manifeste : l'arbitrage appartient à l'humain.

## [INCOHERENCE] Les tests du lot 1 exécutent Python, que §9.1 réserve au build
**Lot :** 1 · **Date :** 2026-09-11 · **Statut :** ouvert

**Constat.** `ARCHITECTURE.md` §9.1 range en deux lignes disjointes de son tableau d'outillage
« Build du référentiel : **Python 3.10+** — nécessaire au développeur régénérant
`data/derived/` » et « Tests : **Node 20+**, exécuteur natif — nécessaire au développeur, à
l'intégration continue », puis énonce que Python « n'est nécessaire ni au déploiement, ni aux
tests, ni à l'application ». Or le critère de vérification du lot 1 (`ROADMAP.md` §2) exige que
l'échec du build « sur une donnée altérée et sur une ancre non résolue non déclarée » soit
« démontré par deux tests qui corrompent volontairement l'entrée » : ces deux tests ne peuvent
constater l'échec du script qu'en l'exécutant, donc en exigeant `python3`. Les deux énoncés ne
peuvent pas être vrais ensemble. Depuis ce ticket, `npm test` échoue sur une machine sans
Python 3.10+, ce que §9.1 promet l'inverse.

**Document concerné.** `ARCHITECTURE.md` §9.1 (tableau de la chaîne d'outillage et [Règle]
« `data/derived/**` est commité ») ; `ROADMAP.md` §2 lot 1 (Vérification).
**Ce que j'ai fait.** Suivi `ROADMAP.md`, qui a autorité sur le critère du lot, conformément à
l'arbitrage rendu à la découpe. `tests/referentiel/harnais.mjs` détecte `python3` par
`scripts/python3.mjs` — seuil 3.10 énoncé au même endroit que pour `npm run build:referentiel` —
et **lance une exception explicite** si l'interpréteur manque ou est trop ancien. Aucun `skip` :
un test ignoré en silence viderait de sa substance le critère du lot. Le harnais rejoue le
script dans un arbre temporaire, sans étendre son interface ni écrire dans le dépôt.
**Ce qu'il faudrait.** Trancher §9.1 : soit la ligne « Tests » y mentionne Python 3.10+ comme
requis pour la portée « Référentiel » de §8, soit le critère du lot 1 renonce à démontrer
l'échec du build par des tests. Le document est protégé par le manifeste : l'arbitrage
appartient à l'humain. **Aucun lot de `ROADMAP.md` §2 ne porte la chaîne d'outillage** — le lot 9
couvre l'accessibilité et la stabilisation. Ce constat naît donc sans destination, et rien ne le
réveillera tant qu'aucune ne lui est donnée.

## [MANQUE] Aucun document ne dit si un champ de contenu mono-ligne ressort enveloppé dans un `<p>`
**Lot :** 1 · **Date :** 2026-09-12 · **Statut :** ouvert · **Concerne le lot 6a**

**Constat.** `ARCHITECTURE.md` §5.2 fixe l'ordre des passes du convertisseur et la liste blanche
du HTML produit, mais ne dit rien de l'enveloppe de bloc. Le schéma de `REFERENTIELS.md` §4.3
donne les champs (`intitule`, `enonce`, `conditions[]`, `texte` et `items[]` des blocs de
`casParticuliers` / `notesTechniques`) et les annote « HTML assaini », sans préciser si ce HTML
est un fragment en ligne ou un bloc. Mesure sur `data/source/rgaa/4.1.2/` : sur les 1 222 textes
du corpus Markdown, **seules les 258 méthodologies portent un saut de ligne** — tous les autres
champs sont mono-ligne. Deux sorties étaient donc possibles pour eux, et rien ne les départage
dans les documents : conversion en ligne sans balise, ou enveloppe systématique en `<p>`.

**Document concerné.** `ARCHITECTURE.md` §5.2 ; `REFERENTIELS.md` §4.3 (schéma).
**Ce que j'ai fait.** Appliqué l'arbitrage rendu au ticket 1-3 : `convertir_inline()` rend un
fragment **sans `<p>`**, `convertir_bloc()` — réservé aux méthodologies — rend des `<ol>`,
`<ul>` et `<p>`. Motif retenu : le schéma §4.3 porte déjà le type du bloc (`paragraphe` /
`liste`), qu'un `<p>` dupliquerait, et un `<p>` dans un intitulé rendu en titre serait gênant.
**Ce qu'il faudrait.** Que le schéma de `REFERENTIELS.md` §4.3 dise, champ par champ, si son
contenu est un fragment en ligne ou un bloc. Le lot 6a rend ces champs : c'est lui qui butera
sur l'absence de réponse s'il attend une enveloppe que le corpus ne porte pas.

## [MANQUE] La place d'une liste à puces non indentée entre deux étapes n'est réglée nulle part
**Lot :** 1 · **Date :** 2026-09-12 · **Statut :** ouvert · **Concerne le lot 6a**

**Constat.** La méthodologie du test 10.14.2 intercale une liste à puces **non indentée** entre
ses étapes 2 et 3 — c'est le seul cas du corpus : 21 puces non indentées y figurent, les 18
autres suivent un paragraphe, qui a fermé la liste ordonnée. Deux lectures s'affrontent et
aucun document ne tranche. En lecture littérale de l'indentation, conforme à CommonMark, les
puces forment une liste sœur et l'étape 3 **rouvre** un `<ol>` : elle s'affiche « 1. », soit un
contenu normatif altéré en silence. En imbriquant les puces dans l'étape 2, la numérotation
1-2-3 est préservée. L'attribut `start` aurait offert une troisième voie, mais il n'est pas sur
la liste blanche d'attributs de `ARCHITECTURE.md` §5.2 (`href`, `class`, `lang`, `title`).

**Document concerné.** `ARCHITECTURE.md` §5.2 (convertisseur restreint, liste blanche
d'attributs) ; `REFERENTIELS.md` §4.1.
**Ce que j'ai fait.** Appliqué l'arbitrage rendu au ticket 1-3 : une puce non indentée
rencontrée alors qu'une liste ordonnée est ouverte prolonge l'étape courante ; un paragraphe
ferme la liste et rend les puces suivantes à leur statut de liste sœur. Le choix est verrouillé
par un contrôle opposable au build — **toute liste ordonnée produite suit 1, 2, 3…**, sinon
échec — ce qui rend la lecture littérale immédiatement détectable plutôt qu'arbitrairement
écartée. Vérifié sur le corpus : les 258 méthodologies ont une numérotation séquentielle.
**Ce qu'il faudrait.** Que `ARCHITECTURE.md` §5.2 dise ce que devient une liste à puces non
indentée qui s'intercale dans une liste ordonnée. Le lot 6a affiche la méthodologie sans
navigation (`ROADMAP.md` §2, 6a) : c'est là que la numérotation se lira.

## [PIEGE] L'inversion des passes 2 et 3 n'abîme qu'un seul champ du corpus, pas 586
**Lot :** 1 · **Date :** 2026-09-12 · **Statut :** ouvert

**Constat.** `ARCHITECTURE.md` §5.2 motive l'ordre des passes ainsi : « Échapper avant
d'extraire le code produirait `&lt;script&gt;` affiché en clair à 586 endroits ». Le décompte de
586 chevrons intérieurs à un code en ligne est exact — recompté ici. Mais la conséquence
annoncée ne se produit pas à cette échelle, et c'est une autre règle de §5.2 qui l'empêche : le
HTML brut traverse le convertisseur intact, donc la passe d'échappement laisse passer tout ce
qui a **la forme d'une balise**. Or 585 des 586 chevrons sont dans un code en ligne qui a la
forme d'une balise (`` `<img>` ``, `` `<canvas>` ``, `` `</canvas>` ``…). Mesure : **un seul**
ne l'a pas, `` `<!DOCTYPE html>` `` dans la méthodologie du test 8.1.1. Inverser les passes 2 et
3 et régénérer n'altère donc qu'un champ sur 1 222 — le référentiel est bien abîmé en silence,
comme §5.2 l'annonce, mais un test d'échappement écrit sur `` `<script>` `` reste **vert** et ne
démontre rien.

**Document concerné.** `ARCHITECTURE.md` §5.2 ([Règle] ordre des passes, et [Règle] périmètre de
la liste blanche).
**Ce que j'ai fait.** Écrit le test d'échappement du code en ligne sur `` `<!DOCTYPE html>` ``
plutôt que sur `` `<script>` ``, et consigné le motif dans
`tests/referentiel/conversion.test.js`. La mise en défaut exigée par le ticket 1-3 a été rejouée
sur cette base : passes 2 et 3 inversées puis corpus régénéré, **deux tests tombent et deux
seulement**, tous deux des tests d'échappement du code en ligne.
**Ce qu'il faudrait.** Que §5.2 dise que l'ordre des passes est protégé, sur ce corpus, par un
seul cas de code en ligne, et lequel. Sans cela, la prochaine mise en défaut de cet ordre sera
écrite sur un nom de balise, restera verte, et fera croire que l'ordre est indifférent. **Aucun
lot de `ROADMAP.md` §2 ne porte l'ordre des passes** hors du lot 1, où ce constat est né : il
est donc sans destination, et rien ne le réveillera tant qu'aucune ne lui est donnée.

## [MANQUE] Les « valeurs contrôlées » de l'attribut `class` ne sont définies nulle part
**Lot :** 1 · **Date :** 2026-09-12 · **Statut :** ouvert · **Concerne le lot 1, puis les lots 6a et 6f**

**Constat.** La [Règle] « Liste blanche d'attributs » de `ARCHITECTURE.md` §5.2 retient quatre
attributs — `href` (ancres internes et `https:`), `class` (valeurs contrôlées), `lang`, `title` —
et motive explicitement `lang` et `title`, mais **n'énonce nulle part quelles valeurs de `class`
sont contrôlées**, ni par quoi cet ensemble est défini, ni ce qu'il advient d'une valeur qui n'en
fait pas partie. Les deux issues possibles sont documentées côte à côte dans la même section pour
d'autres cas et divergent : le retrait silencieux consigné au rapport, comme pour `rel` et
`target`, ou l'échec du build, comme pour une balise hors liste et pour un `href` ni ancre ni
`https:`. Rien ne permet de choisir. Mesure sur `data/source/rgaa/4.1.2/` : les trois fichiers
(`criteres.json`, `glossaire.json`, `methodologies.json`) portent **zéro occurrence de `class=`**,
et `data/derived/rgaa/4.1.2/referentiel.json` également — sur ce corpus la mention est sans objet.
Elle ne le reste pas : le ticket 1-4 doit rendre la liste blanche d'attributs opposable au build
(invariant 6 de `REFERENTIELS.md` §4.3), c'est-à-dire écrire l'ensemble des attributs admis et le
traitement de ce qui en sort. Y inscrire `class` sans savoir quelles valeurs sont contrôlées
reviendrait à inventer la règle d'assainissement manquante ; l'en retirer reviendrait à modifier
une liste blanche fixée par un document protégé.

**Document concerné.** `ARCHITECTURE.md` §5.2 ([Règle] « Liste blanche d'attributs ») ;
`REFERENTIELS.md` §4.3 (invariant 6).
**Ce que j'ai fait.** Rien au code. Le ticket 1-4 est marqué `bloqué` dans
`docs/suivi/chantiers/lot-1-donnees-de-referentiel.md`, avec ce motif en `Remarque` :
`scripts/build-referentiel.py` n'est pas touché, aucune liste blanche d'attributs n'est écrite,
aucune valeur de `class` n'est supposée, et le corpus dérivé n'est pas régénéré.
**Ce qu'il faudrait.** Que `ARCHITECTURE.md` §5.2 dise quelles valeurs de `class` sont contrôlées
et par quoi elles le sont, et ce que devient une valeur hors de cet ensemble — retrait consigné ou
échec du build. À défaut, que la section dise que `class` n'est pas admis en 4.1.2, ce que la
mesure autorise. Le document est protégé par le manifeste : l'arbitrage appartient à l'humain. Le
lot 1 ne peut pas reprendre son ticket 1-4 sans cette décision ; les lots 6a et 6f rendent au DOM
le HTML ainsi assaini, ce sont eux qui en liront les classes.
