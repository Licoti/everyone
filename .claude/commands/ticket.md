---
description: Exécute un ticket du chantier en cours
---

Exécute **un seul** ticket. Phase 2 du protocole de `CLAUDE.md`.

Ticket visé : $ARGUMENTS — si vide, le premier `à faire` du chantier ouvert.

## 1. Situer

Lis `docs/suivi/ETAT.md`, prends le chantier `découpé` ou `en cours`, ouvre sa fiche dans
`docs/suivi/chantiers/`. Annonce le ticket retenu, son libellé et sa colonne **Lire**.

Si deux chantiers sont ouverts en même temps, dis-le et demande lequel : c'est déjà l'indice
qu'un chantier a été laissé en plan.

## 2. Lire — et seulement cela

**Lis ce que la colonne `Lire` du ticket désigne, rien de plus.** C'est tout l'intérêt du
découpage : une session par ticket, pas le lot entier rechargé à chaque fois.

Deux exceptions, toujours valables : les **Interdictions** et les **Pièges connus** de
`CLAUDE.md` s'appliquent sans être relus, et si le ticket touche un point signalé au journal, lis
l'entrée.

Si la colonne `Lire` se révèle insuffisante, **complète-la dans la fiche** en même temps que tu
lis : le prochain ticket en profite.

## 3. Faire

- Passe le ticket à `en cours` dans la fiche.
- **Pour `domain/`, les tests sont écrits avant le code.** Sans exception.
- Reste dans le périmètre du ticket. Aucune anticipation, aucune refactorisation opportuniste,
  aucun fichier hors périmètre.
- Une tâche ne traverse pas deux couches. Si tu t'apprêtes à toucher `domain/` **et** `ui/`,
  arrête-toi, signale-le et propose de scinder le ticket.

## 4. Vérifier

`npm test` **en entier**, pas seulement les tests du ticket. **Montre la sortie** — un critère
qu'on ne peut pas montrer n'est pas atteint.

**Si la colonne `Règle` du ticket nomme quelque chose, mets-la en défaut avant de croire les
tests.** Neutralise-la, relance, et rapporte quels tests tombent : **exactement ceux attendus, et
rien d'autre.** Un test qui ne tombe pas ne garantit rien ; un test qui en fait tomber d'autres ne
dit pas ce qu'on croit. Puis rétablis, relance, et dis que c'est rétabli.

`—` dispense de ce geste. Ne le simule jamais : mieux vaut dire qu'il n'a pas été fait.

- Tests au vert → ticket `fait`.
- Bloqué → ticket `bloqué`, motif dans la colonne **Remarque**. Le chantier entier bascule en
  `bloqué` : c'est une remontée, pas un échec.

## 5. Consigner

Un constat relevant de `PIEGE`, `CONTOURNEMENT`, `DETTE`, `INCOHERENCE`, `MANQUE` ou
`DESACCORD` → **en ajout** dans `docs/suivi/journal/lot-<id>.md`, statut `ouvert`, jamais autre
chose. Le gabarit est dans `docs/JOURNAL.md`. Ne modifie ni ne supprime une entrée existante.

**Nomme sa destination : `· **Concerne le lot N**`.** C'est le seul mécanisme qui le fera
remonter — à l'étape 0 de ce lot. Le lot de naissance ne compte pas : quand il se clôt, son
étape 0 a déjà eu lieu. Si aucun lot ne convient, dis-le explicitement : le constat sera « sans
destination », visible au récapitulatif mais réveillé par personne. C'est un choix, pas un oubli.

`DESACCORD` ne t'autorise pas à dévier : tu appliques la décision **et** tu la consignes.

S'il n'y a rien à consigner, dis-le explicitement.

## 6. Clore le ticket

```bash
npm run etat -- --ecrire
npm run journal -- --ecrire
```

Puis, en cinq lignes : ce qui a été fait, ce qui reste ouvert, ce que tu as dû interpréter.

**Propose un message de commit portant sur ce seul ticket, préfixé de son identifiant** —
`1-3 — conversion Markdown → HTML`. L'historique devient lisible ticket par ticket.

**Ne commite pas toi-même.** Le commit et le vidage de contexte sont faits par l'humain : rappelle
que le contexte se vide avant le ticket suivant, sans quoi la colonne `Lire` ne sert à rien.

Si c'était le dernier ticket `à faire`, dis-le et propose `/cloture`.
