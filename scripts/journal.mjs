/**
 * Index des constats — `docs/JOURNAL.md`.
 *
 * Les constats s'écrivent **en ajout** dans `docs/suivi/journal/lot-N.md`.
 * `docs/JOURNAL.md` en est l'index, régénéré. La règle « une entrée n'est jamais
 * modifiée ni supprimée » n'est pas abandonnée : elle descend d'un cran, sur les
 * fichiers par lot. Rien n'est élagué, rien n'est perdu.
 *
 * Le motif : l'index reste sous 200 lignes quel que soit le volume de constats,
 * là où un fichier unique atteignait 324 lignes pour 22 entrées. Ce plafond est
 * un test. S'il casse, le signal est juste — trop de constats non arbitrés.
 *
 * Le statut `ouvert` est le seul que Claude Code pose ; `traité` et `accepté`
 * relèvent d'un arbitrage humain. Ce script ne change aucun statut, il les lit.
 *
 * Usage : node scripts/journal.mjs [--ecrire]
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { ancre, lignesHorsCode } from "./markdown.mjs";

export const CHEMIN_INDEX = "docs/JOURNAL.md";
export const CHEMIN_CONSTATS = "docs/suivi/journal";
export const PLAFOND_LIGNES = 200;

/** Les six types de `CLAUDE.md`. Aucun autre n'est recevable. */
export const TYPES = ["PIEGE", "CONTOURNEMENT", "DETTE", "INCOHERENCE", "MANQUE", "DESACCORD"];

/** `ouvert` est le seul que Claude Code pose ; les deux autres sont arbitrés. */
export const STATUTS = ["ouvert", "traité", "accepté"];

const SANS_LOT = "hors lot";

// ---------------------------------------------------------------------------
// Lecture des constats
// ---------------------------------------------------------------------------

const TITRE = /^## \[([A-Z]+)\]\s+(.+?)\s*$/;
const META =
  /^\*\*Lot :\*\*\s*(.+?)\s*·\s*\*\*Date :\*\*\s*(.+?)\s*·\s*\*\*Statut :\*\*\s*(\S+)\s*(?:·\s*\*\*Concerne\s+(.+?)\*\*\s*)?$/;

/**
 * Lots visés par une mention `Concerne`, dans l'ordre où elle les cite.
 *
 * La formulation est libre et l'a toujours été : « le lot 1 », « les lots 4 et
 * 6b », « le lot 2, puis 7a ». Les entrées sont en ajout seul — on ne les
 * normalise pas, on lit ce qui est écrit.
 */
export const lotsCites = (mention) => (mention ?? "").match(/\d+[a-z]?/g) ?? [];

/**
 * Constats d'un fichier de `docs/suivi/journal/`.
 *
 * Les blocs de code sont écartés avant analyse : le gabarit d'entrée cité en
 * en-tête contient un `## [TYPE] Titre court` qui n'est pas un constat.
 */
export function lireConstats(source, fichier) {
  const lignes = lignesHorsCode(source);
  const constats = [];

  for (let i = 0; i < lignes.length; i += 1) {
    const titre = TITRE.exec(lignes[i]);
    if (!titre) continue;
    const [, type, intitule] = titre;

    if (!TYPES.includes(type)) {
      throw new Error(
        `${fichier} : « ${intitule} » — type « ${type} » inconnu.\n  Attendu : ${TYPES.join(" · ")}`,
      );
    }

    const suivante = lignes.slice(i + 1).find((l) => l.trim() !== "");
    const meta = suivante ? META.exec(suivante.trim()) : null;
    if (!meta) {
      throw new Error(
        `${fichier} : « ${intitule} » — ligne de métadonnées absente ou mal formée.\n` +
          "  Attendu : **Lot :** N · **Date :** AAAA-MM-JJ · **Statut :** ouvert",
      );
    }

    const [, lot, date, statut, mention] = meta;
    if (!STATUTS.includes(statut)) {
      throw new Error(
        `${fichier} : « ${intitule} » — statut « ${statut} » inconnu.\n` +
          `  Attendu : ${STATUTS.join(" · ")}`,
      );
    }

    constats.push({
      type,
      intitule,
      lot,
      date,
      statut,
      concerne: lotsCites(mention),
      fichier,
      ancre: ancre(`[${type}] ${intitule}`),
    });
  }

  return constats;
}

/**
 * Lot où le constat sera arbitré : le premier que cite `Concerne`, ou `null`.
 *
 * `null` n'est pas un défaut, c'est un fait : **aucun chantier ne fera remonter
 * ce constat.** L'étape 0 de `/decoupe` ne réveille que ce qui vise un lot à
 * venir ; retomber sur le lot de naissance laisserait croire qu'un chantier
 * repassera dessus, alors qu'il est déjà clos. La simulation des 20 chantiers a
 * montré que c'était le cas de la totalité des constats restés ouverts.
 *
 * Un constat qui vise plusieurs lots est classé au plus proche : c'est là qu'il
 * devra être tranché.
 */
export const lotVise = (constat) => constat.concerne[0] ?? null;

/** Constats que rien ne réveillera : ils n'existent que dans le récapitulatif. */
export const SANS_DESTINATION = "sans destination";

/**
 * Rang d'un lot dans l'ordre de `ROADMAP.md` : « 5a » avant « 5b » avant « 6a ».
 * Les constats hors lot ferment la marche.
 */
export function rangDeLot(lot) {
  if (lot === null || lot === SANS_LOT) return [Number.MAX_SAFE_INTEGER, 0];
  const [, chiffre, lettre = ""] = /^(\d+)([a-z]?)/.exec(lot) ?? [, "0", ""];
  return [Number(chiffre), lettre.charCodeAt(0) || 0];
}

// ---------------------------------------------------------------------------
// Composition de l'index
// ---------------------------------------------------------------------------

/**
 * Texte complet de `docs/JOURNAL.md`. Fonction pure et déterministe : aucune
 * date d'exécution, aucun compteur — régénérer sans changement ne produit
 * aucun diff.
 */
export function composerIndex(constats) {
  const ordonnes = [...constats].sort((a, b) => {
    const [ra, la] = rangDeLot(lotVise(a));
    const [rb, lb] = rangDeLot(lotVise(b));
    return (
      ra - rb ||
      la - lb ||
      TYPES.indexOf(a.type) - TYPES.indexOf(b.type) ||
      a.intitule.localeCompare(b.intitule)
    );
  });

  /*
   * Seuls les constats ouverts sont tabulés. Un constat clos reste à jamais
   * dans son fichier de lot — rien n'est perdu — mais il cesse de peser sur le
   * plafond de l'index, qui doit rester la liste de ce qui attend une décision.
   */
  const ouverts = ordonnes.filter((c) => c.statut === "ouvert");
  const clos = ordonnes.filter((c) => c.statut !== "ouvert");

  const lignes = ouverts.map((c) => {
    const cible = `suivi/journal/${c.fichier}#${c.ancre}`;
    const concerne = c.concerne.length
      ? c.concerne.map((lot) => `**${lot}**`).join(", ")
      : `_${SANS_DESTINATION}_`;
    return `| ${c.type} | [${c.intitule}](${cible}) | ${c.lot} | ${concerne} | ${c.statut} |`;
  });

  /* Aucun ouvert : pas de tableau vide à en-tête orphelin — une phrase suffit. */
  const tableau = lignes.length
    ? ["| Type | Constat | Lot | Concerne | Statut |", "|---|---|---|---|---|", ...lignes].join("\n")
    : "**Aucun constat ouvert.**";

  /*
   * Ventilation par lot visé, jamais « le prochain à arbitrer » : ce script ne
   * lit pas ETAT.md et ignore donc quels lots sont faits. Annoncer un prochain
   * lot serait faux dès que le plus petit numéro est déjà livré.
   */
  const ventiler = (liste) => {
    const parLot = new Map();
    for (const c of liste.filter((c) => lotVise(c) !== null)) {
      parLot.set(lotVise(c), (parLot.get(lotVise(c)) ?? 0) + 1);
    }
    return [...parLot.entries()]
      .sort(
        (a, b) => rangDeLot(a[0])[0] - rangDeLot(b[0])[0] || rangDeLot(a[0])[1] - rangDeLot(b[0])[1],
      )
      .map(([lot, n]) => `${lot} (${n})`)
      .join(" · ");
  };

  const orphelins = ouverts.filter((c) => lotVise(c) === null).length;

  /*
   * Un seul bloc, sans ligne vide intercalaire. La ligne « Clos » est un coût
   * fixe payé à la première fermeture : à partir de la deuxième, chaque constat
   * arbitré retire une ligne de l'index.
   */
  const recapitulatif = [
    ventiler(ouverts) ? `Ouverts par lot visé : ${ventiler(ouverts)}.` : "",
    orphelins
      ? `**Sans destination : ${orphelins}** — aucun chantier ne les fera remonter.`
      : "",
    clos.length ? `Clos : ${clos.length}, dans \`suivi/journal/\`.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `# JOURNAL.md — Constats d'implémentation

> **Index généré. Ne pas éditer à la main :** \`npm run journal -- --ecrire\`.
> Les constats s'écrivent **en ajout** dans \`suivi/journal/lot-N.md\`. Une entrée
> n'est jamais modifiée ni supprimée — la règle n'a pas changé de nature, elle
> s'applique désormais aux fichiers par lot.
>
> **Il n'a aucune autorité.** Une entrée ne modifie aucune règle : elle signale un
> point à arbitrer. Les décisions restent dans \`DECISIONS.md\`, les règles dans
> leurs documents respectifs.
>
> \`ouvert\` est le seul statut que Claude Code pose. Le passage à \`traité\` ou
> \`accepté\` relève d'un arbitrage humain.

**${ordonnes.length} constats · ${ouverts.length} ouverts${
    clos.length ? ` · ${clos.length} clos` : ""
  }.**
${recapitulatif ? `\n${recapitulatif}\n` : ""}

---

## Types d'entrée

| Type | Signification | Traitement attendu |
|---|---|---|
| \`PIEGE\` | Comportement correct qui paraît être un bug, ou l'inverse | À reporter dans \`CLAUDE.md\` si récurrent |
| \`CONTOURNEMENT\` | Solution non idéale retenue faute de mieux | À réexaminer |
| \`DETTE\` | Raccourci assumé | À planifier |
| \`INCOHERENCE\` | Deux documents se contredisent | **À corriger dans \`/docs\`** |
| \`MANQUE\` | Information absente de la documentation | **À compléter dans \`/docs\`** |
| \`DESACCORD\` | Décision appliquée mais jugée discutable | À arbitrer, éventuellement nouvel ADR |

\`INCOHERENCE\` et \`MANQUE\` sont les plus importants : ils signalent que la documentation a un
trou, et qu'une interprétation vit désormais dans le code. Les traiter en priorité.

## Format d'une entrée

À ajouter dans \`suivi/journal/lot-N.md\`, jamais ici.

~~~markdown
## [TYPE] Titre court
**Lot :** 6b · **Date :** 2026-08-11 · **Statut :** ouvert

**Constat.** Ce qui a été observé, factuellement.
**Document concerné.** \`SCORING.md\` §7.2, ou « aucun ».
**Ce que j'ai fait.** La décision effectivement prise dans le code.
**Ce qu'il faudrait.** Ce qui résoudrait durablement le point.
~~~

Ajouter \`· **Concerne le lot N**\` quand le constat vise un lot ultérieur.

---

## Constats ouverts

Triés par lot visé. **Concerne** en gras signale un constat né ailleurs et à traiter
sur ce lot — c'est ce qui répond à « qu'est-ce qui attend un arbitrage avant de démarrer ».

Un constat clos n'y figure plus : il reste dans son fichier de lot, définitivement.

${tableau}
`;
}

// ---------------------------------------------------------------------------
// Accès disque
// ---------------------------------------------------------------------------

const lire = (racine, chemin) => readFileSync(join(racine, chemin.split("/").join(sep)), "utf8");

/** Constats du dépôt, fichiers triés : l'ordre du disque n'est pas garanti. */
export function lireTousConstats(racine) {
  let entrees;
  try {
    entrees = readdirSync(join(racine, CHEMIN_CONSTATS.split("/").join(sep)));
  } catch {
    return [];
  }
  return entrees
    .filter((nom) => !nom.startsWith(".") && nom.endsWith(".md"))
    .sort()
    .flatMap((nom) => lireConstats(lire(racine, posix.join(CHEMIN_CONSTATS, nom)), nom));
}

export const composerDepuisDepot = (racine) => composerIndex(lireTousConstats(racine));

export function lireIndex(racine) {
  try {
    return lire(racine, CHEMIN_INDEX);
  } catch {
    return null;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const racine = join(fileURLToPath(new URL(".", import.meta.url)), "..");
  let attendu;
  try {
    attendu = composerDepuisDepot(racine);
  } catch (erreur) {
    console.error(erreur.message);
    process.exit(1);
  }
  const nombre = lireTousConstats(racine).length;
  const lignes = attendu.split("\n").length;

  if (!process.argv.includes("--ecrire")) {
    if (lireIndex(racine) !== attendu) {
      console.error(`${CHEMIN_INDEX} ne reflète plus les constats de ${CHEMIN_CONSTATS}/.`);
      console.error("\nPour le régénérer : npm run journal -- --ecrire");
      process.exit(1);
    }
    if (lignes > PLAFOND_LIGNES) {
      console.error(`${CHEMIN_INDEX} : ${lignes} lignes, plafond ${PLAFOND_LIGNES}.`);
      console.error("\nTrop de constats non arbitrés. Les traiter, pas relever le plafond.");
      process.exit(1);
    }
    console.log(`${CHEMIN_INDEX} à jour — ${nombre} constats, ${lignes} lignes.`);
    process.exit(0);
  }

  writeFileSync(join(racine, CHEMIN_INDEX.split("/").join(sep)), attendu);
  console.log(
    `${relative(process.cwd(), join(racine, CHEMIN_INDEX))} mis à jour — ` +
      `${nombre} constats, ${lignes}/${PLAFOND_LIGNES} lignes.`,
  );
}
