# JOURNAL.md — Constats d'implémentation

> **Index généré. Ne pas éditer à la main :** `npm run journal -- --ecrire`.
> Les constats s'écrivent **en ajout** dans `suivi/journal/lot-N.md`. Une entrée
> n'est jamais modifiée ni supprimée — la règle n'a pas changé de nature, elle
> s'applique désormais aux fichiers par lot.
>
> **Il n'a aucune autorité.** Une entrée ne modifie aucune règle : elle signale un
> point à arbitrer. Les décisions restent dans `DECISIONS.md`, les règles dans
> leurs documents respectifs.
>
> `ouvert` est le seul statut que Claude Code pose. Le passage à `traité` ou
> `accepté` relève d'un arbitrage humain.

**30 constats · 30 ouverts.**

Ouverts par lot visé : 1 (4) · 2 (3) · 3 (1) · 4 (2) · 5a (1) · 5d (1) · 6a (2) · 6d (1).
**Sans destination : 15** — aucun chantier ne les fera remonter.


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

## Format d'une entrée

À ajouter dans `suivi/journal/lot-N.md`, jamais ici.

~~~markdown
## [TYPE] Titre court
**Lot :** 6b · **Date :** 2026-08-11 · **Statut :** ouvert

**Constat.** Ce qui a été observé, factuellement.
**Document concerné.** `SCORING.md` §7.2, ou « aucun ».
**Ce que j'ai fait.** La décision effectivement prise dans le code.
**Ce qu'il faudrait.** Ce qui résoudrait durablement le point.
~~~

Ajouter `· **Concerne le lot N**` quand le constat vise un lot ultérieur.

---

## Constats ouverts

Triés par lot visé. **Concerne** en gras signale un constat né ailleurs et à traiter
sur ce lot — c'est ce qui répond à « qu'est-ce qui attend un arbitrage avant de démarrer ».

Un constat clos n'y figure plus : il reste dans son fichier de lot, définitivement.

| Type | Constat | Lot | Concerne | Statut |
|---|---|---|---|---|
| PIEGE | [La liste blanche de balises se heurte aux balises citées en code](suivi/journal/lot-0.md#piege-la-liste-blanche-de-balises-se-heurte-aux-balises-citées-en-code) | 0 | **1** | ouvert |
| INCOHERENCE | [La liste blanche d'assainissement rejette des balises et attributs présents dans le corpus officiel](suivi/journal/lot-1.md#incoherence-la-liste-blanche-dassainissement-rejette-des-balises-et-attributs-présents-dans-le-corpus-officiel) | 1 | **1**, **6a**, **6f** | ouvert |
| MANQUE | [L'invariant 4 du corpus n'est pas implémentable](suivi/journal/lot-0.md#manque-linvariant-4-du-corpus-nest-pas-implémentable) | 0 | **1** | ouvert |
| MANQUE | [Les « valeurs contrôlées » de l'attribut `class` ne sont définies nulle part](suivi/journal/lot-1.md#manque-les--valeurs-contrôlées--de-lattribut-class-ne-sont-définies-nulle-part) | 1 | **1**, **6a**, **6f** | ouvert |
| INCOHERENCE | [« Le taux moyen est systématiquement supérieur au taux global » est faux](suivi/journal/lot-0.md#incoherence--le-taux-moyen-est-systématiquement-supérieur-au-taux-global--est-faux) | 0 | **2** | ouvert |
| MANQUE | [Ce qu'affichent le bandeau et le rapport dans les états `VIDE` et `BROUILLON`](suivi/journal/lot-0.md#manque-ce-quaffichent-le-bandeau-et-le-rapport-dans-les-états-vide-et-brouillon) | 0 | **2**, **7a** | ouvert |
| MANQUE | [Type de retour de l'avertissement « aucun critère applicable »](suivi/journal/lot-0.md#manque-type-de-retour-de-lavertissement--aucun-critère-applicable) | 0 | **2** | ouvert |
| INCOHERENCE | [Import d'un audit dont la version de référentiel n'est pas embarquée](suivi/journal/lot-0.md#incoherence-import-dun-audit-dont-la-version-de-référentiel-nest-pas-embarquée) | 0 | **3** | ouvert |
| INCOHERENCE | [Deux jetons prescrits pour la bordure des blocs éditoriaux](suivi/journal/lot-0.md#incoherence-deux-jetons-prescrits-pour-la-bordure-des-blocs-éditoriaux) | 0 | **4** | ouvert |
| INCOHERENCE | [L'anneau de focus échoue sur les boutons de statut sélectionnés](suivi/journal/lot-0.md#incoherence-lanneau-de-focus-échoue-sur-les-boutons-de-statut-sélectionnés) | 0 | **4**, **6b** | ouvert |
| MANQUE | [L'accueil affiche une conformité par audit, sans valeur dérivée persistée](suivi/journal/lot-0.md#manque-laccueil-affiche-une-conformité-par-audit-sans-valeur-dérivée-persistée) | 0 | **5a** | ouvert |
| MANQUE | [La table de suggestions d'applicabilité n'est pas arbitrée](suivi/journal/lot-0.md#manque-la-table-de-suggestions-dapplicabilité-nest-pas-arbitrée) | 0 | **5d** | ouvert |
| MANQUE | [Aucun document ne dit si un champ de contenu mono-ligne ressort enveloppé dans un `<p>`](suivi/journal/lot-1.md#manque-aucun-document-ne-dit-si-un-champ-de-contenu-mono-ligne-ressort-enveloppé-dans-un-p) | 1 | **6a** | ouvert |
| MANQUE | [La place d'une liste à puces non indentée entre deux étapes n'est réglée nulle part](suivi/journal/lot-1.md#manque-la-place-dune-liste-à-puces-non-indentée-entre-deux-étapes-nest-réglée-nulle-part) | 1 | **6a** | ouvert |
| INCOHERENCE | [Le report écrase sans confirmation ce que l'effacement protège](suivi/journal/lot-0.md#incoherence-le-report-écrase-sans-confirmation-ce-que-leffacement-protège) | 0 | **6d** | ouvert |
| PIEGE | [L'inversion des passes 2 et 3 n'abîme qu'un seul champ du corpus, pas 586](suivi/journal/lot-1.md#piege-linversion-des-passes-2-et-3-nabîme-quun-seul-champ-du-corpus-pas-586) | 1 | _sans destination_ | ouvert |
| PIEGE | [Le contrôle de vocabulaire signalera « à noter que » en commentaire](suivi/journal/lot-0.md#piege-le-contrôle-de-vocabulaire-signalera--à-noter-que--en-commentaire) | 0 | _sans destination_ | ouvert |
| PIEGE | [Le nom d'un document source de vérité déclenche le contrôle de vocabulaire](suivi/journal/lot-0.md#piege-le-nom-dun-document-source-de-vérité-déclenche-le-contrôle-de-vocabulaire) | 0 | _sans destination_ | ouvert |
| CONTOURNEMENT | [`node --test` : forme glob retenue, qui suppose Node ≥ 22](suivi/journal/lot-0.md#contournement-node---test--forme-glob-retenue-qui-suppose-node--22) | 0 | _sans destination_ | ouvert |
| DETTE | [`.claude/commands/` hors de l'arborescence documentée](suivi/journal/hors-lot.md#dette-claudecommands-hors-de-larborescence-documentée) | hors lot | _sans destination_ | ouvert |
| DETTE | [`tests/referentiel/` n'existe pas dans l'arborescence du dépôt documentée](suivi/journal/lot-1.md#dette-testsreferentiel-nexiste-pas-dans-larborescence-du-dépôt-documentée) | 1 | _sans destination_ | ouvert |
| DETTE | [Le dispositif de suivi n'est décrit par aucun document](suivi/journal/hors-lot.md#dette-le-dispositif-de-suivi-nest-décrit-par-aucun-document) | hors lot | _sans destination_ | ouvert |
| DETTE | [Quatre fichiers hors de l'arborescence documentée](suivi/journal/lot-0.md#dette-quatre-fichiers-hors-de-larborescence-documentée) | 0 | _sans destination_ | ouvert |
| INCOHERENCE | [`ARCHITECTURE.md` §7 annonce 11 jeux de tests, `SCORING.md` §9 en compte 12](suivi/journal/lot-0.md#incoherence-architecturemd-7-annonce-11-jeux-de-tests-scoringmd-9-en-compte-12) | 0 | _sans destination_ | ouvert |
| INCOHERENCE | [`CLAUDE.md` décrit un `JOURNAL.md` en ajout, désormais généré](suivi/journal/hors-lot.md#incoherence-claudemd-décrit-un-journalmd-en-ajout-désormais-généré) | hors lot | _sans destination_ | ouvert |
| INCOHERENCE | [Les tests du lot 1 exécutent Python, que §9.1 réserve au build](suivi/journal/lot-1.md#incoherence-les-tests-du-lot-1-exécutent-python-que-91-réserve-au-build) | 1 | _sans destination_ | ouvert |
| INCOHERENCE | [Portée du contrôle de vocabulaire : le code seul, jamais les documents](suivi/journal/lot-0.md#incoherence-portée-du-contrôle-de-vocabulaire--le-code-seul-jamais-les-documents) | 0 | _sans destination_ | ouvert |
| MANQUE | [Aucun document ne nomme le fournisseur d'intégration continue](suivi/journal/lot-0.md#manque-aucun-document-ne-nomme-le-fournisseur-dintégration-continue) | 0 | _sans destination_ | ouvert |
| MANQUE | [La politique de sécurité devra accueillir `blob:` pour les preuves](suivi/journal/lot-0.md#manque-la-politique-de-sécurité-devra-accueillir-blob-pour-les-preuves) | 0 | _sans destination_ | ouvert |
| DESACCORD | [Un lot livré avant le dispositif est rétro-documenté sans trace d'exécution](suivi/journal/hors-lot.md#desaccord-un-lot-livré-avant-le-dispositif-est-rétro-documenté-sans-trace-dexécution) | hors lot | _sans destination_ | ouvert |
