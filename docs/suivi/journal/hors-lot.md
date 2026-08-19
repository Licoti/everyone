# Constats — hors lot

> **En ajout uniquement.** Une entrée n'est jamais modifiée ni supprimée. Le statut
> `ouvert` est le seul que Claude Code pose ; `traité` et `accepté` relèvent d'un
> arbitrage humain.
>
> L'index de tous les constats est `docs/JOURNAL.md`, régénéré par
> `npm run journal -- --ecrire`. Le gabarit d'une entrée y figure.

---

### Constats du dispositif de suivi
## [DETTE] Le dispositif de suivi n'est décrit par aucun document
**Lot :** hors lot · **Date :** 2026-08-14 · **Statut :** ouvert

**Constat.** `docs/suivi/` (`ETAT.md` généré et les fiches chantier), `scripts/etat.mjs` et
`tests/architecture/etat.test.js` ont été ajoutés à la demande, hors protocole de lot. Trois
écarts en résultent. D'abord, `ARCHITECTURE.md` §7 fige l'arborescence et n'y prévoit ni
`docs/suivi/`, ni ce script, ni ce test. Ensuite, le protocole de clôture de `CLAUDE.md` énonce
cinq gestes, dont aucun ne met à jour la fiche du chantier ni ne régénère `ETAT.md` : le
dispositif n'est tenu à jour que si on y pense. Enfin, `docs/suivi/` échappe au manifeste par le
seul fait que la règle `docs` n'est pas récursive — c'est le comportement voulu, mais il n'est
écrit dans aucun document.
**Document concerné.** `ARCHITECTURE.md` §7, `CLAUDE.md` « Protocole de lot » et « Fichiers
protégés ».
**Ce que j'ai fait.** Rendu l'exclusion de `docs/suivi/` explicite là où c'était possible sans
toucher à un fichier protégé : commentaire de `PERIMETRE` dans `tests/architecture/manifeste.mjs`
et test dédié dans `fichiers-proteges.test.js`. Aucun document protégé n'a été modifié.
**Ce qu'il faudrait.** Trancher trois points : si `docs/suivi/` entre dans l'arborescence de
`ARCHITECTURE.md` §7 ; si `CLAUDE.md` ajoute un sixième geste de clôture (« mets à jour la fiche
du chantier et régénère `ETAT.md` ») ; si la règle « `docs/*.md` non récursif » est inscrite dans
`CLAUDE.md` plutôt que déduite du code.

## [DESACCORD] Un lot livré avant le dispositif est rétro-documenté sans trace d'exécution
**Lot :** hors lot · **Date :** 2026-08-14 · **Statut :** ouvert

**Constat.** La fiche `docs/suivi/chantiers/lot-0-socle.md` découpe le lot 0 en onze tickets tous
marqués « fait », et pose `Critère vérifié : oui`. Ce découpage a été reconstitué a posteriori
depuis la rubrique **Contenu** du lot 0 de `ROADMAP.md` et l'état du dépôt au commit `c6d953e`.
Aucun de ces tickets n'a existé pendant l'exécution du lot.
**Document concerné.** Aucun.
**Ce que j'ai fait.** Rempli la fiche, en indiquant dans son corps qu'elle est rétro-documentée.
Le critère de vérification du lot 0 est effectivement atteint — `npm test` passe et la
démonstration exigée par `ROADMAP.md` est portée par `fichiers-proteges.test.js` — donc
`Critère vérifié : oui` est exact ; c'est le découpage en tickets qui est reconstruit.
**Ce qu'il faudrait.** Que la fiche d'un chantier soit créée à son ouverture, jamais après. Le
lot 0 est le seul cas ; il ne doit pas faire jurisprudence.

## [INCOHERENCE] `CLAUDE.md` décrit un `JOURNAL.md` en ajout, désormais généré
**Lot :** hors lot · **Date :** 2026-08-14 · **Statut :** ouvert

**Constat.** `CLAUDE.md` énonce « Le seul fichier de `docs/` que tu peux écrire est
`JOURNAL.md`, en ajout uniquement ». Ce n'est plus exact : `docs/JOURNAL.md` est un index
régénéré par `npm run journal -- --ecrire`, et les constats s'écrivent en ajout dans
`docs/suivi/journal/lot-N.md`. La propriété d'ajout seul n'est pas perdue — elle porte
désormais sur les fichiers par lot — mais la phrase de `CLAUDE.md` est fausse telle quelle.
Le protocole de lot ne mentionne pas davantage la fiche chantier ni la régénération.
**Document concerné.** `CLAUDE.md`, « Règle n°2 », « `docs/JOURNAL.md` », « Protocole de lot ».
**Ce que j'ai fait.** Rien sur `CLAUDE.md` : il est protégé. Les gestes manquants sont portés
par `.claude/commands/{decoupe,ticket,cloture}.md`, et le texte exact à y coller est dans
`docs/suivi/PROTOCOLE.md`, section « À appliquer dans CLAUDE.md ». Le dispositif fonctionne,
mais `CLAUDE.md` et le réel divergent tant que ce n'est pas fait.
**Ce qu'il faudrait.** Reprendre les trois points de `PROTOCOLE.md` dans `CLAUDE.md`, puis
`npm run manifeste:maj`.

## [DETTE] `.claude/commands/` hors de l'arborescence documentée
**Lot :** hors lot · **Date :** 2026-08-14 · **Statut :** ouvert

**Constat.** `ARCHITECTURE.md` §7 fige l'arborescence du dépôt. S'y ajoutent désormais
`.claude/commands/`, `docs/suivi/`, `scripts/etat.mjs`, `scripts/journal.mjs`,
`scripts/markdown.mjs` et deux tests d'architecture, aucun n'y figurant. L'écart s'élargit :
l'entrée `[DETTE] Quatre fichiers hors de l'arborescence documentée` du lot 0 en comptait
quatre.
**Document concerné.** `ARCHITECTURE.md` §7.
**Ce que j'ai fait.** Rien : le document est protégé. Le dispositif est décrit dans
`docs/suivi/PROTOCOLE.md`, qui n'a aucune autorité.
**Ce qu'il faudrait.** Décider si l'outillage de suivi entre dans `ARCHITECTURE.md` §7, ou si
§7 se restreint explicitement au code applicatif et aux données.
