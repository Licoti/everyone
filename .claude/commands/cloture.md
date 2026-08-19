---
description: Clôt le chantier en cours après vérification de son critère
---

Clôt un chantier. Phase 3 du protocole de `CLAUDE.md`.

Chantier visé : $ARGUMENTS — si vide, celui qui est `en cours` ou `à vérifier`.

## 1. Tout doit être vert

```bash
npm test
```

**En entier**, pas seulement les tests du lot. Si un ticket n'est pas `fait`, la clôture n'a pas
lieu : nomme-le et arrête-toi.

## 2. Constater le critère

Recopie le critère de vérification du lot tel que `docs/ROADMAP.md` §2 l'énonce, mot pour mot.
Puis **montre la sortie qui l'établit** — pas une affirmation, une sortie.

**Un critère se constate, il ne s'affirme jamais.** Applique les cinq disciplines de vérification
de `CLAUDE.md` :

- le résultat se lit dans la sortie de `npm test`, dans le fichier produit, sur l'écran rendu ;
- les tests se mettent en défaut avant d'être crus — neutraliser, voir tomber exactement les
  tests attendus, rétablir ;
- un taux ne se lit jamais à l'œil : il se compare à un jeu de `SCORING.md` §9 ;
- le contraste se mesure ;
- le parcours se joue au clavier.

Toutes ne s'appliquent pas à tous les lots. Dis lesquelles s'appliquent, et pour chacune, ce que
tu as constaté. Une réponse évasive vaut un non.

`ROADMAP.md` §1, principe 5 : « Aucun lot n'est "terminé" sans son critère de vérification au
vert. »

Certains lots ont un test décisif nommé — T12 pour le lot 2, le critère 1.3 contre le critère 2.1
pour le lot 6a. S'il existe, c'est lui qu'on regarde en premier.

## 3. Enregistrer

- Critère atteint → `**Critère vérifié :** oui` dans la fiche. **Sinon, laisse `non`** : le
  chantier restera `à vérifier`, ce qui est exact — le code est écrit, le lot n'est pas livré.
- Constats de fin de chantier → `docs/suivi/journal/lot-<id>.md`, en ajout, statut `ouvert`,
  avec leur destination. S'il n'y a rien à consigner, dis-le explicitement.
- **Nomme les constats de ce chantier restés sans destination.** Le chantier se ferme : son
  étape 0 n'aura plus lieu, donc plus rien ne les fera remonter. C'est la dernière occasion de
  leur donner un `Concerne le lot N` ou de les assumer comme constats de fond. Ne les laisse
  jamais filer en silence.

```bash
npm run etat -- --ecrire
npm run journal -- --ecrire
```

Si `npm run journal` bute sur le plafond de 200 lignes, ne le relève pas : signale qu'il y a trop
de constats non arbitrés et laisse la main.

## 4. Rendre compte

Résumé en dix lignes : ce qui a été fait, ce qui reste ouvert, ce que tu as dû interpréter.

Puis **propose un message de commit. Ne commite pas toi-même.**

Enfin, annonce le chantier suivant d'après `docs/suivi/ETAT.md` et les constats qui l'attendent
(colonne **Concerne** de `docs/JOURNAL.md`) — sans commencer à le lire.
