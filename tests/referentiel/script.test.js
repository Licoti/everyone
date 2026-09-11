/**
 * Exécution du script de build sous test — invariant 7 (REFERENTIELS.md §4.3).
 *
 * « Reclasser silencieusement toute ancre non résolue en "externe" ferait passer
 * une ancre mal orthographiée pour un lien légitime. La liste des ancres externes
 * attendues est déclarée dans le script ; toute ancre non résolue qui n'y figure
 * pas fait échouer le build. »
 *
 * Sur le corpus 4.1.2 la garde ne change **aucune** sortie : l'unique ancre non
 * résolue est celle que §4.1 déclare (`#table-descriptions-techniques`). Elle
 * n'est donc falsifiable que sur une entrée volontairement corrompue — d'où le
 * harnais, qui rejoue le script dans un arbre temporaire.
 *
 * Les appels au harnais sont dans le corps des tests, jamais au niveau module :
 * un `python3` absent doit faire tomber ces tests, pas empêcher l'import.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { DERIVE, SORTIES, executerScript } from "./harnais.mjs";

/** REFERENTIELS.md §4.1 : l'unique ancre pointant hors du glossaire. */
const ANCRE_EXTERNE = "table-descriptions-techniques";

/** Ancre absente du glossaire et de la liste déclarée. */
const ANCRE_INCONNUE = "ancre-de-test-inexistante";

test("le corpus intact produit un build en succès", () => {
  const { code, stderr, fichiers } = executerScript();

  assert.equal(code, 0, `le script a échoué sur le corpus intact :\n${stderr}`);
  for (const nom of SORTIES) {
    assert.notEqual(fichiers[nom], null, `${nom} n'a pas été écrit`);
  }
});

test("la garde ne change aucune sortie sur le corpus 4.1.2", () => {
  const { code, stderr, fichiers } = executerScript();
  assert.equal(code, 0, stderr);

  for (const nom of SORTIES) {
    assert.equal(
      fichiers[nom],
      readFileSync(join(DERIVE, nom), "utf8"),
      `${nom} produit diffère du fichier commité — régénérer « npm run build:referentiel »`,
    );
  }

  const ref = JSON.parse(fichiers["referentiel.json"]);
  assert.deepEqual(ref.ancresExternes, [ANCRE_EXTERNE], "ancresExternes");
});

test("une ancre non résolue non déclarée fait échouer le build", () => {
  // Le titre d'un critère porte une ancre qui ne résout ni vers le glossaire ni
  // vers la liste déclarée. Les effectifs 13 / 106 / 258 restent justes : aucun
  // autre contrôle d'intégrité ne peut attraper cette corruption.
  const { code, stderr, deriveExiste, fichiers } = executerScript({
    corrompre: (sources) => {
      const critere = sources["criteres.json"].topics[0].criteria[0].criterium;
      critere.title += ` [x](#${ANCRE_INCONNUE})`;
    },
  });

  assert.notEqual(code, 0, `le build a réussi malgré l'ancre ${ANCRE_INCONNUE} :\n${stderr}`);
  assert.match(stderr, /ECHEC/, "message d'échec sur stderr");
  assert.match(stderr, new RegExp(ANCRE_INCONNUE), "l'ancre fautive est nommée");

  // Un build qui échoue n'écrit rien : le contrôle précède l'écriture.
  assert.equal(deriveExiste, false, "data/derived/ créé malgré l'échec");
  for (const nom of SORTIES) {
    assert.equal(fichiers[nom], null, `${nom} écrit malgré l'échec`);
  }
});
