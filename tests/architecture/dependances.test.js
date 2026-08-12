/**
 * Contrôle du sens des dépendances — ARCHITECTURE.md §3.
 *
 *   ui/      rendu, événements, ARIA
 *   app/     état, actions, rendu
 *   storage/ IndexedDB, export, import
 *   domain/  moteur pur — AUCUN import
 *
 * Les dépendances vont vers le bas. `domain/` n'importe rien : ni DOM, ni
 * stockage, ni état applicatif, ni module d'une couche supérieure.
 *
 * S'y ajoute la vérification d'ARCHITECTURE.md §2.2 : aucune dépendance
 * d'exécution. Tout import est relatif ; un spécificateur nu — y compris
 * `node:` — est refusé, l'application s'exécutant dans un navigateur.
 *
 * Sur un dépôt sans code applicatif, ces tests passent à vide. Les cas témoins
 * ci-dessous démontrent que la règle mord.
 */

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, posix, sep } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SRC = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..", "src");

const COUCHES = { domain: 0, storage: 1, app: 2, ui: 3 };
const RACINE_SRC = 4; // main.js et assimilés : point d'entrée, au-dessus de tout

const GLOBALES_INTERDITES_DANS_DOMAIN = [
  "document",
  "window",
  "globalThis",
  "navigator",
  "indexedDB",
  "localStorage",
  "sessionStorage",
  "fetch",
];

const IMPORTS = [
  /\bimport\s+[^;'"]*?\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bexport\s+[^;'"]*?\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

/**
 * Neutralise les commentaires — et, sur demande, le contenu des chaînes — en
 * préservant les sauts de ligne et la longueur, donc les numéros de ligne.
 *
 * Sans cela, un commentaire citant « voir le document SCORING.md » déclencherait
 * l'interdiction de `document`, et un exemple d'import en commentaire serait
 * analysé comme un vrai import. Les chaînes, elles, ne sont neutralisées que
 * pour la recherche de globales : les spécificateurs d'import en sont faits.
 */
export function neutraliser(source, { chaines = false } = {}) {
  let sortie = "";
  let etat = "code";
  let delimiteur = "";
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    const suivant = source[i + 1];
    if (etat === "code") {
      if (c === "/" && suivant === "/") {
        etat = "ligne";
        sortie += "  ";
        i += 1;
      } else if (c === "/" && suivant === "*") {
        etat = "bloc";
        sortie += "  ";
        i += 1;
      } else if (c === "'" || c === '"' || c === "`") {
        etat = "chaine";
        delimiteur = c;
        sortie += c;
      } else {
        sortie += c;
      }
      continue;
    }
    if (etat === "ligne") {
      if (c === "\n") {
        etat = "code";
        sortie += "\n";
      } else sortie += " ";
      continue;
    }
    if (etat === "bloc") {
      if (c === "*" && suivant === "/") {
        etat = "code";
        sortie += "  ";
        i += 1;
      } else sortie += c === "\n" ? "\n" : " ";
      continue;
    }
    // chaîne
    if (c === "\\") {
      sortie += chaines ? "  " : source.slice(i, i + 2);
      i += 1;
      continue;
    }
    if (c === delimiteur) {
      etat = "code";
      sortie += c;
      continue;
    }
    if (!chaines) sortie += c;
    else sortie += c === "\n" ? "\n" : " ";
  }
  return sortie;
}

const ligneDe = (source, index) => source.slice(0, index).split("\n").length;

function normaliser(chemin) {
  const segments = [];
  for (const segment of chemin.split("/")) {
    if (segment === "." || segment === "") continue;
    if (segment === "..") segments.pop();
    else segments.push(segment);
  }
  return segments.join("/");
}

function coucheDe(cheminRelatif) {
  const [premier] = cheminRelatif.split("/");
  if (premier.includes(".")) return RACINE_SRC;
  return premier in COUCHES ? COUCHES[premier] : null;
}

/**
 * Analyse — fonction pure. `fichiers` : [{ chemin, source }], chemins relatifs à src/.
 */
export function analyser(fichiers) {
  const infractions = [];
  for (const { chemin, source } of fichiers) {
    const couche = coucheDe(chemin);
    if (couche === null) {
      infractions.push({ chemin, ligne: 1, type: "COUCHE_INCONNUE", detail: chemin.split("/")[0] });
      continue;
    }
    const code = neutraliser(source);

    for (const motif of IMPORTS) {
      motif.lastIndex = 0;
      let trouve;
      while ((trouve = motif.exec(code)) !== null) {
        const specificateur = trouve[1];
        const ligne = ligneDe(code, trouve.index);
        if (!specificateur.startsWith(".")) {
          infractions.push({ chemin, ligne, type: "SPECIFICATEUR_NU", detail: specificateur });
          continue;
        }
        const cible = normaliser(posix.join(posix.dirname(chemin), specificateur));
        const coucheCible = coucheDe(cible);
        if (cible === "" || coucheCible === null) {
          infractions.push({ chemin, ligne, type: "HORS_SRC", detail: specificateur });
          continue;
        }
        if (coucheCible > couche) {
          infractions.push({ chemin, ligne, type: "IMPORT_REMONTANT", detail: specificateur });
        }
      }
    }

    if (couche === COUCHES.domain) {
      const codeSansChaines = neutraliser(source, { chaines: true });
      for (const globale of GLOBALES_INTERDITES_DANS_DOMAIN) {
        const motif = new RegExp(`\\b${globale}\\b`, "g");
        let trouve;
        while ((trouve = motif.exec(codeSansChaines)) !== null) {
          infractions.push({
            chemin,
            ligne: ligneDe(code, trouve.index),
            type: "GLOBALE_INTERDITE",
            detail: globale,
          });
        }
      }
    }
  }
  return infractions.sort((a, b) => a.chemin.localeCompare(b.chemin) || a.ligne - b.ligne);
}

function lireSources(racine, relatif = "") {
  const absolu = relatif ? join(racine, relatif.split("/").join(sep)) : racine;
  let entrees;
  try {
    entrees = readdirSync(absolu, { withFileTypes: true });
  } catch {
    return [];
  }
  const fichiers = [];
  for (const entree of entrees) {
    if (entree.name.startsWith(".")) continue;
    const chemin = relatif ? `${relatif}/${entree.name}` : entree.name;
    if (entree.isDirectory()) fichiers.push(...lireSources(racine, chemin));
    else if (entree.name.endsWith(".js")) {
      fichiers.push({ chemin, source: readFileSync(join(racine, chemin.split("/").join(sep)), "utf8") });
    }
  }
  return fichiers;
}

const decrire = (infractions) =>
  infractions.map((i) => `  src/${i.chemin}:${i.ligne} — ${i.type} (${i.detail})`).join("\n");

test("aucun import ne remonte la pile dans src/", () => {
  const infractions = analyser(lireSources(SRC));
  assert.equal(infractions.length, 0, `\n${decrire(infractions)}`);
});

test("un import de domain/ vers une couche supérieure est refusé", () => {
  const infractions = analyser([
    { chemin: "domain/conformite.js", source: "import { db } from '../storage/db.js';\n" },
  ]);
  assert.deepEqual(
    infractions.map((i) => i.type),
    ["IMPORT_REMONTANT"],
  );
});

test("un import de storage/ vers app/ est refusé", () => {
  const infractions = analyser([
    { chemin: "storage/audits.js", source: "import { etat } from '../app/etat.js';\n" },
  ]);
  assert.deepEqual(
    infractions.map((i) => i.type),
    ["IMPORT_REMONTANT"],
  );
});

test("les imports descendants et intra-couche sont autorisés", () => {
  const infractions = analyser([
    { chemin: "ui/ecrans/rapport.js", source: "import { taux } from '../../domain/conformite.js';\n" },
    { chemin: "app/actions.js", source: "import { db } from '../storage/db.js';\n" },
    { chemin: "domain/conformite.js", source: "import { agreger } from './agregation.js';\n" },
    { chemin: "main.js", source: "import { demarrer } from './app/etat.js';\n" },
  ]);
  assert.deepEqual(infractions, []);
});

test("un spécificateur nu est refusé — aucune dépendance d'exécution", () => {
  const infractions = analyser([
    { chemin: "app/rendu.js", source: "import morphdom from 'morphdom';\n" },
    { chemin: "storage/db.js", source: "import { readFile } from 'node:fs';\n" },
  ]);
  assert.deepEqual(
    infractions.map((i) => i.type),
    ["SPECIFICATEUR_NU", "SPECIFICATEUR_NU"],
  );
});

test("un import sortant de src/ est refusé", () => {
  const infractions = analyser([
    { chemin: "domain/statuts.js", source: "import x from '../../data/derived/rgaa/4.1.2/referentiel.json';\n" },
  ]);
  assert.deepEqual(
    infractions.map((i) => i.type),
    ["HORS_SRC"],
  );
});

test("le DOM et le stockage sont interdits dans domain/", () => {
  const infractions = analyser([
    { chemin: "domain/conformite.js", source: "const n = document.querySelectorAll('li').length;\n" },
    { chemin: "domain/agregation.js", source: "localStorage.setItem('x', '1');\n" },
  ]);
  assert.deepEqual(
    infractions.map((i) => [i.type, i.detail]),
    [
      ["GLOBALE_INTERDITE", "localStorage"],
      ["GLOBALE_INTERDITE", "document"],
    ],
  );
});

test("un commentaire citant un document ne déclenche pas l'interdiction", () => {
  const infractions = analyser([
    {
      chemin: "domain/conformite.js",
      source:
        "// Le document SCORING.md §8.0 fixe l'ordre des gardes.\n" +
        "/* Voir aussi le document DOMAIN.md §7.2. */\n" +
        "export const SEUIL = 0.5;\n",
    },
  ]);
  assert.deepEqual(infractions, []);
});

test("un import en commentaire n'est pas analysé", () => {
  const infractions = analyser([
    { chemin: "domain/statuts.js", source: "// import { db } from '../storage/db.js';\n" },
  ]);
  assert.deepEqual(infractions, []);
});

test("un répertoire inconnu sous src/ est refusé", () => {
  const infractions = analyser([{ chemin: "utils/divers.js", source: "export const x = 1;\n" }]);
  assert.deepEqual(
    infractions.map((i) => i.type),
    ["COUCHE_INCONNUE"],
  );
});
