/**
 * Contrôle des fichiers protégés — ROADMAP.md, lot 0.
 *
 * Vérification demandée par le lot : « Modifier une ligne d'un document de /docs
 * fait échouer npm test — à démontrer. »
 *
 * La démonstration se fait sur une arborescence temporaire, jamais sur le dépôt :
 * altérer un fichier protégé pour prouver que l'altération est détectée serait
 * exactement ce que le manifeste est censé empêcher de faire par inadvertance.
 */

import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  calculerSommes,
  comparer,
  listerFichiersProteges,
  lireManifeste,
  serialiser,
} from "./manifeste.mjs";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");

/** Arborescence minimale reproduisant le périmètre protégé. */
function arborescenceTemoin() {
  const racine = mkdtempSync(join(tmpdir(), "manifeste-"));
  mkdirSync(join(racine, "docs", "suivi"), { recursive: true });
  mkdirSync(join(racine, "data", "source", "rgaa", "4.1.2"), { recursive: true });
  writeFileSync(join(racine, "CLAUDE.md"), "# Instructions\n");
  writeFileSync(join(racine, "docs", "DOMAIN.md"), "# Modèle de domaine\n");
  writeFileSync(join(racine, "docs", "JOURNAL.md"), "# Journal\n");
  writeFileSync(join(racine, "docs", "notes.txt"), "hors périmètre\n");
  writeFileSync(join(racine, "docs", ".DS_Store"), "\0\0\0");
  writeFileSync(join(racine, "docs", "suivi", "ETAT.md"), "# Avancement\n");
  writeFileSync(join(racine, "data", "source", "rgaa", "4.1.2", "criteres.json"), "{}\n");
  return racine;
}

test("le périmètre couvre CLAUDE.md, docs/*.md et data/source/**", () => {
  const racine = arborescenceTemoin();
  try {
    assert.deepEqual(listerFichiersProteges(racine), [
      "CLAUDE.md",
      "data/source/rgaa/4.1.2/criteres.json",
      "docs/DOMAIN.md",
    ]);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("docs/suivi/ est exclu — la règle docs/ n'est pas récursive", () => {
  // ETAT.md et les fiches chantier changent à chaque ticket clos : les protéger
  // imposerait de régénérer le manifeste à chaque fois, et banaliserait le geste.
  const racine = arborescenceTemoin();
  try {
    assert.ok(!listerFichiersProteges(racine).includes("docs/suivi/ETAT.md"));
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("JOURNAL.md est exclu — Claude Code l'écrit en ajout", () => {
  const racine = arborescenceTemoin();
  try {
    assert.ok(!listerFichiersProteges(racine).includes("docs/JOURNAL.md"));
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("modifier une ligne d'un document de docs/ produit un écart", () => {
  const racine = arborescenceTemoin();
  try {
    const manifeste = JSON.parse(serialiser(calculerSommes(racine)));
    assert.equal(comparer(calculerSommes(racine), manifeste).conforme, true);

    // Une seule ligne modifiée, dans un seul document.
    writeFileSync(join(racine, "docs", "DOMAIN.md"), "# Modele de domaine\n");

    const resultat = comparer(calculerSommes(racine), manifeste);
    assert.equal(resultat.conforme, false);
    assert.deepEqual(
      resultat.ecarts.map((e) => [e.type, e.chemin]),
      [["MODIFIE", "docs/DOMAIN.md"]],
    );
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("supprimer un fichier protégé produit un écart", () => {
  const racine = arborescenceTemoin();
  try {
    const manifeste = JSON.parse(serialiser(calculerSommes(racine)));
    rmSync(join(racine, "docs", "DOMAIN.md"));
    const resultat = comparer(calculerSommes(racine), manifeste);
    assert.deepEqual(
      resultat.ecarts.map((e) => [e.type, e.chemin]),
      [["MANQUANT", "docs/DOMAIN.md"]],
    );
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("ajouter un fichier dans le périmètre produit un écart", () => {
  const racine = arborescenceTemoin();
  try {
    const manifeste = JSON.parse(serialiser(calculerSommes(racine)));
    writeFileSync(join(racine, "data", "source", "rgaa", "4.1.2", "glossaire.json"), "{}\n");
    const resultat = comparer(calculerSommes(racine), manifeste);
    assert.deepEqual(
      resultat.ecarts.map((e) => [e.type, e.chemin]),
      [["NON_LISTE", "data/source/rgaa/4.1.2/glossaire.json"]],
    );
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("la sérialisation est déterministe : aucun diff sans modification", () => {
  const racine = arborescenceTemoin();
  try {
    assert.equal(serialiser(calculerSommes(racine)), serialiser(calculerSommes(racine)));
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("le dépôt est conforme à son manifeste", () => {
  const resultat = comparer(calculerSommes(RACINE), lireManifeste(RACINE));
  assert.equal(
    resultat.conforme,
    true,
    `Écart avec le manifeste :\n${resultat.ecarts
      .map((e) => `  ${e.type} ${e.chemin}`)
      .join("\n")}\n\nSi la modification est délibérée : npm run manifeste:maj`,
  );
});
