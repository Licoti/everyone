# DATA_MODEL.md — Modèle de données

> **Statut : source de vérité.**
> Ce document définit les entités persistées, leurs champs, leurs contraintes et les formats
> d'échange. Il découle de `DOMAIN.md` (sémantique) et `ARCHITECTURE.md` (support technique).
> Une modification de structure exige une décision consignée dans `DECISIONS.md` et une
> migration (§7).

---

## 1. Conventions

| Convention | Règle |
|---|---|
| Identifiants | `crypto.randomUUID()`, sauf identifiants de référentiel (`"1.3"`, `"1.3.1"`) |
| Horodatages | ISO 8601 en UTC, avec fuseau explicite : `2026-08-11T09:14:22.000Z` |
| Chaînes vides | Proscrites. Un champ non renseigné est absent ou `null`, jamais `""` |
| Énumérations | Chaînes en majuscules, jamais d'entiers ni de booléens implicites |
| Ordre | Champ `ordre` entier explicite, jamais l'ordre d'insertion |

**[Règle] Aucune valeur dérivée n'est persistée.** Taux, fourchettes, compteurs, statuts
agrégés, drapeau de représentativité : tous recalculés (`SCORING.md` §2). Ce document ne
décrit que des données saisies.

---

## 2. Entités

### 2.1 `Audit`

```js
{
  id:            UUID,
  schemaVersion: 1,

  nom:           string,          // nom de l'audit
  site: {
    nom:         string,
    urlRacine:   string,
    typeSite:    string | null    // libre, indicatif
  },
  contexte:      string | null,   // texte libre

  referentiel: {
    id:          "rgaa",
    version:     "4.1.2"          // FIGÉ à la création — ADR-22
  },

  contexteTechnique: {            // requis pour l'export de déclaration
    technologies:  string[],      // technologies du site audité
    baseReference: string[],      // couples navigateur / lecteur d'écran
    outils:        string[]       // outils utilisés pour l'évaluation
  },                              // « renseigné » = les 3 listes ont ≥ 1 entrée non vide

  pagesDeclareesInexistantes: TypePageObligatoire[],

  creeLe:        ISO8601,
  modifieLe:     ISO8601
}
```

**[Règle] `referentiel` est immuable après création.** Aucune action de l'interface ne peut le
modifier (ADR-22).

**[Règle] `pagesDeclareesInexistantes` porte l'information « cette page n'existe pas sur ce
site ».** Elle est indispensable au calcul de la représentativité : une page obligatoire
déclarée inexistante ne rend pas l'échantillon non représentatif (ADR-11).

**[Règle] L'appariement d'une page de l'échantillon à une page obligatoire se fait par
`Page.type`, jamais par l'URL.** Une page dont le `type` est `null` ne satisfait aucune page
obligatoire, même si son URL le suggère. L'interface doit donc rendre le choix du type évident
à la saisie.

```js
TypePageObligatoire =
  "ACCUEIL" | "CONTACT" | "MENTIONS_LEGALES" | "ACCESSIBILITE"
  | "PLAN_DU_SITE" | "AIDE" | "AUTHENTIFICATION"
```

### 2.2 `Page`

```js
{
  id:          UUID,
  auditId:     UUID,
  ordre:       int,

  url:         string,
  titre:       string | null,
  type:        TypePage | null,
  notes:       string | null,

  processusId: UUID | null,
  ordreProcessus: int | null,     // rang dans le processus

  contexte: {                     // ADR-17 — facultatif, suggestif uniquement
    multimedia:            boolean | null,
    formulaires:           boolean | null,
    tableauxDeDonnees:     boolean | null,
    documentsTelechargeables: boolean | null,
    composantsInteractifs: boolean | null,
    contenusEnMouvement:   boolean | null,
    contenusMultilingues:  boolean | null
  },

  creeLe:      ISO8601,
  modifieLe:   ISO8601
}
```

**[Règle] `contexte` distingue trois états par champ** : `true` (présent), `false` (absent),
`null` (non renseigné). `false` et `null` n'ont pas le même effet : `false` produit une
suggestion de non-applicabilité, `null` n'en produit aucune (ADR-15).

**[Règle] `contexte` n'a aucun effet sur un `Resultat` existant.** Le modifier ne change que
l'affichage (`AUDIT_FLOW.md` §12).

```js
TypePage =
  "ACCUEIL" | "CONTACT" | "MENTIONS_LEGALES" | "ACCESSIBILITE"
  | "PLAN_DU_SITE" | "AIDE" | "AUTHENTIFICATION" | "RECHERCHE"
  | "RESULTATS_RECHERCHE" | "CONTENU" | "FORMULAIRE" | "AUTRE"
```

### 2.3 `Processus`

```js
{
  id:        UUID,
  auditId:   UUID,
  nom:       string,
  ordre:     int,
  creeLe:    ISO8601
}
```

L'appartenance est portée par `Page.processusId`, jamais par une liste dans `Processus` — une
seule source de vérité pour la relation.

**[Règle] Une page appartient à au plus un processus** (`SCORING.md` §5).

**[Règle] L'ordre interne d'un processus est porté par `Page.ordreProcessus`**, jamais par
`Page.ordre` qui ordonne l'échantillon entier. Toute règle d'agrégation qui parle de « première
page du processus » désigne `ordreProcessus` minimal.

### 2.4 `Resultat`

L'entité centrale. Un enregistrement par couple (critère, page) **effectivement statué**.

```js
{
  auditId:    UUID,
  critereId:  string,             // "1.3"
  pageId:     UUID,

  statut:     "C" | "NC" | "NA",  // jamais "NT" — voir règle ci-dessous

  // si statut === "NA"
  motifNA:            MotifNA | null,
  casParticulierId:   string | null,   // si motifNA === "CAS_PARTICULIER"
  justification:      string | null,   // si motifNA ∈ {EXEMPTE, DEROGE}

  // si statut === "NC"
  testsEnEchec:       string[],        // ["1.3.2"] — informatif, JAMAIS scorant
  constat: {
    description:      string | null,
    recommandation:   string | null,
    aRelire:          boolean          // vrai si issu d'un report — §5
  } | null,

  creeLe:     ISO8601,
  modifieLe:  ISO8601
}
```

**[Règle] Le statut `NT` n'est jamais persisté.** Il est l'**absence** d'enregistrement
(`DOMAIN.md` §4). Repasser un critère à « non testé » **supprime** l'enregistrement, avec ses
preuves.

**[Règle] `testsEnEchec` n'entre dans aucun calcul** (ADR-9). Des tests enregistrés mais non
calculés paraîtront incohérents : c'est la règle, pas un défaut.

**[Règle] `motifNA` est obligatoire dès que `statut === "NA"`** (ADR-14). Un enregistrement
sans motif est invalide et refusé à l'écriture.

```js
MotifNA = "INEXISTANT" | "CAS_PARTICULIER" | "EXEMPTE" | "DEROGE"
```

### 2.5 `Preuve`

```js
{
  id:         UUID,
  auditId:    UUID,               // dénormalisé pour la suppression en cascade
  resultatCle: [UUID, string, UUID],   // [auditId, critereId, pageId] — un Resultat n'a pas d'id propre

  type:       "FICHIER" | "CODE" | "EMPLACEMENT",
  libelle:    string | null,

  blob:       Blob | null,        // si type === "FICHIER"
  nomFichier: string | null,
  typeMime:   string | null,
  texte:      string | null,      // si type ∈ {CODE, EMPLACEMENT}

  creeLe:     ISO8601
}
```

**[Règle] Les fichiers sont stockés en `Blob`, jamais en base64** (`ARCHITECTURE.md` §6.2). Le
base64 n'apparaît qu'à l'export (§6).

---

## 3. Magasins IndexedDB

| Magasin | Clé | Index |
|---|---|---|
| `audits` | `id` | `modifieLe` |
| `pages` | `id` | `auditId`, `[auditId, ordre]` |
| `processus` | `id` | `auditId` |
| `resultats` | `[auditId, critereId, pageId]` | `auditId`, `[auditId, critereId]`, `[auditId, pageId]` |
| `preuves` | `id` | `auditId`, `resultatCle` (index composite sur `[auditId, critereId, pageId]`) |
| `meta` | `cle` | — |

**[Règle] Les deux index composites de `resultats` servent les deux axes de parcours**
(ADR-23) : `[auditId, critereId]` pour la vue par critère, `[auditId, pageId]` pour la vue par
page. C'est ce qui rend la bascule gratuite : une seule table, deux index, aucune duplication.

**[Règle] Le magasin `meta` porte la version de schéma** et rien d'autre qui ne soit
reconstructible.

---

## 4. Suppressions en cascade

| Suppression | Effet |
|---|---|
| `Audit` | Supprime ses `Page`, `Processus`, `Resultat`, `Preuve` |
| `Page` | Supprime ses `Resultat` et leurs `Preuve` |
| `Processus` | Met à `null` `processusId` et `ordreProcessus` des pages — **ne supprime aucune page** |
| `Resultat` | Supprime ses `Preuve` |

**[Règle] Toute cascade s'exécute dans une transaction unique.** Une cascade partielle
laisserait des enregistrements orphelins invisibles qui fausseraient les compteurs.

**[Règle] Supprimer une page contenant des résultats exige une confirmation mentionnant leur
nombre** (`AUDIT_FLOW.md` §12). Supprimer une page d'un processus doit signaler l'effet sur
l'agrégation.

---

## 5. Report d'une décision sur plusieurs pages

Le report porte sur la **décision**, pas sur le constat observé.

**[Règle] Le report n'est possible que depuis un résultat `NC`.** Un `NA` n'est jamais
reportable : il retirerait des critères du dénominateur sur plusieurs pages en un geste, sans
que l'auditeur ait examiné chacune. C'est le levier de falsification du taux (`SCORING.md` §1),
et la seule action groupée autorisée sur un `NA` est la confirmation du motif `INEXISTANT`
issue du contexte de page (`DOMAIN.md` §10.2).

```
report(resultatSource, pagesCibles) :
  PRÉCONDITION : resultatSource.statut === "NC"

  pour chaque page cible :
    créer/écraser le Resultat avec :
      statut = "NC"
      testsEnEchec                                       ← copiés
      constat.description, constat.recommandation        ← copiés
      constat.aRelire = true                             ← MARQUÉ
      preuves                                            ← JAMAIS copiées
```

**[Règle] Les preuves ne sont jamais reportées.** Une capture prise sur une page n'atteste
rien sur une autre.

**[Règle] `aRelire` reste vrai jusqu'à une modification explicite du constat sur la page
cible.** L'interface signale ces constats comme à vérifier.

---

## 6. Format d'échange

### 6.1 Sauvegarde d'audit

Fichier JSON autonome, réimportable.

```js
{
  format:         "audit-accessibilite",
  schemaVersion:  1,
  exporteLe:      ISO8601,

  referentiel:    { id: "rgaa", version: "4.1.2" },

  audit:      Audit,
  pages:      Page[],
  processus:  Processus[],
  resultats:  Resultat[],
  preuves:    PreuveExportee[]     // blob → base64
}
```

**[Règle] Les blobs sont encodés en base64 à l'export uniquement.** C'est un format de
transfert, pas de stockage : la contrainte de `ARCHITECTURE.md` §6.2 ne s'y applique pas.

**[Règle] L'export ne contient aucune valeur dérivée.** Ni taux, ni compteur, ni statut
agrégé. Un fichier réimporté recalcule tout.

**[Règle] Le magasin `meta` n'est jamais exporté.** Il porte la version de schéma de
l'installation locale, qui n'a aucun sens hors de celle-ci. La version de schéma du fichier est
portée par `schemaVersion` à la racine.

### 6.2 Import

**[Règle] Contrôles préalables, dans l'ordre :** format reconnu → `schemaVersion` supportée →
version de référentiel embarquée → intégrité référentielle (toute `pageId` citée existe, tout
`critereId` appartient au référentiel).

**[Règle] Aucun import partiel.** Un contrôle échoue, rien n'est écrit, le motif est explicite
(`AUDIT_FLOW.md` §12).

**[Règle] L'import crée toujours un nouvel `Audit` avec un nouvel `id`.** Il n'écrase jamais un
audit existant. Les identifiants internes sont réattribués de façon cohérente.

**[Règle] Un audit dont la version de référentiel n'est pas embarquée s'importe en lecture
seule**, motif affiché (ADR-22).

### 6.3 Rapport et déclaration

Formats de sortie destinés à la lecture, non réimportables.

| Livrable | Conditions | Contenu |
|---|---|---|
| Rapport d'audit | Aucune | Résultats, constats, taux ou fourchette, base de calcul ventilée, avertissements |
| Déclaration | `DECLARABLE` (`SCORING.md` §10.3) | Format réglementaire |

**[Règle] Les avertissements de portée figurent dans le fichier**, pas seulement à l'écran
(`AUDIT_FLOW.md` §11).

**[Point ouvert]** Format exact du rapport exporté — HTML autonome, Markdown, PDF. À trancher
avec le lot correspondant.

---

## 7. Versionnement et migrations

**[Règle] `schemaVersion` est un entier**, incrémenté à toute évolution non rétrocompatible.

**[Règle] Toute migration est écrite, testée, et jamais implicite.** Une donnée dont la version
est inconnue n'est jamais « devinée ».

**[Règle] Les migrations sont vers l'avant uniquement.** Une version d'application ne lit pas
un fichier produit par une version de schéma supérieure : elle le refuse explicitement.

**[Règle] Ne pas confondre `schemaVersion` et version de référentiel.** La première évolue avec
l'application, la seconde avec le RGAA. Elles sont indépendantes et toutes deux enregistrées.

---

## 8. Invariants

Vérifiables, et à couvrir par des tests.

| # | Invariant |
|---|---|
| 1 | Aucun `Resultat` de statut `"NT"` n'est persisté |
| 2 | `statut === "NA"` ⟹ `motifNA` renseigné |
| 3 | `motifNA === "CAS_PARTICULIER"` ⟹ `casParticulierId` renseigné et existant dans le référentiel |
| 4 | `motifNA ∈ {EXEMPTE, DEROGE}` ⟹ `justification` non vide |
| 5 | `testsEnEchec` non vide ⟹ `statut === "NC"` |
| 6 | Tout `critereId` appartient au référentiel de l'audit |
| 7 | Toute `pageId` d'un `Resultat` référence une `Page` du même audit |
| 8 | Une `Page` appartient à au plus un `Processus` |
| 9 | `Audit.referentiel` est identique à sa valeur de création |
| 10 | Aucun `Resultat`, `Preuve` ou `Page` orphelin après une suppression |
| 11 | Aucune valeur dérivée n'est présente dans un magasin ou un export |
| 12 | `ordre` est unique parmi les pages d'un même audit |
| 13 | `ordreProcessus` est unique parmi les pages d'un même processus |
| 14 | Une `Page` satisfaisant une page obligatoire a un `type` non nul |
| 15 | Un `Resultat` marqué `constat.aRelire` a le statut `"NC"` |

**[Règle] Les invariants 1 à 5 sont vérifiés à l'écriture**, pas seulement en test. Une
écriture qui les viole est rejetée.

---

## 9. Interdictions

| Interdit | Raison |
|---|---|
| Persister un statut `NT` | `NT` est une absence (§2.4) |
| Persister un taux, une fourchette, un compteur | Peut diverger des résultats |
| Persister un statut de critère agrégé | Toujours dérivé (`DOMAIN.md` §7) |
| Stocker un `Blob` en base64 dans IndexedDB | Volume, blocage du fil d'exécution |
| Faire entrer `testsEnEchec` dans un calcul | ADR-9 |
| Écrire un `NA` sans motif | ADR-14 |
| Modifier `Audit.referentiel` | ADR-22 |
| Reporter des preuves | §5 |
| Reporter un `NA` | §5 — retirerait des critères du dénominateur en masse |
| Apparier une page obligatoire par son URL | §2.1 |
| Importer partiellement un fichier | §6.2 |
| Dupliquer les résultats par axe de parcours | Une table, deux index (§3) |

---

## 10. Journal

| Date | Modification |
|---|---|
| — | Création. Dérivé de `DOMAIN.md`, `SCORING.md` et `ARCHITECTURE.md`. |
| — | Revue préalable : report restreint aux `NC` (§5, ADR-32), appariement par `Page.type` (§2.1), seuil de « métadonnées renseignées » précisé, index `preuves` clarifié, `meta` exclu de l'export, invariants 13 à 15 ajoutés. |
