# Lot 1 — Données de référentiel

**Chantier :** 1 · **Critère vérifié :** non

**Critère de vérification.** Le script produit un `referentiel.json` conforme au schéma de
`REFERENTIELS.md` §4.3, avec ses sept invariants. `data/derived/rgaa/4.1.2/` est peuplé et
commité. Le script échoue bruyamment sur une donnée altérée et sur une ancre non résolue non
déclarée — à démontrer par deux tests qui corrompent volontairement l'entrée.

## Étape 0 — constats visant le lot

Trois constats `ouvert` visent le lot 1, ni plus ni moins. Les trois ont reçu un arbitrage humain
depuis leur rédaction, dans des documents protégés (commits `ba4ded7`, `17c95da`, `d22df31`). Cet
arbitrage est **constaté dans les documents, non décidé ici** ; les trois entrées restent au
statut `ouvert`, leur clôture appartenant à l'humain.

| Constat | Où la règle manquante a été tranchée | Issue |
|---|---|---|
| **[MANQUE]** L'invariant 4 du corpus n'est pas implémentable (`lot-0.md`) | `REFERENTIELS.md` §4.3, paragraphe [P] « L'invariant 4 se vérifie à zéro renvoi » | Ticket 1-5 |
| **[PIEGE]** La liste blanche de balises se heurte aux balises citées en code (`lot-0.md`) | `ARCHITECTURE.md` §5.2, [Règle] périmètre et [Règle] ordre des passes | Tickets 1-3 et 1-4 |
| **[INCOHERENCE]** La liste blanche rejette des balises et attributs présents dans le corpus officiel (`lot-1.md`) | `ARCHITECTURE.md` §5.2, les quatre points tranchés ; `REFERENTIELS.md` §11 ne porte plus la ligne | Tickets 1-3 et 1-4 |

Le troisième vise aussi les lots **6a** et **6f** : ces destinations restent actives, le lot 1 ne
les consomme pas.

**Contrôle par la mesure** sur `data/source/rgaa/4.1.2/`, pour ne pas prendre §5.2 pour argent
comptant :

```
occurrences de < hors code en ligne : 8
balises hors code : {'span': 6, 'a': 2}        (ouvrantes + fermantes)
code imbriqué dans un libellé de lien : 2      (les deux « …l'attribut `autocomplete` »)
glossaire.json  balises : ul li span code a p abbr   → toutes sur la liste blanche
                attributs : lang(26) href(65) title(4) → tous sur la liste blanche
                href : http(4) https(39) ancre(22)
methodologies.json hors code : rel(1) target(1) sur l'unique <a> de 11.13.1
```

Les chiffres de `ARCHITECTURE.md` §5.2 sont confirmés et aucune balise hors liste blanche n'existe
hors code en ligne : le lot est découpable, le build ne bute sur rien d'inconnu. Le chantier n'est
donc pas bloqué, et **aucun constat n'est reporté**.

## Tickets

| # | Ticket | Lire | Règle | État | Remarque |
|---|---|---|---|---|---|
| 1-1 | Chemins du script et corpus dérivé peuplé (écart 3) : `racine` résolue sur `data/` du dépôt, suppression de `scripts/derived/`, régénération et commit de `referentiel.json` + `referentiel.sample.json`, test Node de l'invariant 1 (13/106/258) et de la présence des deux fichiers | `ROADMAP.md` §2 lot 1 · `ARCHITECTURE.md` §7 et §9.1 · `REFERENTIELS.md` §3 et §4.3 (invariant 1) · `scripts/build-referentiel.py` · `scripts/build-referentiel.mjs` | Dans `metriques`, faire émettre `len(thematiques)` au lieu de `nb_criteres`, régénérer : le script passe ses propres contrôles, seul le test de l'invariant 1 tombe | fait | Le script est aujourd'hui inexécutable (il lit `scripts/source/`). Crée `tests/referentiel/`, hors de l'arborescence de `ARCHITECTURE.md` §7 : DETTE à consigner |
| 1-2 | Invariant 7 (écart 4) : liste d'ancres externes **déclarée** dans le script, échec du build sur toute ancre non résolue absente de cette liste, `termesGlossaire` cesse d'être une intersection silencieuse (invariant 3). Harnais d'exécution du script sous test (détection de `python3`) + premier test de corruption : ancre non résolue non déclarée | `ROADMAP.md` §2 lot 1 (écart 4, Vérification) · `REFERENTIELS.md` §4.1, §4.3 (invariants 3 et 7) · `ARCHITECTURE.md` §9.1 · `scripts/build-referentiel.py` (`slug`, `ancres`, `transformer`) · `scripts/build-referentiel.mjs` | Rétablir le reclassement silencieux de toute ancre non résolue en externe : seul le test « ancre non déclarée » tombe | fait | Sur le corpus 4.1.2 la garde ne change aucune sortie (l'unique ancre non résolue est celle déclarée) : elle n'est falsifiable que par la corruption, d'où le harnais ici. **Arbitré : `python3` absent fait échouer le test bruyamment**, jamais ignorer en silence. INCOHERENCE `ARCHITECTURE.md` §9.1 à consigner ici |
| 1-3 | Convertisseur Markdown restreint et strict (écart 2) : les 5 passes de `ARCHITECTURE.md` §5.2 dans l'ordre, échec sur toute autre syntaxe, aucun lien créé dans un `<code>`, `glossaire.json` ne passe pas par le convertisseur | `ARCHITECTURE.md` §5.2 (ordre des passes) · `REFERENTIELS.md` §4.1 et §10 · `ROADMAP.md` §2 lot 1 (écart 2, « Piège ») · `scripts/build-referentiel.py` | Inverser les passes 2 et 3 (échapper avant d'extraire le code en ligne), régénérer : seuls les tests d'échappement du code en ligne tombent | fait | Traite le [PIEGE] du lot 0. Mesure refaite : 8 `<` hors code, 2 imbrications code-dans-libellé-de-lien. Aucune bibliothèque Markdown (`REFERENTIELS.md` §10) |
| 1-4 | Assainissement par liste blanche (écarts 1 et 2, invariants 2 et 6) : 11 balises opposables au build, 4 attributs retenus, `rel`/`target` retirés et consignés, `http:` élevé en `https:` et consigné, `href` ni ancre ni `https:` → échec, `formatContenu` passe à `html` pour les deux corpus | `ARCHITECTURE.md` §5.2 (listes blanches, attributs, élévation `https`) · `REFERENTIELS.md` §4.1, §4.3 (invariants 2 et 6), §10 · `ROADMAP.md` §2 lot 1 (écart 1) · `scripts/build-referentiel.py` | Ajouter `script` à la liste blanche de balises, régénérer : seul le test de l'invariant 6 tombe | bloqué | Traite l'[INCOHERENCE] du lot 1. **Mesuré : le corpus ne porte aucun attribut `class`** — la mention « `class` (valeurs contrôlées) » de §5.2 reste sans objet en 4.1.2, ne rien inventer à ce titre. **Bloqué :** `ARCHITECTURE.md` §5.2 admet `class` « (valeurs contrôlées) » sans énoncer nulle part quelles valeurs sont contrôlées ni ce qu'il advient d'une valeur hors de cet ensemble, alors que le ticket doit rendre la liste blanche d'attributs opposable au build |
| 1-5 | Invariants 4 et 5, et jeu réduit : contrôle « aucun renvoi de critère à critère produit », `type` connu sur tout bloc de `casParticuliers`/`notesTechniques`, `referentiel.sample.json` conforme à `REFERENTIELS.md` §9 (les six critères, métriques réelles, glossaire des termes référencés) | `REFERENTIELS.md` §4.3 (invariants 4 et 5, paragraphe [P] « L'invariant 4 se vérifie à zéro renvoi ») et §9 · `scripts/build-referentiel.py` (`normaliser_bloc`, `reduire`) | Faire émettre `type: "citation"` aux blocs de liste, régénérer : seul le test de l'invariant 5 tombe | à faire | Traite le [MANQUE] du lot 0, arbitré le 2026-09-10 dans `REFERENTIELS.md` §4.3 |
| 1-6 | Échec bruyant sur donnée altérée : second test de corruption (compteur faussé et méthodologie orpheline), message explicite sur `stderr` et code de sortie non nul ; complète la démonstration exigée par le critère du lot | `ROADMAP.md` §2 lot 1 (Vérification) · `REFERENTIELS.md` §3 (règles 4 et 5) · `ARCHITECTURE.md` §8 et §9.1 · le harnais écrit en 1-2 | Neutraliser le `raise ErreurTransformation` des contrôles d'intégrité : seul le test « donnée altérée » tombe | à faire | Les deux tests de corruption exécutent `python3`, alors que `ARCHITECTURE.md` §9.1 annonce « Tests : Node 20+ » — INCOHERENCE consignée au journal en 1-2 |

Aucun ticket ne traverse deux couches : le lot entier vit dans `scripts/`, `tests/` et
`data/derived/`, jamais dans `src/`. Chaque ticket écrit ses tests avant le code qu'ils éprouvent,
et laisse `npm test` au vert.

## Remarques

**Arbitrage rendu à la découpe.** Si `python3` est absent, les deux tests de corruption
**échouent bruyamment** plutôt que d'être ignorés : un test ignoré en silence viderait de sa
substance le critère de vérification du lot, qui exige la démonstration de l'échec sur donnée
altérée. Cette décision est appliquée en 1-2 (harnais) et en 1-6.

**Contradiction documentaire, non tranchée ici.** `ARCHITECTURE.md` §9.1 promet que les tests
n'exigent que Node 20+ ; le critère du lot exige deux tests qui exécutent le script Python. Les
deux ne peuvent pas être vrais ensemble. La découpe suit `ROADMAP.md`, qui a autorité sur le
critère du lot ; l'INCOHERENCE est consignée au journal pendant le ticket 1-2. L'arbitrage
documentaire sur §9.1 appartient à l'humain, et **aucun lot de `ROADMAP.md` §2 ne le porte** — le
lot 9 couvre l'accessibilité et la stabilisation, pas la chaîne d'outillage. Le constat naîtra donc
*sans destination* tant qu'aucune ne lui est donnée.

**Hors périmètre du lot 1, sans destination connue.** `REFERENTIELS.md` §4.3 et l'ADR-37 exigent
que l'application vérifie les invariants 1 à 3 à l'ouverture du corpus. Ce n'est ni dans le contenu
ni dans le critère du lot 1, cela vivrait dans `src/` — autre couche — et aucun lot de
`ROADMAP.md` §2 ne le porte. Ce n'est pas ajouté ici ; il reste à lui donner une destination.
