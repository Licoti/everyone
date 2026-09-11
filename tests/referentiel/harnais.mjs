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

/**
 * Pilote d'appel direct du convertisseur — ARCHITECTURE.md §5.2.
 *
 * Le build complet ne permet d'éprouver le convertisseur que par ce que le
 * corpus officiel contient déjà. Les passes se constatent sur des fragments
 * choisis : ce pilote importe `build-referentiel.py` comme module et applique
 * `convertir_inline` / `convertir_bloc` aux fragments reçus.
 *
 * L'interface du script n'est pas étendue pour autant : le pilote vit ici, dans
 * un fichier temporaire supprimé au retour, et le script reste invocable comme
 * `ARCHITECTURE.md` §9.1 le décrit. Il est lu depuis le dépôt, jamais copié :
 * rien n'est écrit dans `data/`.
 */
const PILOTE = `import importlib.util
import json
import sys

specification = importlib.util.spec_from_file_location("build_referentiel", sys.argv[1])
module = importlib.util.module_from_spec(specification)
specification.loader.exec_module(module)

resultats = []
for entree in json.loads(sys.stdin.read()):
    convertir = getattr(module, "convertir_" + entree["mode"])
    try:
        resultats.append({"html": convertir(entree["texte"], entree["ou"])})
    except module.ErreurTransformation as erreur:
        resultats.append({"erreur": str(erreur)})

sys.stdout.write(json.dumps(resultats, ensure_ascii=False))
`;

/**
 * Applique le convertisseur à des fragments, en une seule exécution.
 *
 * @param {Array<{ texte: string, mode?: "inline"|"bloc", ou?: string }>} entrees
 * @returns {Array<{ html: string } | { erreur: string }>} un résultat par entrée,
 *   dans l'ordre : `html` si la conversion aboutit, `erreur` si le convertisseur
 *   a refusé le fragment.
 */
export function convertir(entrees) {
  const python = exigerPython3();
  const tmp = mkdtempSync(join(tmpdir(), "conversion-"));

  try {
    const pilote = join(tmp, "pilote.py");
    writeFileSync(pilote, PILOTE, "utf8");

    const execution = spawnSync(python.commande, [pilote, SCRIPT], {
      input: JSON.stringify(
        entrees.map((e) => ({ mode: "inline", ou: "fragment de test", ...e })),
      ),
      encoding: "utf8",
    });
    if (execution.error) throw execution.error;
    if (execution.status !== 0) {
      throw new Error(`le pilote de conversion a échoué :\n${execution.stderr}`);
    }

    return JSON.parse(execution.stdout);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
