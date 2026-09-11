/**
 * Détection de l'interpréteur Python — ARCHITECTURE.md §9.1.
 *
 * Le seuil de version y est énoncé une seule fois (« Build du référentiel :
 * Python 3.10+ ») : il est repris ici et nulle part ailleurs, pour que
 * `npm run build:referentiel` et les tests qui exécutent le script échouent
 * sur le même critère et avec le même message.
 *
 * Ce module ne décide pas de la suite : il constate. L'enveloppe de build en
 * fait un `process.exit(1)` documenté, le harnais de test en fait une
 * exception — jamais un test ignoré en silence.
 */

import { spawnSync } from "node:child_process";

export const VERSION_MINIMALE = [3, 10];
export const COMMANDE = "python3";

/**
 * @returns {{ ok: true, commande: string, version: [number, number] }
 *          | { ok: false, message: string }}
 */
export function detecterPython3() {
  const version = spawnSync(COMMANDE, ["--version"], { encoding: "utf8" });

  if (version.error || version.status !== 0) {
    return { ok: false, message: `${COMMANDE} est introuvable.` };
  }

  const brut = `${version.stdout}${version.stderr}`;
  const trouve = brut.match(/(\d+)\.(\d+)\.?(\d+)?/);
  if (!trouve) {
    return { ok: false, message: `version de Python illisible : ${brut.trim()}` };
  }

  const [majeure, mineure] = [Number(trouve[1]), Number(trouve[2])];
  const [majeureMin, mineureMin] = VERSION_MINIMALE;
  if (majeure < majeureMin || (majeure === majeureMin && mineure < mineureMin)) {
    return {
      ok: false,
      message:
        `Python ${majeure}.${mineure} détecté, ` +
        `${majeureMin}.${mineureMin} minimum attendu.`,
    };
  }

  return { ok: true, commande: COMMANDE, version: [majeure, mineure] };
}
