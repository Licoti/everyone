/**
 * Enveloppe de scripts/build-referentiel.py — ARCHITECTURE.md §9.1, ADR-34.
 *
 * L'outillage est mixte et assumé : le script de transformation est en Python,
 * l'application et les tests sont en Node sans dépendance. `data/derived/**` étant
 * commité, Python n'est requis **ni** par Netlify, **ni** par l'intégration
 * continue : seulement par le développeur qui régénère le corpus.
 *
 * D'où cette enveloppe : elle échoue avec un message explicite si Python est
 * absent ou trop ancien, plutôt qu'avec « command not found ». La détection
 * elle-même vit dans `scripts/python3.mjs`, partagée avec le harnais de test.
 */

import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { detecterPython3 } from "./python3.mjs";

const SCRIPT = join(fileURLToPath(new URL(".", import.meta.url)), "build-referentiel.py");

function echouer(message) {
  console.error(`ÉCHEC : ${message}\n`);
  console.error("Python 3.10+ est requis pour régénérer le corpus du référentiel.");
  console.error("Il n'est nécessaire ni au déploiement, ni aux tests, ni à l'application.");
  console.error("Voir README.md et ARCHITECTURE.md §9.1.");
  process.exit(1);
}

const python = detecterPython3();
if (!python.ok) {
  echouer(python.message);
}

const execution = spawnSync(python.commande, [SCRIPT], { stdio: "inherit" });
process.exit(execution.status ?? 1);
