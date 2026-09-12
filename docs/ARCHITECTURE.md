# ARCHITECTURE.md — Architecture technique

> **Statut : source de vérité.**
> Ce document fixe les choix techniques et les frontières entre couches. Chaque choix est
> justifié par un besoin du produit, jamais par une préférence ou une popularité.
> Une modification structurelle exige une décision consignée dans `DECISIONS.md`.

Documents liés : `PRODUCT.md`, `DOMAIN.md`, `SCORING.md`, `REFERENTIELS.md`,
`DESIGN_SYSTEM.md`.

---

## 1. Contraintes déterminantes

L'architecture découle de cinq contraintes déjà arbitrées. Elles ne sont pas rediscutées ici.

| Contrainte | Origine | Conséquence technique |
|---|---|---|
| Aucune interaction avec le site audité | ADR-2 | Pas de backend, pas de proxy, pas de CORS |
| Données locales par défaut | ADR-28 | Stockage navigateur, aucun appel réseau applicatif |
| Le calcul est une fonction pure | `SCORING.md` §2 | Moteur isolé, sans dépendance à l'interface |
| Le référentiel est une donnée transformée | ADR-21 | Étape de build, données figées dans le dépôt |
| Exemplarité en accessibilité | `PRODUCT.md` §5 | Maîtrise complète du DOM et des attributs ARIA |

**Conséquence directe : l'application est entièrement statique.** Aucun rendu serveur, aucune
fonction serverless, aucune base distante en V1.

---

## 2. Choix de socle

### 2.1 Décision

| Couche | Choix |
|---|---|
| Langage | JavaScript, modules ES natifs |
| Framework | **Aucun** |
| Dépendances d'exécution | **Aucune** |
| Persistance | IndexedDB (données d'audit), localStorage (préférences d'interface) |
| Build | Script de transformation du référentiel, exécuté hors ligne (**Python 3**, voir §9.1) |
| Déploiement | Netlify, publication statique |
| Tests | Exécuteur de tests natif de Node, sans framework |

### 2.2 Justification

**Aucun framework.** Le produit est une application locale de saisie, sans routage serveur,
sans données distantes, sans temps réel. Un framework apporterait une abstraction du DOM là où
le produit exige au contraire une maîtrise fine des attributs ARIA, de la gestion du focus et
de la sémantique — les points sur lesquels ce produit ne peut pas se permettre d'approximation.
Il ajouterait aussi une dépendance à faire vivre sur un outil dont le corpus, lui, évolue tous
les deux ans.

**Aucune dépendance d'exécution.** Les deux besoins qui en auraient justifié — rendu Markdown
et assainissement HTML — sont déplacés à la transformation (§5.2). Le navigateur ne reçoit que
du HTML déjà converti et déjà assaini. Bénéfices : rien à mettre à jour pour raison de
sécurité, pas de bundler, fonctionnement hors ligne garanti, et un assainissement effectué une
fois sur un corpus fixe plutôt qu'à chaque rendu.

**Aucun bundler.** Sans dépendance, les modules ES natifs suffisent. Le dépôt est servi tel
quel. Moins d'outillage, aucune configuration à maintenir, pas de rupture au prochain
changement d'écosystème.

### 2.3 Risque assumé et sa contrepartie

**Risque.** L'écran d'audit manipule un état non trivial : matrice de statuts (critère × page),
agrégations à trois niveaux, fourchette recalculée en continu, filtres, deux projections. En
JavaScript sans framework, le risque n'est pas l'infaisabilité mais la **divergence entre
l'affichage et le calcul** — une ligne mise à jour sans que le compteur suive.

**Contrepartie obligatoire : flux unidirectionnel strict** (§4). Aucun gestionnaire d'événement
ne touche le DOM. Il modifie l'état ; le rendu en découle. Cette règle rend la divergence
structurellement impossible et remplace ce qu'un framework aurait apporté, pour une centaine
de lignes.

---

## 3. Couches et règle de dépendance

```
┌─────────────────────────────────────────────┐
│  ui/            rendu, événements, ARIA     │
├─────────────────────────────────────────────┤
│  app/           état, actions, rendu        │
├─────────────────────────────────────────────┤
│  storage/       IndexedDB, export, import   │
├─────────────────────────────────────────────┤
│  domain/        moteur pur — AUCUN import   │
└─────────────────────────────────────────────┘
        les dépendances vont vers le bas
```

**[Règle absolue] `domain/` n'importe rien.** Ni DOM, ni stockage, ni état applicatif, ni
module d'une couche supérieure. Il reçoit des données en argument et retourne des données.

**[Règle] `storage/` ne connaît pas l'interface.** Il persiste et restitue des structures, il
ne sait pas qu'elles sont affichées.

**[Règle] `ui/` ne calcule rien.** Aucun taux, aucun statut agrégé, aucun compteur n'est
calculé dans un module de rendu. Ces valeurs viennent de `domain/`.

**Vérification.** Un contrôle automatisé rejette tout import remontant la pile. Il fait partie
de l'intégration continue, au même titre que les tests.

---

## 4. Flux de données

### 4.1 Principe

```
   événement  →  action  →  nouvel état  →  rendu  →  DOM
                                ↑                       │
                                └───────────────────────┘
                                    jamais l'inverse
```

**[Règle] Aucune mutation directe du DOM depuis un gestionnaire d'événement.** Un gestionnaire
appelle une action ; l'action produit un nouvel état ; le rendu s'ensuit. C'est la règle qui
compense l'absence de framework (§2.3).

**[Règle] Le rendu est une fonction de l'état.** Même état, même DOM. Aucun état implicite
stocké dans des attributs ou des classes CSS.

**[Règle] Les valeurs dérivées ne sont jamais stockées dans l'état** : taux, fourchette,
compteurs, statuts agrégés, drapeau de représentativité. Elles sont recalculées par `domain/`
à chaque rendu (`SCORING.md` §2). Une valeur stockée peut diverger ; une valeur calculée ne le
peut pas.

### 4.2 Rendu

Rendu ciblé par zone, pas rendu global. Chaque zone déclare l'état dont elle dépend et n'est
recalculée que si celui-ci a changé.

**[Règle] Le rendu préserve le focus.** Remplacer une zone contenant l'élément focalisé
détruit le focus et perd l'utilisateur au clavier. Chaque zone re-rendue restitue le focus sur
l'élément équivalent. Non négociable (`DESIGN_SYSTEM.md` §6.1).

**[Règle] Les listes longues sont rendues par mise à jour ciblée**, pas par remplacement
complet. La liste des critères et la matrice de statuts sont concernées.

---

## 5. Données de référentiel

### 5.1 Chargement

Les données dérivées sont des fichiers statiques, chargés à la demande selon la version de
l'audit ouvert. Le corpus complet fait environ 577 Ko non compressé.

**[Règle]** Le référentiel est chargé **une fois par session**, mis en cache mémoire, jamais
rechargé à chaque écran.

**[Règle]** Aucun téléchargement depuis une source distante à l'exécution (`REFERENTIELS.md`
§10). Les données sont servies avec l'application.

**[Point ouvert]** Un découpage par thématique permettrait un chargement progressif. À
n'instruire que si le chargement initial se révèle gênant à la mesure — pas par anticipation.

### 5.2 Conversion à la transformation

**Décision structurante :** la conversion Markdown → HTML et l'assainissement ont lieu dans le
script de transformation, pas au runtime.

```
criteres.json (Markdown)
        ↓  script de transformation
referentiel.json (HTML assaini, ancres résolues)
        ↓  chargement direct
        DOM
```

**Motif.** Le corpus est fixe et de confiance. L'assainir une fois vaut mieux qu'à chaque
rendu. Supprime toute dépendance d'exécution. Permet de faire échouer le build sur une syntaxe
inattendue plutôt que de la rendre silencieusement.

**[Règle] La liste blanche porte sur le HTML produit**, jamais sur le texte source. Le corpus
mêle deux formes, mesurées sur `data/source/rgaa/4.1.2/` : `criteres.json` et
`methodologies.json` sont du Markdown, avec quelques îlots de HTML brut (6 `<span lang>`, un
`<a>`) ; `glossaire.json` est **déjà du HTML** (622 `<p>`, 1202 `<code>`, 712 `<li>`, 156
`<ul>`, 130 `<a>`, 44 `<span>`, 8 `<abbr>`), comme l'énonce `REFERENTIELS.md` §4.1. Le
convertisseur ne s'applique donc qu'au texte Markdown ; le HTML déjà présent traverse
l'assainisseur comme le reste. Une seule passe de contrôle, sur ce qui atteindra le DOM.

**[Règle] Le convertisseur Markdown est restreint et strict.** Il ne gère que le sous-ensemble
réellement employé — liens vers le glossaire, code en ligne, gras, listes ordonnées et non
ordonnées — et **échoue sur toute autre syntaxe** plutôt que de l'ignorer. Une bibliothèque
Markdown généraliste accepterait silencieusement des constructions non prévues. Le HTML brut
rencontré dans un champ Markdown n'est pas une syntaxe inattendue : il est remis à
l'assainisseur, qui seul décide de son sort.

**[Règle] L'ordre des passes du convertisseur est impératif.** Sur `data/source/rgaa/4.1.2/`,
`criteres.json` et `methodologies.json` comptent 594 occurrences de `<`, dont **586 à
l'intérieur de code en ligne** : `` `<script>` ``, `` `<canvas>` `` sont des noms de balises
cités, pas du balisage. Hors code en ligne il n'en reste que 8, toutes sur la liste blanche.
Échapper avant d'extraire le code produirait `&lt;script&gt;` affiché en clair à 586 endroits :
le build ne tombe pas, le référentiel est abîmé silencieusement. L'ordre est donc :

1. extraction des liens Markdown `[texte](cible)` ;
2. code en ligne, **y compris dans un libellé de lien** — le corpus en compte 2 cas, tous deux
   `` [… l'attribut `autocomplete`](#ancre) ``, qui produisent
   `<a href="#ancre">… l'attribut <code>autocomplete</code></a>` ;
3. échappement de `<`, `>` et `&` dans le texte restant ;
4. **aucun lien n'est créé à l'intérieur d'un `<code>`** ;
5. liste blanche appliquée au HTML produit.

Cet ordre ne concerne que le Markdown. `glossaire.json`, déjà en HTML, ne passe pas par le
convertisseur : il va directement à l'assainissement.

**[Règle] Liste blanche de balises** : `p`, `ul`, `ol`, `li`, `strong`, `em`, `code`, `br`,
`a`, `span`, `abbr`. **Toute balise hors liste fait échouer le build** — le corpus officiel
n'en contient aucune, et une balise nouvelle signale un changement de corpus à examiner.

**[Règle] Liste blanche d'attributs** : `href` (ancres internes et `https:`), `class` (valeurs
contrôlées), `lang`, `title`. `lang` et `title` sont conservés parce qu'ils **portent
l'accessibilité du contenu servi** : `lang` sur un terme étranger est ce qu'exigent les
critères RGAA 8.7 et 8.8, `title` porte l'expansion des abréviations. Tout autre attribut est
**retiré à l'assainissement**, sans faire échouer le build, et le retrait est consigné dans le
rapport du script. C'est le cas de `rel` et `target` sur l'unique lien de la méthodologie
11.13.1 : les retirer ne perd rien du corpus, et `target="_blank"` ouvrirait un onglet sans
prévenir.

**[Règle] Les « valeurs contrôlées » de `class` sont énumérées, et l'ensemble est vide pour
4.1.2.** Mesure sur `data/source/rgaa/4.1.2/` : `criteres.json`, `glossaire.json` et
`methodologies.json` ne portent **aucune occurrence de `class=`**. L'ensemble des valeurs admises
est donc **déclaré vide** dans le script de transformation — même mécanique que la liste d'ancres
externes de l'invariant 7 — et **toute valeur de `class` rencontrée fait échouer le build**, au
même titre qu'une balise hors liste. Rien n'est retiré en silence : une classe nouvelle signale un
changement de corpus à examiner, et la présente règle à compléter.

**[Règle] Les `href` en `http:` sont élevés en `https:` à la transformation**, et l'élévation
est consignée. Le glossaire en compte 4, toutes vers `www.w3.org`, qui sert en `https`. La
source reste verbatim — seul `derived/` change. Un `href` qui, après élévation, n'est ni une
ancre interne ni `https:` fait échouer le build : la politique de sécurité de §9 ne tolère
aucune source distante en clair.

**[Règle] Ces règles sont opposables au build.** `REFERENTIELS.md` §4.3 en fait l'invariant 6
du corpus produit ; elles ne figurent donc plus parmi les points ouverts de `REFERENTIELS.md`
§11. Une liste blanche ne peut pas être à la fois opposable et déclarée ouverte.

**[Conséquence sur `REFERENTIELS.md`]** Le format de sortie de `derived/` est du HTML assaini,
non du Markdown. Le champ `formatContenu` est mis à jour en conséquence.

---

## 6. Persistance

### 6.1 Répartition

| Support | Contenu | Motif |
|---|---|---|
| **IndexedDB** | Audits, pages, résultats, constats, preuves | Volume, données binaires, transactions |
| **localStorage** | Préférences d'interface (axe de parcours, filtres, panneaux repliés) | Petites valeurs, accès synchrone |

**[Règle] Aucune donnée d'audit dans localStorage.** Quota d'environ 5 Mo, API synchrone,
aucune transaction. Une capture d'écran suffit à le saturer.

**[Règle] La perte de localStorage n'est jamais grave.** Il ne contient que des préférences
reconstructibles.

### 6.2 Magasins IndexedDB

```
audits          clé = id                              index : modifieLe
pages           clé = id                              index : auditId, [auditId, ordre]
processus       clé = id                              index : auditId
resultats       clé = [auditId, critereId, pageId]    index : auditId,
                                                              [auditId, critereId],
                                                              [auditId, pageId]
preuves         clé = id                              index : auditId, resultatCle
meta            clé = cle                             version de schéma
```

**[Règle] `DATA_MODEL.md` §3 fait foi sur ce schéma.** Le bloc ci-dessus le reproduit pour la
lisibilité ; en cas d'écart, c'est `DATA_MODEL.md` qui prime.

**[Règle] Un `Resultat` n'a pas d'identifiant propre.** Les preuves le référencent par le
triplet `resultatCle`, jamais par un `resultatId`.

**[Règle] Les résultats sont indexés par le triplet (audit, critère, page).** C'est l'unité de
saisie (`DOMAIN.md` §4) et l'unité d'accès des deux projections (ADR-23). Le même index sert
les deux axes : c'est ce qui rend la bascule gratuite.

**[Règle] Les preuves sont des blobs**, jamais du base64 en champ texte. Le base64 gonfle le
volume d'un tiers et bloque le fil d'exécution à la sérialisation.

### 6.3 Durabilité

**[Règle]** `navigator.storage.persist()` est demandé à la création du premier audit,
accompagné d'une explication (`DESIGN_SYSTEM.md` §6.3).

**[Règle]** Le quota disponible est surveillé via `navigator.storage.estimate()`. Une alerte
est émise **avant** saturation, avec proposition d'export immédiat (`AUDIT_FLOW.md` §12).

**[Règle]** Écriture immédiate à chaque changement d'état persistant. Aucun tampon différé, ni
bouton « enregistrer ».

### 6.4 Versionnement du schéma

**[Règle]** Le schéma IndexedDB porte un numéro de version. Toute évolution fournit une
migration, testée dans les deux sens quand c'est possible.

**[Règle]** Les fichiers d'export portent la version du schéma **et** la version du référentiel.
Un import refuse un fichier de version inconnue avec un message explicite, sans jamais importer
partiellement (`AUDIT_FLOW.md` §12).

---

## 7. Structure du dépôt

```
/
├── CLAUDE.md
├── README.md
├── package.json
├── netlify.toml
├── index.html
├── design/                       maquette de référence — ILLUSTRATION, pas source de vérité
├── docs/
│   ├── PRODUCT.md  DOMAIN.md  SCORING.md  AUDIT_FLOW.md
│   ├── REFERENTIELS.md  DESIGN_SYSTEM.md  ARCHITECTURE.md
│   ├── DATA_MODEL.md  ROADMAP.md  DECISIONS.md
│   └── JOURNAL.md               écrit par Claude Code, en ajout
├── src/
│   ├── domain/          moteur pur — aucun import externe
│   │   ├── statuts.js
│   │   ├── agregation.js       processus → échantillon
│   │   ├── conformite.js       les deux taux, fourchette
│   │   ├── representativite.js
│   │   └── applicabilite.js
│   ├── storage/
│   │   ├── db.js               ouverture, migrations
│   │   ├── audits.js
│   │   ├── export.js  import.js
│   │   └── preferences.js
│   ├── app/
│   │   ├── etat.js             état applicatif
│   │   ├── actions.js
│   │   └── rendu.js            orchestration des zones
│   ├── ui/
│   │   ├── composants/         selecteur-statut, carte-critere, glossaire…
│   │   ├── ecrans/             accueil, echantillon, audit, rapport, exports
│   │   └── styles/             jetons + feuilles
│   └── main.js
├── data/
│   ├── source/rgaa/4.1.2/      fichiers officiels, verbatim
│   ├── derived/rgaa/4.1.2/     généré par le script, jamais édité, COMMITÉ
│   └── editorial/rgaa/4.1.2/   contenu éditorial — suggestions d'applicabilité
├── scripts/
│   └── build-referentiel.py
└── tests/
    ├── domain/                 dont les 11 jeux de SCORING.md §9
    ├── storage/
    └── architecture/
        ├── dependances.test.js
        ├── vocabulaire.test.js
        ├── contrastes.test.js
        ├── fichiers-proteges.test.js
        └── manifeste.json      sommes de contrôle des fichiers protégés
```

---

## 8. Tests

**[Règle] Le moteur est testé avant d'exister.** Les jeux de `SCORING.md` §9 sont écrits en
premier, avant toute ligne de calcul. Ils sont normatifs : une modification qui les fait
échouer est rejetée, jamais adaptée.

| Portée | Ce qui est vérifié |
|---|---|
| `domain/` | **Tous** les jeux de `SCORING.md` §9, plus les cas limites de §8 |
| `storage/` | Aller-retour export → import sans perte, migrations |
| `architecture/` | Aucun import remontant la pile (§3) |
| Vocabulaire | Absence des termes proscrits dans le code (ADR-7) |
| Référentiel | Contrôles d'intégrité du script : 13 / 106 / 258 |
| Accessibilité | Contrastes calculés depuis les jetons, comparés aux seuils |

**[Règle]** Exécuteur de tests natif de Node. Aucun framework de test.

**[Règle] Le contrôle des contrastes est automatisé.** **Toutes** les lignes du tableau de
`DESIGN_SYSTEM.md` §2.2 sont recalculées depuis les jetons et comparées à leurs seuils — le
test itère sur le tableau, il ne vérifie jamais un effectif figé. Une couleur modifiée sans
vérification fait échouer la CI. C'est le seul moyen de garantir dans la durée l'exemplarité
que le produit revendique.

---

## 9. Déploiement

Netlify, publication d'un répertoire statique. Aucune fonction, aucune variable
d'environnement, aucun secret.

### 9.1 Chaîne d'outillage

**Deux outillages distincts, à ne pas confondre :**

| Moment | Outil | Nécessaire à |
|---|---|---|
| Exécution (navigateur) | Aucun | — |
| Build du référentiel | **Python 3.10+** | Développeur régénérant `data/derived/` |
| Tests | Node 20+, exécuteur natif | Développeur, intégration continue |
| Déploiement Netlify | **Aucun** | — |

**[Règle] `data/derived/**` est commité.** Netlify ne construit rien : il publie des fichiers.
Python n'est donc **jamais** requis en déploiement, uniquement par le développeur qui régénère
le corpus après une mise à jour du RGAA.

**[Règle] `npm run build:referentiel` délègue à `python3 scripts/build-referentiel.py`.** Le
script échoue avec un message explicite si Python est absent. Ce n'est pas une dépendance de
l'application (`ARCHITECTURE.md` §2.2), mais un outil de développement.

**[Décision.]** Le script n'est pas porté en Node. Il est écrit, éprouvé sur le corpus réel, et
son coût de réécriture n'apporterait qu'une homogénéité d'outillage sans bénéfice fonctionnel.
Le point est consigné : si la mixité devient gênante, le porter sera une tâche isolée.

**[Règle] En-têtes de sécurité** dans `netlify.toml`, dont une politique de sécurité de
contenu stricte : `default-src 'self'`, aucun `unsafe-inline`, aucune source distante. Sans
dépendance ni CDN, cette politique est tenable sans exception.

**[Règle] Routage par fragment d'URL** (`#/audit/:id/critere/:num`). Aucune règle de
réécriture serveur, application servable depuis n'importe où, y compris un fichier local.

**[Règle] Aucune télémétrie, aucun script tiers, aucune police distante.** Les polices sont
servies avec l'application. Cohérent avec le local-first et avec la politique de sécurité.

---

## 10. Interdictions

| Interdit | Raison |
|---|---|
| Un import de `domain/` vers une couche supérieure | Casse la pureté du moteur (§3) |
| Une mutation du DOM depuis un gestionnaire d'événement | Divergence affichage / calcul (§4.1) |
| Un calcul de taux ou de statut agrégé dans `ui/` | Duplication de la logique métier |
| Stocker un taux, une fourchette ou un compteur dans l'état | Peut diverger des résultats |
| Une donnée d'audit dans localStorage | Quota, absence de transaction (§6.1) |
| Une preuve en base64 | Volume, blocage du fil d'exécution |
| Une dépendance d'exécution | Contraire à §2.2, casse la politique de sécurité |
| Une bibliothèque Markdown généraliste | Accepterait silencieusement l'inattendu (§5.2) |
| Un rendu qui détruit le focus | Perte de l'utilisateur au clavier (§4.2) |
| Une police ou un script depuis un CDN | Contraire au local-first et à la CSP |
| Un backend, une base distante, une synchronisation | ADR-28 |

---

## 11. Points ouverts

| Point | Impact | Quand trancher |
|---|---|---|
| Portage du script de transformation en Node | Homogénéité d'outillage | Si la mixité gêne |
| Découpage du référentiel par thématique | Temps de chargement initial | À la mesure, pas par anticipation |
| Virtualisation de la matrice de statuts | Fluidité sur échantillon large | Si la gêne est constatée |
| Stratégie hors ligne (service worker) | Usage sans réseau | Après le socle |
| Format d'export du rapport | Livrable utilisateur | Avec `DATA_MODEL.md` |

---

## 12. Journal

| Date | Modification |
|---|---|
| — | Création. Socle aligné sur le projet Ergonome : JavaScript vanilla, IndexedDB, sans backend, Netlify. Conversion et assainissement déplacés à la transformation, supprimant toute dépendance d'exécution. |
| — | Revue préalable : chaîne d'outillage documentée (§9.1, ADR-34), arborescence complétée (`package.json`, `JOURNAL.md`, `design/`, `data/editorial/`, manifeste). |
| — | Deuxième revue : §6.2 aligné sur `DATA_MODEL.md` §3 (pas de `resultatId`, magasin `meta` ajouté) ; compteurs de tests et de paires remplacés par « toutes les lignes ». |
| — | Assainissement HTML tranché (§5.2) : liste blanche portant sur le HTML produit, `abbr`/`lang`/`title` admis, attributs hors liste retirés, `http:` élevé en `https:`. Retiré des points ouverts de `REFERENTIELS.md` §11. |
| — | Ordre des passes du convertisseur fixé (§5.2) : liens, code en ligne, échappement, aucun lien dans un `<code>`, puis liste blanche. Sans lui, 586 occurrences de code en ligne seraient échappées en clair. |
