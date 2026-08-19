/**
 * Contrôle de l'index des constats — `docs/JOURNAL.md`.
 *
 * Deux garanties : l'index ne peut pas diverger des constats de
 * `docs/suivi/journal/`, et il reste sous 200 lignes. Le plafond n'est pas une
 * contrainte de mise en forme — c'est le signal qu'il y a trop de constats non
 * arbitrés. On les traite, on ne relève pas le plafond.
 *
 * Même partition que le manifeste : cas témoins en mémoire, puis le dépôt réel.
 */

import assert from "node:assert/strict";
import test from "node:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ancre } from "../../scripts/markdown.mjs";
import {
  PLAFOND_LIGNES,
  composerDepuisDepot,
  composerIndex,
  lireConstats,
  lireIndex,
  lireTousConstats,
  lotVise,
  lotsCites,
  rangDeLot,
} from "../../scripts/journal.mjs";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");

const constat = (type, titre, meta) => `## [${type}] ${titre}
${meta}

**Constat.** Quelque chose.
**Document concerné.** Aucun.
**Ce que j'ai fait.** Rien.
**Ce qu'il faudrait.** Décider.
`;

const OUVERT_LOT_0 = "**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** ouvert";

test("un constat est lu : type, intitulé, lot, statut", () => {
  const [lu] = lireConstats(constat("MANQUE", "Un trou", OUVERT_LOT_0), "lot-0.md");
  assert.equal(lu.type, "MANQUE");
  assert.equal(lu.intitule, "Un trou");
  assert.equal(lu.lot, "0");
  assert.equal(lu.statut, "ouvert");
  assert.deepEqual(lu.concerne, []);
});

test("le gabarit cité en bloc de code n'est pas lu comme un constat", () => {
  // Sans cette précaution, l'index se listerait lui-même à chaque génération.
  const source = `# En-tête

~~~markdown
## [TYPE] Titre court
**Lot :** 6b · **Date :** 2026-08-11 · **Statut :** ouvert
~~~

${constat("DETTE", "Un vrai constat", OUVERT_LOT_0)}`;
  const lus = lireConstats(source.replace(/~~~/g, "```"), "lot-0.md");
  assert.deepEqual(
    lus.map((c) => c.intitule),
    ["Un vrai constat"],
  );
});

test("un type hors des six de CLAUDE.md est refusé", () => {
  assert.throws(
    () => lireConstats(constat("REMARQUE", "Pas un type", OUVERT_LOT_0), "lot-0.md"),
    /type « REMARQUE » inconnu/,
  );
});

test("un statut inconnu est refusé", () => {
  const meta = "**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** en-cours";
  assert.throws(() => lireConstats(constat("DETTE", "Titre", meta), "lot-0.md"), /statut « en-cours » inconnu/);
});

test("un constat sans ligne de métadonnées est refusé", () => {
  assert.throws(
    () => lireConstats("## [DETTE] Orphelin\n\n**Constat.** Rien.\n", "lot-0.md"),
    /ligne de métadonnées absente ou mal formée/,
  );
});

test("« Concerne » est lu quelle que soit sa formulation", () => {
  // Les entrées sont en ajout seul : on lit ce qui est écrit, on ne normalise pas.
  assert.deepEqual(lotsCites("le lot 1"), ["1"]);
  assert.deepEqual(lotsCites("le lot 5d"), ["5d"]);
  assert.deepEqual(lotsCites("les lots 4 et 6b"), ["4", "6b"]);
  assert.deepEqual(lotsCites("le lot 2, puis 7a"), ["2", "7a"]);
  assert.deepEqual(lotsCites(null), []);
});

test("un constat visant plusieurs lots est classé au plus proche", () => {
  const meta = `${OUVERT_LOT_0} · **Concerne les lots 4 et 6b**`;
  const [lu] = lireConstats(constat("INCOHERENCE", "Deux lots", meta), "lot-0.md");
  assert.deepEqual(lu.concerne, ["4", "6b"]);
  assert.equal(lotVise(lu), "4");
});

test("sans mention « Concerne », le constat est sans destination", () => {
  // Et non « rattaché à son lot de naissance » : ce lot sera clos, son étape 0
  // a déjà eu lieu, rien ne le fera remonter. La simulation des 20 chantiers a
  // montré que ce cas couvrait la totalité des constats restés ouverts.
  const [lu] = lireConstats(constat("PIEGE", "Ici même", OUVERT_LOT_0), "lot-0.md");
  assert.equal(lotVise(lu), null);
});

test("les constats sans destination sont comptés à part, jamais dilués", () => {
  const source = [
    constat("MANQUE", "Pour plus tard", `${OUVERT_LOT_0} · **Concerne le lot 3**`),
    constat("DETTE", "Sans suite", OUVERT_LOT_0),
    constat("PIEGE", "Sans suite non plus", OUVERT_LOT_0),
  ].join("\n");
  const rendu = composerIndex(lireConstats(source, "lot-0.md"));
  assert.match(rendu, /Ouverts par lot visé : 3 \(1\)\./);
  assert.match(rendu, /\*\*Sans destination : 2\*\* — aucun chantier ne les fera remonter\./);
  assert.match(rendu, /\| DETTE \| \[Sans suite\][^|]*\| 0 \| _sans destination_ \| ouvert \|/);
});

test("les lots s'ordonnent comme dans ROADMAP.md, le hors-lot en dernier", () => {
  const lots = ["6a", "hors lot", "5d", "2", "5a", "10"];
  lots.sort((a, b) => rangDeLot(a)[0] - rangDeLot(b)[0] || rangDeLot(a)[1] - rangDeLot(b)[1]);
  assert.deepEqual(lots, ["2", "5a", "5d", "6a", "10", "hors lot"]);
});

test("l'ancre suit la règle GitHub : espaces non fusionnés", () => {
  assert.equal(ancre("[MANQUE] L'invariant 4"), "manque-linvariant-4");
  assert.equal(ancre("[PIEGE] `node --test` : glob"), "piege-node---test--glob");
});

test("l'index trie par lot visé et met « Concerne » en gras", () => {
  const source = [
    constat("MANQUE", "Pour le lot 3", `${OUVERT_LOT_0} · **Concerne le lot 3**`),
    constat("PIEGE", "Pour le lot 1", `${OUVERT_LOT_0} · **Concerne le lot 1**`),
    constat("DETTE", "Ici même", OUVERT_LOT_0),
  ].join("\n");
  const rendu = composerIndex(lireConstats(source, "lot-0.md"));
  // Les lots visés d'abord, dans l'ordre de ROADMAP ; le sans-destination ferme
  // la marche — c'est ce qui reste quand plus aucun chantier ne le réveillera.
  const rangs = ["Pour le lot 1", "Pour le lot 3", "Ici même"].map((t) => rendu.indexOf(t));
  assert.deepEqual([...rangs].sort((a, b) => a - b), rangs, "attendu : 1, 3, sans destination");
  assert.match(rendu, /\| PIEGE \| \[Pour le lot 1\]\(suivi\/journal\/lot-0\.md#[^)]+\) \| 0 \| \*\*1\*\* \| ouvert \|/);
  assert.match(rendu, /\*\*3 constats · 3 ouverts\.\*\*/);
  assert.match(rendu, /Ouverts par lot visé : 1 \(1\) · 3 \(1\)\./);
  assert.match(rendu, /\*\*Sans destination : 1\*\*/);
});

test("un constat clos sort du tableau mais reste compté", () => {
  // Rien n'est perdu : l'entrée demeure dans son fichier de lot. L'index cesse
  // seulement de faire porter son plafond à ce qui est réglé.
  const source = [
    constat("MANQUE", "Encore ouvert", OUVERT_LOT_0),
    constat("DETTE", "Déjà réglé", "**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** traité"),
  ].join("\n");
  const rendu = composerIndex(lireConstats(source, "lot-0.md"));

  assert.match(rendu, /\*\*2 constats · 1 ouverts · 1 clos\.\*\*/);
  assert.match(rendu, /Clos : 1, dans `suivi\/journal\/`\./);
  assert.match(rendu, /\| MANQUE \| \[Encore ouvert\]/);
  assert.doesNotMatch(rendu, /\| DETTE \| \[Déjà réglé\]/, "un clos ne doit plus être tabulé");
});

test("arbitrer allège l'index, sauf la première fermeture qui installe « Clos »", () => {
  // La ligne « Clos » est un coût fixe payé une fois : la première fermeture
  // retire une ligne du tableau et en ajoute une au récapitulatif, donc elle ne
  // gagne rien. À partir de la deuxième, chaque constat arbitré retire une
  // ligne — c'est ce qui fait du plafond de 200 lignes une pression utile
  // plutôt qu'un mur.
  const TRAITE = "**Lot :** 0 · **Date :** 2026-08-12 · **Statut :** traité";
  const titres = ["Un", "Deux", "Trois", "Quatre"];
  const lignes = (fermes) =>
    composerIndex(
      lireConstats(
        titres.map((t, i) => constat("MANQUE", t, i < fermes ? TRAITE : OUVERT_LOT_0)).join("\n"),
        "lot-0.md",
      ),
    ).split("\n").length;

  assert.equal(lignes(1), lignes(0), "la première fermeture paie la ligne « Clos »");
  assert.equal(lignes(2), lignes(1) - 1, "ensuite, arbitrer allège");
  assert.equal(lignes(3), lignes(2) - 1);
});

test("la composition est déterministe : aucun diff sans modification", () => {
  const constats = lireConstats(constat("DETTE", "Stable", OUVERT_LOT_0), "lot-0.md");
  assert.equal(composerIndex(constats), composerIndex(constats));
});

test("tous les constats du dépôt sont lisibles", () => {
  const constats = lireTousConstats(RACINE);
  assert.ok(constats.length > 0, "aucun constat lu — le répertoire est-il au bon endroit ?");
  for (const c of constats) {
    assert.ok(c.intitule.length > 0);
    assert.match(c.date, /^\d{4}-\d{2}-\d{2}$/, `${c.intitule} : date mal formée`);
  }
});

test("docs/JOURNAL.md est à jour", () => {
  assert.equal(
    lireIndex(RACINE),
    composerDepuisDepot(RACINE),
    "\ndocs/JOURNAL.md ne reflète plus les constats de docs/suivi/journal/." +
      "\nPour le régénérer : npm run journal -- --ecrire",
  );
});

test(`docs/JOURNAL.md ne dépasse pas ${PLAFOND_LIGNES} lignes`, () => {
  const lignes = composerDepuisDepot(RACINE).split("\n").length;
  assert.ok(
    lignes <= PLAFOND_LIGNES,
    `\ndocs/JOURNAL.md : ${lignes} lignes, plafond ${PLAFOND_LIGNES}.` +
      "\nTrop de constats non arbitrés. Les traiter, pas relever le plafond.",
  );
});
