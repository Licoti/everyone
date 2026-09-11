/**
 * Harnais d'exécution de `scripts/build-referentiel.py` sous test.
 *
 * Extension `.mjs` : hors du glob `tests/**\/*.test.js`, ce fichier n'est jamais
 * exécuté comme une suite de tests — il n'en contient pas.
 *
 * Deux exigences le façonnent :
 *
 * 1. **`python3` absent fait échouer le test, bruyamment** (arbitrage de la
 *    découpe du lot 1). Un test ignoré en silence viderait de sa substance le
 *    critère de vérification du lot, qui exige la démonstration d'un échec du
 *    build sur entrée corrompue.
 * 2. **L'interface du script n'est pas étendue pour les besoins du test.**
 *    `ARCHITECTURE.md` §9.1 ne connaît qu'une invocation, `python3
 *    scripts/build-referentiel.py`, et le script résout sa racine depuis sa
 *    propre position (ticket 1-1). Le harnais reconstruit donc un arbre
 *    temporaire — `<tmp>/scripts/` et `<tmp>/data/source/rgaa/<version>/` — et
 *    y lance le script tel quel. Le dépôt n'est jamais écrit.
 *
 * L'arbre temporaire est supprimé dès le retour : tout ce que le script a
 * produit est donc lu **avant** la suppression et rendu dans le résultat.
 */

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync }
  from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { detecterPython3 } from "../../scripts/python3.mjs";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");
const VERSION = "4.1.2";
const SCRIPT = join(RACINE, "scripts", "build-referentiel.py");
const SOURCE = join(RACINE, "data", "source", "rgaa", VERSION);

/** Les trois fichiers officiels lus par `transformer()`. */
export const CORPUS = ["criteres.json", "glossaire.json", "methodologies.json"];

/** Les deux fichiers écrits par `main()`. */
export const SORTIES = ["referentiel.json", "referentiel.sample.json"];

/** Le corpus dérivé commité, référence des comparaisons. */
export const DERIVE = join(RACINE, "data", "derived", "rgaa", VERSION);

/**
 * Échoue bruyamment si `python3` manque ou est trop ancien — jamais de `skip`.
 * À appeler dans le corps d'un test, pas au niveau module : un interpréteur
 * absent doit faire tomber ces tests, pas empêcher l'import du fichier.
 */
export function exigerPython3() {
  const python = detecterPython3();
  if (!python.ok) {
    throw new Error(
      `${python.message} Les tests d'exécution du script exigent Python 3.10+ ` +
        `(ARCHITECTURE.md §9.1). Ils échouent plutôt que d'être ignorés : le ` +
        `critère de vérification du lot 1 repose sur eux.`,
    );
  }
  return python;
}

/**
 * Exécute le script dans un arbre temporaire, éventuellement corrompu.
 *
 * @param {{ corrompre?: (sources: Record<string, unknown>) => void }} options
 *   `corrompre` reçoit les trois corpus désérialisés et les mute avant écriture.
 * @returns {{ code: number, stdout: string, stderr: string,
 *             deriveExiste: boolean, fichiers: Record<string, string|null> }}
 *   `fichiers` porte le contenu produit pour chaque nom de `SORTIES`, ou `null`
 *   si le script n'est pas allé jusqu'à l'écrire.
 */
export function executerScript({ corrompre } = {}) {
  const python = exigerPython3();
  const tmp = mkdtempSync(join(tmpdir(), "referentiel-"));

  try {
    const scripts = join(tmp, "scripts");
    const source = join(tmp, "data", "source", "rgaa", VERSION);
    mkdirSync(scripts, { recursive: true });
    mkdirSync(source, { recursive: true });

    const copie = join(scripts, "build-referentiel.py");
    cpSync(SCRIPT, copie);

    const sources = Object.fromEntries(
      CORPUS.map((nom) => [nom, JSON.parse(readFileSync(join(SOURCE, nom), "utf8"))]),
    );
    if (corrompre) corrompre(sources);
    for (const nom of CORPUS) {
      writeFileSync(join(source, nom), JSON.stringify(sources[nom]), "utf8");
    }

    const execution = spawnSync(python.commande, [copie], { encoding: "utf8" });
    if (execution.error) throw execution.error;

    const sortie = join(tmp, "data", "derived", "rgaa", VERSION);
    return {
      code: execution.status,
      stdout: execution.stdout,
      stderr: execution.stderr,
      deriveExiste: existsSync(join(tmp, "data", "derived")),
      fichiers: Object.fromEntries(
        SORTIES.map((nom) => {
          const chemin = join(sortie, nom);
          return [nom, existsSync(chemin) ? readFileSync(chemin, "utf8") : null];
        }),
      ),
    };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
