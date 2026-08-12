# DESIGN_SYSTEM.md — Système de conception

> **Statut : source de vérité pour l'interface.**
> Ce document est la spécification textuelle de la conception. Il prime sur toute maquette :
> les maquettes sont des illustrations, ce document est la référence.
> Les valeurs de contraste indiquées sont **mesurées**, pas estimées. Toute modification d'une
> couleur impose de recalculer les ratios concernés et de mettre à jour ce document.

Documents liés : `AUDIT_FLOW.md` (parcours et règles d'affichage), `DOMAIN.md` (vocabulaire),
`DECISIONS.md`.

---

## 1. Principes

**1. L'outil audite l'accessibilité : il doit être exemplaire sur la sienne.** Un manquement
ici n'est pas un défaut de finition, c'est une contradiction avec la raison d'être du produit.
Cible : **WCAG 2.1 niveau AA**, sans exception tolérée.

**2. La densité est assumée, la hiérarchie la rend tenable.** L'écran d'audit affiche
beaucoup. On ne réduit pas la quantité d'information : on la hiérarchise.

**3. Deux registres visuels séparés.** Ce qui relève de la **conformité** (mesure, jugement,
statut) est distinct de ce qui relève de la **progression** (avancement, navigation). Ils ne
partagent ni couleur, ni forme, ni emplacement.

**4. Le normatif se distingue de l'éditorial.** Ce que dit le référentiel et ce que dit l'outil
n'ont pas le même traitement visuel (§6.3).

**5. Jamais la couleur seule.** Toute information portée par une couleur est doublée d'un
libellé, d'une icône ou d'une forme.

---

## 2. Couleurs

### 2.1 Jetons

```css
/* Encre */
--ink-900: #15151b;   /* texte principal */
--ink-700: #4e4e54;   /* texte secondaire */
--ink-500: #6e6e74;   /* texte tertiaire, labels */
--ink-400: #71717b;   /* texte atténué — plancher, ne pas éclaircir */

/* Surfaces */
--surface:      #ffffff;
--surface-alt:  #fbfbfc;   /* colonnes latérales */
--surface-sunk: #f7f7f8;   /* encarts, badges */
--canvas:       #ececef;   /* fond d'application */

/* Traits */
--line-soft:   #e4e4ea;   /* séparateurs décoratifs UNIQUEMENT */
--line-strong: #84848d;   /* bordures de composants interactifs */
--line-accent: #6f7fbb;   /* bordures de composants accentués */

/* Marque */
--brand:       #24226a;   /* midnight — conformité, actions primaires */
--brand-tint:  #f5f9ff;
--accent:      #f55b41;   /* usage ponctuel, jamais porteur d'information seule */

/* Statuts */
--ok:        #0f7c34;   --ok-text:   #036524;   --ok-tint:   #e5ffed;
--ko:        #cc2d2d;   --ko-text:   #ae1d1d;   --ko-tint:   #ffebeb;
--warn:      #b64000;   --warn-tint: #fdf4e5;
--info-text: #033b88;   --info-tint: #f9fcff;   --info-line: #ddf2fe;

/* Progression — registre neutre, jamais les couleurs de statut */
--track: #ebebf0;
--fill:  #767680;
```

### 2.2 Contrastes mesurés

Toutes les paires ci-dessous sont **mesurées**. Aucune n'est en dessous de son seuil.

**[Règle] Ce tableau est exhaustif et opposable.** Une combinaison couleur/fond qui n'y figure
pas n'est pas autorisée. Introduire une nouvelle combinaison impose de la mesurer et de
l'ajouter ici.

**[Règle] Le contrôle automatisé du lot 4 itère sur toutes les lignes de ce tableau**, jamais
sur un effectif figé. Un compteur en dur redeviendrait faux à la première paire ajoutée.

**[Règle] Toute couleur de texte doit figurer avec chacun des fonds sur lesquels un autre
paragraphe du document l'autorise.** L'omission la plus facile est le **corps de texte** d'un
bloc coloré : l'encadré des cas particuliers a un titre `ko-text` mais un corps `ink-900`, et
c'est cette seconde paire qu'on oublie de mesurer.

| Paire | Ratio | Seuil | Usage |
|---|---|---|---|
| `ink-900` / blanc | 18,18 | 4,5 | Texte principal |
| `ink-700` / blanc | 8,26 | 4,5 | Texte secondaire |
| `ink-500` / `surface-alt` | 4,90 | 4,5 | Labels en colonne latérale |
| `ink-400` / blanc | 4,83 | 4,5 | Texte atténué |
| `ink-400` / `surface-sunk` | 4,51 | 4,5 | Badges |
| `line-strong` / blanc | 3,71 | 3,0 | Bordures de composants |
| `line-strong` / `canvas` | 3,14 | 3,0 | Bordures sur fond d'application |
| `line-strong` / `surface-sunk` | 3,46 | 3,0 | Bordures dans un encart |
| `line-strong` / `surface-alt` | 3,58 | 3,0 | Bordures sur fond teinté |
| `ink-500` / blanc | 5,07 | 4,5 | Texte tertiaire |
| `ink-900` / `surface-alt` | 17,58 | 4,5 | Texte en colonne latérale |
| `ink-700` / `surface-sunk` | 7,72 | 4,5 | Texte en encart |
| `ok-text` / `ok-tint` | 6,87 | 4,5 | Libellé sur fond de statut |
| `ko-text` / `ko-tint` | 6,13 | 4,5 | **Encadré des cas particuliers** |
| `warn` / `warn-tint` | 5,17 | 4,5 | Motifs engageants |
| `brand` / `surface-alt` | 13,43 | 4,5 | Texte de marque en colonne |
| `brand` / `canvas` | 11,78 | 3,0 | Anneau de focus |
| `ink-900` / `ok-tint` | 17,19 | 4,5 | Corps de texte sur fond de statut |
| `ink-900` / `ko-tint` | 15,87 | 4,5 | **Corps des cas particuliers** |
| `ink-900` / `warn-tint` | 16,67 | 4,5 | Corps sur fond d'alerte |
| `ink-900` / `info-tint` | 17,66 | 4,5 | **Corps des blocs éditoriaux** |
| `ink-900` / `brand-tint` | 17,21 | 4,5 | Corps sur fond de marque |
| `ink-700` / `ko-tint` | 7,21 | 4,5 | Texte secondaire sur fond teinté |
| `ink-700` / `info-tint` | 8,02 | 4,5 | Texte secondaire sur fond teinté |
| `line-strong` / `ko-tint` | 3,24 | 3,0 | Bordure de l'encadré des cas particuliers |
| `line-strong` / `info-tint` | 3,60 | 3,0 | Bordure des blocs éditoriaux |
| `line-strong` / `warn-tint` | 3,40 | 3,0 | Bordure des blocs d'alerte |
| `brand` / `ko-tint` | 12,13 | 3,0 | Focus dans un encadré |
| `brand` / `info-tint` | 13,49 | 3,0 | Focus dans un bloc éditorial |
| `brand` / `surface-sunk` | 12,97 | 3,0 | Focus dans un encart |
| `line-accent` / blanc | 3,87 | 3,0 | Bordures accentuées |
| `line-accent` / `brand-tint` | 3,66 | 3,0 | Bordures sur fond teinté |
| `fill` / `track` | 3,78 | 3,0 | Barre de progression |
| blanc / `ok` | 5,31 | 4,5 | Bouton Conforme |
| blanc / `ko` | 5,28 | 4,5 | Bouton Non conforme |
| blanc / `brand` | 13,89 | 4,5 | Actions primaires |
| `brand` / `brand-tint` | 13,15 | 4,5 | Texte sur fond de marque |
| `ok-text` / blanc | 7,26 | 4,5 | Libellé de statut |
| `ko-text` / blanc | 7,02 | 4,5 | Libellé de statut |
| `warn` / blanc | 5,64 | 4,5 | Motifs engageants |
| `info-text` / `info-tint` | 10,28 | 4,5 | Explication éditoriale |

### 2.3 Interdictions de couleur

| Interdit | Motif |
|---|---|
| Un gris plus clair que `ink-400` pour du texte | Sous 4,5:1 sur blanc |
| `line-soft` comme bordure d'un composant interactif | 1,27:1 — invisible en vision faible (WCAG 1.4.11) |
| Les couleurs de statut pour la progression | Confusion des deux registres (`AUDIT_FLOW.md` §3) |
| Le vert et le rouge comme seuls porteurs du statut | WCAG 1.4.1 (§4.2) |
| `accent` pour porter une information | Décoratif uniquement |

> `line-soft` reste autorisé pour les **séparateurs décoratifs** entre lignes d'un tableau ou
> blocs de contenu — jamais pour délimiter une zone cliquable ou saisissable.

---

## 3. Typographie

Famille : **Poppins** (400, 500, 600, 700), repli `system-ui, sans-serif`.

| Rôle | Taille | Interligne | Graisse |
|---|---|---|---|
| Titre d'écran | 22 px | 28 px | 700 |
| Numéro de critère | 30 px | 30 px | 700 |
| Intitulé de critère | 19 px | 26 px | 600 |
| Sous-titre de bloc | 15 px | 20 px | 700 |
| Corps | 14 px | 21 px | 400 |
| Corps dense (tests, méthodologie) | 13 px | 20 px | 400 |
| Annotation | 12 px | 17 px | 400 |
| Micro-label (majuscules, `0.07em`) | 11 px | 14 px | 600 |

**[Règle] Plancher de 11 px.** Aucun texte en dessous, y compris dans les badges. La maquette
descendait à 10 px sur les micro-labels : relevé à 11 px.

**[Règle] Le corps ne descend jamais sous 13 px**, y compris dans les zones denses.

**[Règle] Aucune information portée par la seule graisse ou la seule casse.**

---

## 4. Composants

### 4.1 Sélecteur de statut

Le composant central du produit. Trois options visibles : Conforme, Non conforme, Non
applicable. Le quatrième statut, Non testé, est l'**absence de sélection**.

| Aspect | Spécification |
|---|---|
| Sémantique | `role="radiogroup"` + enfants `role="radio"` / `aria-checked`, **ou** `<input type="radio">` stylés. **Jamais `aria-pressed` dans un `radiogroup`** |
| Nom accessible | `aria-label` explicite : « Statut du critère 1.3 sur la page Contact » |
| Cible | 44 × 44 px minimum |
| Clavier | Flèches pour circuler dans le groupe, Tab pour en sortir (motif radiogroup natif) |
| État non testé | Bordure `line-strong` en pointillé **+ libellé « Non testé »** à côté du groupe |
| État sélectionné | Fond plein (`ok`, `ko`, `ink-700`) **+ icône distinctive** (✓ / ✕ / —) |
| Bordure au repos | `line-strong`, jamais `line-soft` |

**[Règle critique — WCAG 1.4.1]** Le statut sélectionné n'est jamais signalé par la seule
couleur de fond. Chaque état porte une **icône propre** : `✓` conforme, `✕` non conforme,
`—` non applicable. Ces icônes sont décoratives pour les technologies d'assistance
(`aria-hidden`), l'information passant par `aria-checked` et le libellé.

**[Règle]** Sélectionner « Non applicable » ouvre systématiquement le formulaire de motif
(§4.4). Aucun `NA` n'est enregistrable sans motif.

#### Retour à « non testé »

**[Règle]** Un groupe de boutons radio **ne se désélectionne pas** — ni au clavier, ni au
pointeur. Le retour à « non testé » exige donc un contrôle distinct, **hors du groupe**.

| Aspect | Spécification |
|---|---|
| Nature | `<button>` autonome, jamais un quatrième radio |
| Libellé | « Effacer la décision » |
| Nom accessible | « Effacer la décision pour le critère 1.3 sur la page Contact » |
| Emplacement | Après le groupe, en retrait visuel — action secondaire |
| Visibilité | Masqué lorsque le statut est déjà « non testé » |
| Confirmation | **Obligatoire si un constat ou une preuve existe**, avec le décompte |
| Annonce | Région `aria-live="polite"` : « Décision effacée. Critère non testé. » |
| Focus | Restitué sur le groupe de statuts après effacement |

**[Règle] La confirmation mentionne ce qui sera perdu.** Effacer supprime l'enregistrement,
donc le constat et les preuves (`DATA_MODEL.md` §2.4). Sans constat ni preuve, aucune
confirmation n'est demandée — l'action est alors sans perte.

### 4.2 Carte de critère

Ordre vertical impératif, du plus normatif au plus documentaire :

```
1. Fil (thématique › position)      annotation
2. Numéro + intitulé                normatif, glossaire lié
3. Correspondances WCAG             annotation
4. Explication accessible           ÉDITORIAL — fond info-tint
5. Cas particuliers                 NORMATIF — VISIBLE, jamais replié
6. Méthodologie de test             NORMATIF — accessible sans navigation (ADR-27)
7. Tests                            informatif, EN RETRAIT, replié
8. Notes techniques & références    informatif, replié
9. Statuer par page                 LA SAISIE
```

**[Règle] Les cas particuliers ne sont jamais repliés.** Ils sont une source normative de
non-applicabilité : les masquer produit des `NC` qui auraient dû être des `NA`. Traitement
visuel : encadré `ko-tint`, titre `ko-text`, mention explicite « peuvent rendre ce critère non
applicable ».

**[Règle] Un critère sans cas particulier affiche un bloc explicite** « Aucun cas particulier
pour ce critère », en creux. L'absence doit être visible comme une information, pas comme un
oubli de rendu.

**[Règle] Les tests sont en retrait** — filet vertical `line-soft` à gauche, repliés par
défaut, badge « *n* tests · informatif ». Ils ne doivent jamais ressembler à une saisie
attendue (ADR-9). Aucune case à cocher visible tant que le statut n'est pas `NC`.

**[Manque à combler]** La méthodologie de test (rang 6) était absente de la première maquette.
Elle est obligatoire : elle contient des conditions de non-applicabilité non extractibles
autrement (ADR-27, `REFERENTIELS.md` §7.2). Traitement suggéré : accessible depuis chaque test
et depuis le bloc de saisie, sans changement d'écran — panneau latéral ou dépliant sur place,
jamais une navigation.

### 4.3 Terme de glossaire

**[Règle] Jamais l'attribut `title` seul.** Les infobulles natives sont inaccessibles au
clavier et au tactile, et disparaissent trop vite.

| Aspect | Spécification |
|---|---|
| Rendu | `<button>` en ligne, souligné pointillé `line-accent`, couleur `brand` |
| Activation | Clic, Entrée, Espace |
| Contenu | Popover positionné, ou panneau latéral persistant |
| Sémantique | `aria-expanded` + `aria-controls`, ou `role="dialog"` avec piège de focus |
| Fermeture | Échap, clic extérieur, bouton de fermeture |
| Contenu HTML | Assaini à la transformation (`REFERENTIELS.md` §4.1) |

Le panneau latéral « Termes de ce critère » de la maquette est conservé : il offre un accès
alternatif, indépendant du survol.

### 4.4 Formulaire de motif de non-applicabilité

Quatre options, hiérarchisées par leur portée :

| Motif | Traitement | Exigence |
|---|---|---|
| `INEXISTANT` | Neutre | Aucune |
| `CAS_PARTICULIER` | `brand` | **Sélection du cas invoqué** dans la liste du référentiel |
| `EXEMPTE` | `warn` + badge « justification exigée » | Texte libre obligatoire |
| `DEROGE` | `warn` + badge « justification exigée » | Texte libre obligatoire |

**[Règle]** Chaque option porte une explication d'une phrase. La distinction entre exemption et
dérogation est juridique et mal connue.

**[Règle]** `DEROGE` rappelle explicitement la condition normative : sans alternative numérique
accessible, le critère reste applicable.

**[Règle]** Le bouton de validation reste inactif tant que le motif — et sa justification ou
son cas invoqué — n'est pas renseigné, **avec l'explication de ce qui manque**. Jamais un
bouton désactivé muet.

### 4.5 Formulaire de constat

**[Règle] Deux champs distincts** (ADR-18) : « Description de l'anomalie » (factuel) et
« Recommandation » (préconisation). Jamais fusionnés.

Les tests en échec pointés sont facultatifs et peuvent pré-remplir la description via une
action explicite.

Preuves : extrait de code, emplacement en texte libre, capture fournie par l'auditeur. Champs
conçus comme de la saisie manuelle assumée (ADR-2).

**[Correction à apporter]** La maquette propose « reporter ce constat sur d'autres pages ».
`AUDIT_FLOW.md` §9.3 prévoit de reporter **la décision**. Reporter un constat rédigé pour une
page sur une autre, c'est affirmer une observation qui n'y a pas été faite. Comportement
attendu :

1. le report applique le **statut** aux pages cochées ;
2. le constat est **copié en brouillon**, signalé comme « à relire », et la page reste marquée
   comme nécessitant une vérification ;
3. le libellé dit « Reporter la décision », pas « Reporter ce constat ».

### 4.6 Bandeau permanent

Trois zones séparées par des filets verticaux : identité · **progression** · **conformité**.

| Zone | Registre | Traitement |
|---|---|---|
| Progression | Neutre | `fill` sur `track`, texte `ink-700`. Jamais de couleur de statut, jamais de pourcentage isolé |
| Conformité | `brand` | Libellé en majuscules `brand`, valeur 18 px / 700 |

**[Règle]** Libellé de progression avec la multiplication explicite (ADR-24) :
« 142 / 318 évaluations (106 critères × 3 pages) ».

**[Règle]** Conformité en fourchette tant que l'audit est incomplet, jamais un taux.

**[Règle]** Indicateur d'enregistrement local, avec une région `aria-live="polite"` discrète
pour annoncer la sauvegarde sans interrompre.

### 4.7 Navigation par thématique

**[Règle — arbitré]** Les compteurs par thématique sont en **critères entièrement traités**,
avec l'unité nommée : « Images · 5/9 critères ». Un critère est entièrement traité lorsqu'il est
statué sur toutes les pages de l'échantillon.

Motif : ce compteur se rapporte au nombre de critères du référentiel, ce qui exclut toute
confusion avec la progression globale, elle-même en évaluations (§4.6). Les valeurs de la
maquette (14/27, 3/6, 0/39) étaient en évaluations sans que l'unité soit nommée.

---

## 5. Espacement, formes, élévation

| Jeton | Valeur |
|---|---|
| Échelle | 2 · 4 · 6 · 8 · 10 · 14 · 16 · 20 · 24 · 26 · 30 · 48 px |
| Rayon — petit (badges, puces) | 5–7 px |
| Rayon — moyen (champs, boutons) | 8–9 px |
| Rayon — grand (cartes, blocs) | 10–14 px |
| Rayon — plein (pastilles) | 999 px |
| Élévation — carte | `0 12px 30px rgba(20,19,59,0.07)` |
| Élévation — fenêtre | `0 20px 50px rgba(20,19,59,0.10)` |

**[Règle]** L'élévation est décorative. Aucune information ne repose sur une ombre.

---

## 6. Accessibilité — règles opposables

### 6.1 Focus

**[Règle]** Tout élément focalisable porte un indicateur visible. Les boutons de la maquette
suppriment les bordures natives sans définir de focus : à corriger sans exception.

```css
:focus-visible {
  outline: 3px solid var(--brand);
  outline-offset: 2px;
  border-radius: inherit;
}
```

Sur fond `brand`, l'anneau passe en blanc. Ratio anneau / fond adjacent : **3:1 minimum**
(WCAG 2.4.11).

**[Règle] Gestion du focus à la bascule d'axe** (ADR-23) : passer de la vue critère à la vue
page conserve la position et **place le focus sur l'élément équivalent**, jamais en tête de
document.

### 6.2 Clavier

| Élément | Comportement |
|---|---|
| Sélecteur de statut | Flèches dans le groupe, Tab pour sortir |
| Dépliants (tests, notes) | Entrée / Espace, `aria-expanded` à jour |
| Terme de glossaire | Entrée / Espace ouvre, Échap ferme, focus restitué |
| Formulaires modaux | Focus piégé, Échap ferme, focus restitué à l'ouvrant |
| Navigation de critères | Raccourcis souhaitables (critère suivant / précédent), documentés et désactivables |

**[Règle]** Aucune fonctionnalité accessible uniquement au survol ou au pointeur
(WCAG 2.1.1).

### 6.3 Distinction normatif / éditorial

| Nature | Traitement |
|---|---|
| Normatif (intitulé, tests, cas particuliers, méthodologie, glossaire) | Fond neutre, pas d'icône éditoriale, formulation du référentiel intacte |
| Éditorial (explications, aides, avertissements) | Fond `info-tint`, filet `info-line`, icône ⓘ |

**[Règle]** Un utilisateur doit toujours pouvoir distinguer ce que dit le référentiel de ce que
dit l'outil (`REFERENTIELS.md` §5). C'est aussi une exigence de la Licence Ouverte.

### 6.4 Contenu injecté

Le glossaire contient du HTML issu de la source officielle. Il est assaini à la
transformation, avec liste blanche de balises. Aucun assainissement au rendu.

---

## 7. Responsive

Le responsive n'est pas optionnel : rien ne réserve l'outil au poste fixe.

### 7.1 Points de rupture — arbitrés

| Largeur | Grille | Matrice de statuts | Bandeau |
|---|---|---|---|
| ≥ 1280 px | 3 colonnes (268 / 1fr / 300) | Tableau critère × pages | 3 zones sur une ligne |
| 1024–1279 px | 2 colonnes, panneau droit escamotable | Tableau, défilement horizontal si besoin | 3 zones sur une ligne |
| 768–1023 px | 1 colonne, panneaux latéraux en tiroirs | **Cartes empilées, une par page** | 2 lignes |
| < 768 px | 1 colonne, tiroirs plein écran | Cartes empilées, une par page | 2 lignes, valeurs abrégées |

**[Règle] Sous 1024 px, la matrice devient une liste de cartes**, une par page, chacune portant
le nom de la page et son sélecteur de statut. Le critère reste affiché une seule fois, au-dessus.
Le tableau n'est jamais réduit par diminution de la taille du texte.

**[Règle] Le défilement horizontal est autorisé pour le tableau** entre 1024 et 1279 px. C'est
une exception explicitement prévue par WCAG 1.4.10 pour les données tabulaires.

**[Règle] Les tiroirs latéraux piègent le focus, se ferment par Échap, et restituent le focus à
leur ouvrant.**

### 7.2 Règles invariantes, quelle que soit la largeur

- Progression et conformité restent dissociées — jamais fusionnées pour gagner de la place.
- Les cas particuliers restent visibles, jamais repliés au motif de l'encombrement.
- Les cibles restent à 44 × 44 px.
- Aucun texte sous 11 px.
- Aucune fonctionnalité retirée : la version étroite réorganise, elle n'ampute pas.

**[Contrainte d'ordonnancement]** Le comportement de la matrice sous 1024 px est traité **dans
le lot 6a**, avec le gabarit de la carte de critère — pas au lot 9. Concevoir le tableau sans
sa forme étroite obligerait à refaire le lot 6.

---

## 8. Écarts relevés sur la première maquette

Consolidé, pour suivi.

| # | Écart | Sévérité | §  |
|---|---|---|---|
| 1 | `#acacb2` sur blanc — 2,26:1 | Bloquant | 2.1 |
| 2 | `#acacb2` sur `#f7f7f8` — 2,11:1 | Bloquant | 2.1 |
| 3 | Barre de progression — 1,90:1 | Bloquant | 2.1 |
| 4 | Bordures `d4def2` / `e4e4ea` — 1,35 / 1,27:1 | Bloquant | 2.3 |
| 5 | Contour pointillé de l'état non testé — 2,26:1 | Bloquant | 4.1 |
| 6 | Statut porté par la couleur seule | Bloquant | 4.1 |
| 7 | `aria-pressed` dans un `role="radiogroup"` | Bloquant | 4.1 |
| 8 | Glossaire en attribut `title` | Bloquant | 4.3 |
| 9 | Aucun style de focus défini | Bloquant | 6.1 |
| 10 | Méthodologie de test absente | Majeur | 4.2 |
| 11 | « Reporter ce constat » au lieu de la décision | Majeur | 4.5 |
| 12 | Compteurs de thématique sans unité nommée | Mineur | 4.7 |
| 13 | Micro-labels à 10 px | Mineur | 3 |
| 14 | Responsive non traité | **Arbitré** | 7 |
| 15 | Paires de contraste imposées absentes du tableau vérifié | **Corrigé** | 2.2 |
| 16 | `line-strong` insuffisant sur le fond d'application (2,90:1) | **Corrigé** — `#84848d` | 2.1 |
| 17 | Corps de texte sur fonds teintés absent du tableau vérifié | **Corrigé** — 13 paires ajoutées | 2.2 |
| 18 | Aucun chemin de retour à « non testé » | **Corrigé** — bouton dédié | 4.1 |

**Ce qui était juste et doit être conservé :** cas particuliers visibles et tests en retrait,
progression et conformité dissociées par la couleur et la position, fourchette sans taux,
quatre motifs de `NA` avec cas invoqué référencé, cibles à 44 px, épreuve d'amplitude tenue par
un gabarit unique, bloc explicite en l'absence de cas particulier.

---

## 9. Journal

| Date | Modification |
|---|---|
| — | Création. Jetons extraits de la première maquette, **corrigés** : contrastes recalculés, zéro échec. 14 écarts consolidés (§8). |
| — | Revue préalable : `line-strong` corrigé en `#84848d` (échouait sur le fond d'application), 11 paires de contraste ajoutées au tableau vérifié, compteurs de thématique arbitrés (§4.7), responsive arbitré avec points de rupture (§7). |
| — | Deuxième revue : 13 paires de contraste ajoutées (corps de texte sur fonds teintés) ; contrôle du lot 4 itérant sur le tableau ; bouton « Effacer la décision » spécifié (§4.1). |
