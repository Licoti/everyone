/**
 * Corpus dérivé — invariant 1 et présence des sorties du script.
 *
 * Portée « Référentiel » de ARCHITECTURE.md §8 : « Contrôles d'intégrité du
 * script : 13 / 106 / 258 ». Le contrôle est ici **extérieur au script** : celui-ci
 * vérifie ses propres compteurs locaux (REFERENTIELS.md §3, règle 5) et ne peut
 * donc pas attraper une métrique fausse qu'il émettrait lui-même.
 *
 * Les effectifs sont réécrits en dur, jamais importés de build-referentiel.py :
 * un test qui relit la constante qu'il contrôle ne contrôle rien. Ils viennent de
 * REFERENTIELS.md §3 (règle 5) et §4.3 (invariant 1).
 *
 * Les lectures de fichier sont dans le corps des tests, pas au niveau module : un
 * fichier absent doit faire échouer ces tests, pas empêcher l'import du fichier.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");
const DERIVE = join(RACINE, "data", "derived", "rgaa", "4.1.2");

/** REFERENTIELS.md §4.3, invariant 1. */
const ATTENDU = { thematiques: 13, criteres: 106, tests: 258 };

const SORTIES = ["referentiel.json", "referentiel.sample.json"];

const lire = (nom) => JSON.parse(readFileSync(join(DERIVE, nom), "utf8"));

/** Recompte sur le corpus réel, sans lire `metriques`. */
function compter(ref) {
  const criteres = ref.thematiques.flatMap((t) => t.criteres);
  return {
    thematiques: ref.thematiques.length,
    criteres: criteres.length,
    tests: criteres.reduce((n, c) => n + c.tests.length, 0),
  };
}

test("les deux fichiers dérivés sont présents et lisibles", () => {
  for (const nom of SORTIES) {
    const chemin = join(DERIVE, nom);
    assert.ok(existsSync(chemin), `${nom} absent — lancer « npm run build:referentiel »`);
    assert.equal(typeof lire(nom), "object", `${nom} n'est pas un objet JSON`);
  }
});

test("invariant 1 — 13 thématiques, 106 critères, 258 tests", () => {
  const ref = lire("referentiel.json");
  const m = ref.metriques;

  assert.equal(m.nombreThematiques, ATTENDU.thematiques, "metriques.nombreThematiques");
  assert.equal(m.nombreCriteres, ATTENDU.criteres, "metriques.nombreCriteres");
  assert.equal(m.nombreTests, ATTENDU.tests, "metriques.nombreTests");

  // Le corpus lui-même, pour qu'une métrique déclarée ne puisse pas mentir.
  assert.deepEqual(compter(ref), ATTENDU, "effectifs recomptés sur le corpus");

  const parThematique = Object.values(m.criteresParThematique);
  assert.equal(
    parThematique.reduce((n, x) => n + x, 0),
    ATTENDU.criteres,
    "somme de criteresParThematique",
  );
});

test("invariant 3 — tout `termesGlossaire[]` référence une entrée du glossaire", () => {
  const ref = lire("referentiel.json");
  const termes = new Set(ref.glossaire.map((g) => g.id));

  const inconnus = new Set();
  for (const t of ref.thematiques) {
    for (const c of t.criteres) {
      for (const id of c.termesGlossaire) {
        if (!termes.has(id)) inconnus.add(`${c.id} → ${id}`);
      }
    }
  }

  assert.deepEqual([...inconnus], [], "termesGlossaire hors du glossaire");
});

test("invariant 7 — `ancresExternes` n'absorbe aucune ancre du glossaire", () => {
  const ref = lire("referentiel.json");
  const termes = new Set(ref.glossaire.map((g) => g.id));

  assert.ok(Array.isArray(ref.ancresExternes), "ancresExternes est une liste");
  for (const ancre of ref.ancresExternes) {
    assert.ok(!termes.has(ancre), `${ancre} est une entrée du glossaire, pas une ancre externe`);
  }
});
