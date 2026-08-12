/**
 * Contrôle de vocabulaire — ADR-7, DOMAIN.md §3.
 *
 * « Score » suggère une mesure de qualité globale, alors qu'un taux de conformité
 * mesure le respect d'une liste de critères. Le terme est banni, ainsi que
 * « note » **au sens d'une notation**.
 *
 * Portée exacte (DOMAIN.md §3, [P]) : « Le contrôle de vocabulaire du lot 0 ne
 * doit donc pas interdire la sous-chaîne, mais les seuls emplois de notation. »
 * `Page.notes`, `notesTechniques[]` et « Notes techniques » restent légitimes et
 * attendus.
 *
 * Périmètre : le code — src/, scripts/, tests/, index.html. Pas docs/ : les
 * documents citent les termes pour les proscrire, et ils sont protégés par le
 * manifeste, donc incorrigibles. Voir JOURNAL.md.
 */

import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");

const RACINES_ANALYSEES = ["src", "scripts", "tests", "index.html"];
const EXTENSIONS = [".js", ".mjs", ".css", ".html", ".py"];

/** Ce fichier cite nécessairement les termes proscrits : il s'exclut. */
const EXCLUS = ["tests/architecture/vocabulaire.test.js"];

const TERMES_PROSCRITS = [
  { motif: /\bscor(?:es?|ing)\b/gi, remplacement: "taux de conformité" },
  { motif: /\bnotation\b/gi, remplacement: "taux de conformité" },
  { motif: /\bnoter\b/gi, remplacement: "statuer, consigner" },
  { motif: /\bnoteGlobale\b/gi, remplacement: "tauxGlobal" },
];

/**
 * Citer un document par son nom n'est pas employer le terme qu'il contient.
 * `SCORING.md` est une source de vérité, protégée par le manifeste et donc non
 * renommable, et CLAUDE.md impose de citer le document qui fonde une décision.
 * Ces citations sont neutralisées avant analyse, en préservant les positions.
 */
const CITATIONS = [/SCORING\.md/g];

const neutraliserCitations = (source) =>
  CITATIONS.reduce((texte, motif) => texte.replace(motif, (m) => " ".repeat(m.length)), source);

const ligneDe = (source, index) => source.slice(0, index).split("\n").length;

/**
 * Sépare les mots d'un identifiant composé, sans quoi `scoreGlobal` et
 * `SCORE_GLOBAL` échapperaient aux limites de mot. La transformation n'insère que
 * des espaces et ne retire aucun saut de ligne : les numéros de ligne restent justes.
 */
const separerMots = (source) => source.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2");

/**
 * Analyse — fonction pure. `fichiers` : [{ chemin, source }].
 *
 * Chaque source est examinée telle quelle **et** identifiants décomposés. La
 * première passe attrape `noteGlobale`, que la seconde disloquerait ; la seconde
 * attrape `calculerNotation`, que la première manquerait. Aucune ne signale
 * `annotation`, qui est un autre mot.
 */
export function analyser(fichiers) {
  const infractions = [];
  const vues = new Set();
  for (const { chemin, source: brut } of fichiers) {
    if (EXCLUS.includes(chemin)) continue;
    const source = neutraliserCitations(brut);
    for (const variante of [source, separerMots(source)]) {
      for (const { motif, remplacement } of TERMES_PROSCRITS) {
        motif.lastIndex = 0;
        let trouve;
        while ((trouve = motif.exec(variante)) !== null) {
          const ligne = ligneDe(variante, trouve.index);
          const cle = `${chemin}:${ligne}:${trouve[0].toLowerCase()}`;
          if (vues.has(cle)) continue;
          vues.add(cle);
          infractions.push({ chemin, ligne, terme: trouve[0], remplacement });
        }
      }
    }
  }
  return infractions.sort((a, b) => a.chemin.localeCompare(b.chemin) || a.ligne - b.ligne);
}

function lireFichiers(racine, relatif) {
  const absolu = join(racine, relatif.split("/").join(sep));
  let infos;
  try {
    infos = statSync(absolu);
  } catch {
    return [];
  }
  if (infos.isFile()) {
    return EXTENSIONS.some((e) => relatif.endsWith(e))
      ? [{ chemin: relatif, source: readFileSync(absolu, "utf8") }]
      : [];
  }
  const fichiers = [];
  for (const entree of readdirSync(absolu, { withFileTypes: true })) {
    if (entree.name.startsWith(".")) continue;
    fichiers.push(...lireFichiers(racine, `${relatif}/${entree.name}`));
  }
  return fichiers;
}

const decrire = (infractions) =>
  infractions
    .map((i) => `  ${i.chemin}:${i.ligne} — « ${i.terme} » → employer « ${i.remplacement} »`)
    .join("\n");

test("aucun terme proscrit dans le code", () => {
  const infractions = analyser(RACINES_ANALYSEES.flatMap((r) => lireFichiers(RACINE, r)));
  assert.equal(infractions.length, 0, `\n${decrire(infractions)}`);
});

test("« score » est refusé, quelle que soit la casse ou la composition", () => {
  const infractions = analyser([
    {
      chemin: "ui/ecrans/rapport.js",
      source: [
        "const scoreGlobal = 0;",
        "export { Score };",
        "function calculerScore() {}",
        "const SCORE_MOYEN = 1;",
        "// scoring maison",
      ].join("\n"),
    },
  ]);
  assert.deepEqual(
    infractions.map((i) => [i.ligne, i.terme.toLowerCase()]),
    [
      [1, "score"],
      [2, "score"],
      [3, "score"],
      [4, "score"],
      [5, "scoring"],
    ],
  );
});

test("les emplois de notation sont refusés, y compris composés", () => {
  const infractions = analyser([
    {
      chemin: "app/actions.js",
      source: [
        "// noter le critère",
        "const noteGlobale = 1;",
        "const n = notation;",
        "function calculerNotation() {}",
      ].join("\n"),
    },
  ]);
  assert.deepEqual(
    infractions.map((i) => [i.ligne, i.terme.toLowerCase()]),
    [
      [1, "noter"],
      [2, "noteglobale"],
      [3, "notation"],
      [4, "notation"],
    ],
  );
});

test("citer un document par son nom n'est pas un emploi proscrit", () => {
  const infractions = analyser([
    {
      chemin: "domain/conformite.js",
      source: "// Ordre des gardes : SCORING.md §8.0, jamais réordonné.\nexport const x = 1;\n",
    },
  ]);
  assert.deepEqual(infractions, []);
});

test("les emplois documentaires de « note » restent légitimes", () => {
  const infractions = analyser([
    {
      chemin: "storage/audits.js",
      source: [
        "const page = { notes: null };",
        "const critere = { notesTechniques: [] };",
        'const titre = "Notes techniques";',
        "// Les notes de l'auditeur ne sont pas des annotations calculées.",
      ].join("\n"),
    },
  ]);
  assert.deepEqual(infractions, []);
});
