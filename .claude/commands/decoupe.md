---
description: Découpe en tickets le prochain chantier de la roadmap
---

Découpe un chantier en tickets. **Phase 1 du protocole de `CLAUDE.md`, en plan mode : aucune
écriture avant validation explicite.**

Chantier visé : $ARGUMENTS — si vide, le déduire de `docs/suivi/ETAT.md`.

## 1. Désigner le chantier

Lis `docs/suivi/ETAT.md`. Prends le premier chantier qui n'est ni `fait` ni `à vérifier`, et
dont les dépendances (section « Ordre et dépendances ») sont toutes `fait`.

**Annonce-le en une ligne avant de lire quoi que ce soit d'autre.** Si une dépendance n'est pas
satisfaite, dis-le et arrête-toi : l'ordre de `ROADMAP.md` §3 n'est pas négociable, et la règle
« le lot 2 précède toute interface » n'a pas d'exception.

Si le chantier a déjà une fiche, ne la refais pas : signale-le et propose `/ticket`.

## 2. Étape 0 — trancher ce qui attend, avant tout le reste

Lis `docs/JOURNAL.md`, colonne **Concerne** : tout constat `ouvert` visant ce lot. Ouvre chaque
entrée complète dans `docs/suivi/journal/`. Présente-les — type, intitulé, ce qu'il faudrait —
et **arrête-toi**.

Chacun doit recevoir l'une des deux issues, de la main de l'humain :

- **Tranché** → tu passes le statut à `traité` ou `accepté` et tu ajoutes une ligne
  `**Arbitrage.**` en fin d'entrée. Ce sont les **seuls** champs modifiables : tout ce qui précède
  reste intact.
- **Reporté** → l'entrée ne bouge pas, et la fiche portera une section `## Constats reportés` le
  nommant **avec sa raison**. Un report sans raison n'est pas un report, c'est un oubli.

**Ne propose aucun ticket avant.** Les laisser ouverts, c'est découper sur une base qui bougera.

S'il n'y a aucun constat visant ce lot, dis-le et enchaîne.

## 3. Lire, dans cet ordre

1. L'entrée du lot dans `docs/ROADMAP.md` §2 — **Objet**, **Référence**, **Contenu**,
   **Vérification**, **Piège**, et toute rubrique propre au lot.
2. Les documents de sa ligne **Référence**, **en entier**. Pas en diagonale : `CLAUDE.md` le dit,
   et un document lu à moitié produit une interprétation plausible et fausse.
3. Les ADR de `docs/DECISIONS.md` qui fondent ces règles. Lis aussi les entrées « remplacée » :
   plusieurs décisions apparemment illogiques corrigent une erreur antérieure.

## 4. Proposer le découpage

Un tableau de tickets. **Un ticket = une couche, un livrable, vérifiable.** Si un ticket touche
`domain/` et `ui/`, il est mal découpé — scinde-le.

| # | Ticket | Lire | Règle | État | Remarque |
|---|---|---|---|---|---|
| 1-1 | Convertisseur Markdown → HTML | `ARCHITECTURE.md` §5.2 | une balise hors liste blanche | à faire | |
| 1-2 | Chemins relatifs à `data/` | `ARCHITECTURE.md` §7 | — | à faire | |

Deux colonnes qui ne sont pas décoratives :

- **Lire** — le contexte que la session du ticket chargera, et rien d'autre. Un ticket dont on ne
  sait pas dire ce qu'il faut lire est mal posé.
- **Règle** — **ce qu'il faudra neutraliser** pour éprouver le ticket, ou `—` s'il n'en pose
  aucune. Un ticket qui installe une garantie sans pouvoir dire ce qu'on neutralise pour la
  vérifier installe une garantie qu'on ne saura pas éprouver.

Pour chaque décision d'implémentation non triviale, **cite le document et la section qui la
fonde**.

## 5. S'arrêter

Liste ce qui manque, ce qui est ambigu, ce qui contredit un autre document. **Si le lot exige un
arbitrage que la documentation ne tranche pas, arrête-toi et demande.** Ne comble jamais un trou
par une supposition : c'est la règle n°1.

**N'écris aucun fichier.** Attends la validation.

## 6. Après validation seulement

- Crée `docs/suivi/chantiers/lot-<id>-<slug>.md` : en-tête
  `**Chantier :** <id> · **Critère vérifié :** non`, le critère recopié de `ROADMAP.md`, puis le
  tableau validé. Le plan validé **est** la liste des tickets — ne le réécris pas.
- Si des constats ont été reportés à l'étape 0, ajoute la section `## Constats reportés` avec,
  pour chacun, son intitulé et la raison du report.
- `npm run etat -- --ecrire`, et `npm run journal -- --ecrire` si un statut a changé.
- Propose un message de commit. **Ne commite pas.**
