/**
 * Enveloppe de scripts/build-referentiel.py — ARCHITECTURE.md §9.1, ADR-34.
 *
 * L'outillage est mixte et assumé : le script de transformation est en Python,
 * l'application et les tests sont en Node sans dépendance. `data/derived/**` étant
 * commité, Python n'est requis **ni** par Netlify, **ni** par l'intégration
 * continue : seulement par le développeur qui régénère le corpus.
 *
 * D'où cette enveloppe : elle échoue avec un message explicite si Python est
 * absent ou trop ancien, plutôt qu'avec « command not found ».
 */

import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION_MINIMALE = [3, 10];
const SCRIPT = join(fileURLToPath(new URL(".", import.meta.url)), "build-referentiel.py");

function echouer(message) {
  console.error(`ÉCHEC : ${message}\n`);
  console.error("Python 3.10+ est requis pour régénérer le corpus du référentiel.");
  console.error("Il n'est nécessaire ni au déploiement, ni aux tests, ni à l'application.");
  console.error("Voir README.md et ARCHITECTURE.md §9.1.");
  process.exit(1);
}

const version = spawnSync("python3", ["--version"], { encoding: "utf8" });

if (version.error || version.status !== 0) {
  echouer("python3 est introuvable.");
}

const trouve = `${version.stdout}${version.stderr}`.match(/(\d+)\.(\d+)\.?(\d+)?/);
if (!trouve) {
  echouer(`version de Python illisible : ${`${version.stdout}${version.stderr}`.trim()}`);
}

const [majeure, mineure] = [Number(trouve[1]), Number(trouve[2])];
const [majeureMin, mineureMin] = VERSION_MINIMALE;
if (majeure < majeureMin || (majeure === majeureMin && mineure < mineureMin)) {
  echouer(`Python ${majeure}.${mineure} détecté, ${majeureMin}.${mineureMin} minimum attendu.`);
}

const execution = spawnSync("python3", [SCRIPT], { stdio: "inherit" });
process.exit(execution.status ?? 1);
