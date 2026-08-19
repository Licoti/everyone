/**
 * Manifeste des fichiers protégés — ROADMAP.md, lot 0.
 *
 * Le manifeste ne rend pas la modification d'un fichier protégé impossible :
 * il la rend impossible **en silence**. Mettre à jour le manifeste est un acte
 * délibéré, visible dans le diff.
 *
 * Périmètre (CLAUDE.md, « Fichiers protégés ») :
 *   - CLAUDE.md
 *   - docs/*.md, sauf JOURNAL.md que Claude Code écrit en ajout
 *   - data/source/** — fichiers officiels DINUM, verbatim
 *
 * data/derived/** en est volontairement absent : il est régénéré, et y inscrire
 * des sommes de contrôle les viderait de leur sens. Son intégrité est garantie
 * par le schéma opposable de REFERENTIELS.md §4.3, vérifié au chargement (ADR-37).
 *
 * Usage : node tests/architecture/manifeste.mjs --ecrire
 */

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const CHEMIN_MANIFESTE = "tests/architecture/manifeste.json";
export const ALGORITHME = "sha256";

/** Un fichier caché n'est jamais protégé (.DS_Store, .gitkeep…). */
const estCache = (nom) => nom.startsWith(".");

/**
 * Le périmètre est déclaré, jamais deviné : trois règles explicites.
 * Une quatrième source de vérité ajoutée dans docs/ entre automatiquement
 * dans le périmètre ; c'est voulu.
 *
 * La règle docs/ n'est pas récursive, et c'est également voulu : docs/suivi/
 * — ETAT.md et les fiches chantier — change à chaque ticket clos. Le protéger
 * imposerait de régénérer ce manifeste à chaque fois, ce qui banaliserait le
 * geste et viderait le dispositif de son sens. Cette exclusion est testée.
 */
const PERIMETRE = [
  { type: "fichier", chemin: "CLAUDE.md" },
  { type: "repertoire", chemin: "docs", recursif: false, extension: ".md", sauf: ["JOURNAL.md"] },
  { type: "repertoire", chemin: "data/source", recursif: true },
];

function listerRepertoire(racine, relatif, recursif) {
  const absolu = join(racine, relatif);
  let entrees;
  try {
    entrees = readdirSync(absolu, { withFileTypes: true });
  } catch {
    return [];
  }
  const trouves = [];
  for (const entree of entrees) {
    if (estCache(entree.name)) continue;
    const chemin = posix.join(relatif, entree.name);
    if (entree.isDirectory()) {
      if (recursif) trouves.push(...listerRepertoire(racine, chemin, true));
    } else if (entree.isFile()) {
      trouves.push(chemin);
    }
  }
  return trouves;
}

/** Chemins protégés présents sur le disque, triés, séparateurs POSIX. */
export function listerFichiersProteges(racine) {
  const chemins = new Set();
  for (const regle of PERIMETRE) {
    if (regle.type === "fichier") {
      try {
        if (statSync(join(racine, regle.chemin)).isFile()) chemins.add(regle.chemin);
      } catch {
        /* absent : l'écart sera relevé à la comparaison */
      }
      continue;
    }
    for (const chemin of listerRepertoire(racine, regle.chemin, regle.recursif)) {
      const nom = chemin.slice(chemin.lastIndexOf("/") + 1);
      if (regle.extension && !nom.endsWith(regle.extension)) continue;
      if (regle.sauf?.includes(nom)) continue;
      chemins.add(chemin);
    }
  }
  return [...chemins].sort();
}

export function sommeDeControle(cheminAbsolu) {
  return createHash(ALGORITHME).update(readFileSync(cheminAbsolu)).digest("hex");
}

/** { chemin relatif → somme } pour l'état réel du dépôt. */
export function calculerSommes(racine) {
  const sommes = {};
  for (const chemin of listerFichiersProteges(racine)) {
    sommes[chemin] = sommeDeControle(join(racine, chemin.split("/").join(sep)));
  }
  return sommes;
}

/**
 * Comparaison — fonction pure, sans accès au disque.
 * Trois natures d'écart, jamais agrégées : une modification, une disparition et
 * un ajout n'appellent pas la même réaction.
 */
export function comparer(sommesReelles, manifeste) {
  const attendues = manifeste?.fichiers ?? {};
  const ecarts = [];
  for (const [chemin, somme] of Object.entries(attendues)) {
    if (!(chemin in sommesReelles)) ecarts.push({ type: "MANQUANT", chemin });
    else if (sommesReelles[chemin] !== somme) {
      ecarts.push({ type: "MODIFIE", chemin, attendue: somme, obtenue: sommesReelles[chemin] });
    }
  }
  for (const chemin of Object.keys(sommesReelles)) {
    if (!(chemin in attendues)) ecarts.push({ type: "NON_LISTE", chemin });
  }
  ecarts.sort((a, b) => a.chemin.localeCompare(b.chemin));
  return { conforme: ecarts.length === 0, ecarts };
}

export function lireManifeste(racine) {
  return JSON.parse(readFileSync(join(racine, CHEMIN_MANIFESTE), "utf8"));
}

/** Clés triées, aucun horodatage : régénérer sans modification ne produit aucun diff. */
export function serialiser(sommes) {
  const fichiers = {};
  for (const chemin of Object.keys(sommes).sort()) fichiers[chemin] = sommes[chemin];
  return `${JSON.stringify({ algorithme: ALGORITHME, fichiers }, null, 2)}\n`;
}

export function decrireEcarts(ecarts) {
  const libelles = {
    MODIFIE: "modifié depuis la dernière mise à jour du manifeste",
    MANQUANT: "listé au manifeste mais absent du dépôt",
    NON_LISTE: "présent dans le périmètre protégé mais absent du manifeste",
  };
  return ecarts.map((e) => `  ${e.chemin} — ${libelles[e.type]}`).join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const racine = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");
  const sommes = calculerSommes(racine);
  if (!process.argv.includes("--ecrire")) {
    const resultat = comparer(sommes, lireManifeste(racine));
    if (resultat.conforme) {
      console.log(`Manifeste conforme — ${Object.keys(sommes).length} fichiers protégés.`);
      process.exit(0);
    }
    console.error(`Écart avec le manifeste :\n${decrireEcarts(resultat.ecarts)}`);
    console.error("\nSi la modification est délibérée : npm run manifeste:maj");
    process.exit(1);
  }
  writeFileSync(join(racine, CHEMIN_MANIFESTE), serialiser(sommes));
  const relatif = relative(process.cwd(), join(racine, CHEMIN_MANIFESTE));
  console.log(`${relatif} mis à jour — ${Object.keys(sommes).length} fichiers protégés.`);
  for (const chemin of Object.keys(sommes).sort()) console.log(`  ${chemin}`);
}
