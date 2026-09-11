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
