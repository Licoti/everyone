/**
 * Tableau d'avancement — `docs/suivi/ETAT.md`.
 *
 * Trois sources, aucune saisie :
 *   - la **liste** des chantiers vient de `ROADMAP.md` §2, jamais d'ici ;
 *   - l'**ordre des dépendances** vient de `ROADMAP.md` §3, recopié verbatim ;
 *   - l'**état** vient des fiches de `docs/suivi/chantiers/`.
 *
 * Un chantier = un lot de `ROADMAP.md`, ou l'un de ses sous-lots quand il en a.
 * Un lot subdivisé est un regroupement, pas un chantier : c'est le sous-lot qui
 * porte le critère de vérification, donc l'avancement.
 *
 * L'état d'un chantier n'est jamais déclaré, il est dérivé de ses tickets. Un
 * chantier dont tous les tickets sont faits n'est pas « fait » tant que son
 * critère de vérification n'est pas au vert — `ROADMAP.md` §1, principe 5.
 *
 * `docs/suivi/` échappe au manifeste des fichiers protégés : la règle `docs` de
 * `tests/architecture/manifeste.mjs` n'est pas récursive. C'est délibéré et
 * testé — le suivi change à chaque ticket, le protéger n'aurait aucun sens.
 *
 * Usage : node scripts/etat.mjs [--ecrire]
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { cellules, lignesDeTableau, section } from "./markdown.mjs";

export const CHEMIN_ETAT = "docs/suivi/ETAT.md";
export const CHEMIN_CHANTIERS = "docs/suivi/chantiers";
export const CHEMIN_ROADMAP = "docs/ROADMAP.md";

/** États d'un ticket. Toute autre valeur est une erreur de saisie, pas un état. */
export const ETATS_TICKET = ["à faire", "en cours", "fait", "bloqué"];

/**
 * États dérivés d'un chantier, dans l'ordre du récapitulatif.
 *
 * `découpé` sépare « pas encore de fiche » de « fiche écrite, rien d'entamé » :
 * c'est le point d'arrêt entre la découpe, qui exige un arbitrage, et le premier
 * ticket. Les confondre masquerait qu'un chantier attend une validation.
 */
export const ETATS_CHANTIER = ["fait", "à vérifier", "en cours", "bloqué", "découpé", "à faire"];

const ABSENT = "—";

/**
 * Chantiers de `ROADMAP.md` §2, dans l'ordre du document.
 *
 * `### Lot 2 — Moteur de conformité` ouvre un lot ; `#### 5a — Échantillon` un
 * sous-lot. Le lot n'est retenu comme chantier que s'il n'a reçu aucun sous-lot.
 */
export function lireChantiersRoadmap(source) {
  const chantiers = [];
  let courant = null;
  for (const ligne of section(source, "2. Lots", CHEMIN_ROADMAP).split("\n")) {
    const lot = /^### Lot (\d+) — (.+?)\s*$/.exec(ligne);
    if (lot) {
      courant = { id: lot[1], titre: lot[2], sousLots: 0 };
      chantiers.push(courant);
      continue;
    }
    const sousLot = /^#### (\d+[a-z]) — (.+?)\s*$/.exec(ligne);
    if (sousLot) {
      if (!courant) throw new Error(`${CHEMIN_ROADMAP} : sous-lot ${sousLot[1]} sans lot parent.`);
      courant.sousLots += 1;
      chantiers.push({ id: sousLot[1], titre: sousLot[2], sousLots: 0 });
    }
  }
  return chantiers
    .filter((c) => c.sousLots === 0)
    .map(({ id, titre }) => ({ id, titre }));
}

/** Le diagramme de dépendances de §3, recopié tel quel — jamais reconstruit. */
export function lireDependancesRoadmap(source) {
  const bloc = /```\n([\s\S]*?)```/.exec(
    section(source, "3. Ordre et dépendances", CHEMIN_ROADMAP),
  );
  if (!bloc) throw new Error(`${CHEMIN_ROADMAP} §3 : diagramme de dépendances introuvable.`);
  return bloc[1].replace(/\n+$/, "");
}

// ---------------------------------------------------------------------------
// Lecture d'une fiche chantier
// ---------------------------------------------------------------------------

/**
 * Fiche chantier → { id, critereVerifie, tickets }.
 *
 * La colonne `Lire` de chaque ticket porte les sections dont il dépend. C'est
 * elle qui rend une session par ticket viable : sans elle, exécuter un ticket
 * imposerait de recharger tout le contexte du lot.
 *
 * La colonne `Règle` porte **ce qu'il faut neutraliser** pour éprouver le
 * ticket, ou `—` s'il n'en pose aucune. Un ticket qui doit dire ce qu'il
 * neutralise est un ticket dont on a déjà réfléchi à ce qu'il garantit.
 *
 * `chemin` n'entre pas dans le résultat : il ne sert qu'à situer une erreur.
 */
export function lireFiche(source, chemin = CHEMIN_CHANTIERS) {
  const entete = /\*\*Chantier :\*\*\s*([^\s·]+)\s*·\s*\*\*Critère vérifié :\*\*\s*(oui|non)\b/.exec(
    source,
  );
  if (!entete) {
    throw new Error(
      `${chemin} : ligne d'en-tête absente ou mal formée.\n` +
        "  Attendu : **Chantier :** <id> · **Critère vérifié :** oui|non",
    );
  }

  const tickets = [];
  for (const ligne of lignesDeTableau(section(source, "Tickets", chemin))) {
    const [numero, libelle, lire, regle, etat, remarque = ""] = cellules(ligne);
    if (!ETATS_TICKET.includes(etat)) {
      throw new Error(
        `${chemin} : ticket ${numero || "?"} — état « ${etat ?? ""} » inconnu.\n` +
          `  Colonnes attendues : # | Ticket | Lire | Règle | État | Remarque\n` +
          `  États attendus : ${ETATS_TICKET.join(" · ")}`,
      );
    }
    if (!lire) {
      throw new Error(
        `${chemin} : ticket ${numero || "?"} — colonne « Lire » vide.\n` +
          "  Un ticket nomme les sections dont il dépend, sinon il faut recharger tout le lot.",
      );
    }
    if (!regle) {
      throw new Error(
        `${chemin} : ticket ${numero || "?"} — colonne « Règle » vide.\n` +
          "  Ce qu'il faut neutraliser pour éprouver le ticket, ou « — » s'il n'en pose aucune.",
      );
    }
    tickets.push({ numero, libelle, lire, regle, etat, remarque, poseUneRegle: regle !== ABSENT });
  }

  return { id: entete[1], critereVerifie: entete[2] === "oui", tickets };
}

/**
 * État dérivé d'un chantier. `fiche` vaut `null` quand aucune fiche n'existe :
 * un chantier non encore découpé est à faire, ce n'est pas une anomalie.
 */
export function etatChantier(fiche) {
  if (!fiche || fiche.tickets.length === 0) return "à faire";
  const etats = fiche.tickets.map((t) => t.etat);
  if (etats.includes("bloqué")) return "bloqué";
  if (etats.every((e) => e === "fait")) return fiche.critereVerifie ? "fait" : "à vérifier";
  if (etats.some((e) => e === "fait" || e === "en cours")) return "en cours";
  return "découpé"; // fiche écrite, aucun ticket entamé
}

// ---------------------------------------------------------------------------
// Composition d'ETAT.md
// ---------------------------------------------------------------------------

/**
 * Texte complet d'`ETAT.md`. Fonction pure et déterministe : régénérer sans
 * modification ne produit aucun diff — aucune date, aucun compteur d'exécution.
 *
 * `fiches` : [{ fichier, fiche }], `fichier` relatif à `docs/suivi/`.
 */
export function composer({ chantiers, fiches, dependances }) {
  const parId = new Map();
  for (const { fichier, fiche } of fiches) {
    if (!chantiers.some((c) => c.id === fiche.id)) {
      throw new Error(
        `docs/suivi/${fichier} : chantier « ${fiche.id} » inconnu de ${CHEMIN_ROADMAP} §2.`,
      );
    }
    if (parId.has(fiche.id)) {
      throw new Error(
        `Deux fiches pour le chantier « ${fiche.id} » : ` +
          `${parId.get(fiche.id).fichier} et ${fichier}.`,
      );
    }
    parId.set(fiche.id, { fichier, fiche });
  }

  const lignes = [];
  const comptes = new Map(ETATS_CHANTIER.map((e) => [e, 0]));

  for (const chantier of chantiers) {
    const entree = parId.get(chantier.id);
    const fiche = entree?.fiche ?? null;
    const etat = etatChantier(fiche);
    comptes.set(etat, comptes.get(etat) + 1);
    const tickets = fiche?.tickets.length
      ? `${fiche.tickets.filter((t) => t.etat === "fait").length}/${fiche.tickets.length}`
      : ABSENT;
    const lien = entree ? `[fiche](${entree.fichier})` : ABSENT;
    lignes.push(`| ${chantier.id} — ${chantier.titre} | ${tickets} | ${etat} | ${lien} |`);
  }

  const recapitulatif = ETATS_CHANTIER.filter((e) => comptes.get(e) > 0)
    .map((e) => `${comptes.get(e)} ${e}`)
    .join(" · ");

  return `# ETAT.md — Avancement

> **Fichier généré. Ne pas éditer à la main :** \`npm run etat -- --ecrire\`.
> La liste des chantiers vient de \`ROADMAP.md\` §2, leur état des fiches de
> \`chantiers/\`. Ce fichier n'a aucune autorité : il montre, il ne décide pas.

Un chantier est un lot de \`ROADMAP.md\`, ou l'un de ses sous-lots quand il en a.
Son état est dérivé de ses tickets, jamais saisi.

- **découpé** — la fiche existe, aucun ticket n'est entamé. Prêt pour \`/ticket\`.
- **à vérifier** — tous les tickets sont faits, mais le critère de vérification du
  lot n'a pas encore été constaté au vert. \`ROADMAP.md\` §1, principe 5 : du code
  écrit ne vaut pas un lot livré.

**${chantiers.length} chantiers :** ${recapitulatif}.

| Chantier | Tickets | État | Fiche |
|---|---|---|---|
${lignes.join("\n")}

## Ordre et dépendances

Recopié de \`ROADMAP.md\` §3.

\`\`\`
${dependances}
\`\`\`

Les lots 3 et 4 sont indépendants. Tous les autres sont séquentiels.
`;
}

// ---------------------------------------------------------------------------
// Accès disque
// ---------------------------------------------------------------------------

const lire = (racine, chemin) => readFileSync(join(racine, chemin.split("/").join(sep)), "utf8");

/** Fiches présentes, triées par nom : l'ordre du disque n'est pas garanti. */
export function lireFiches(racine) {
  let entrees;
  try {
    entrees = readdirSync(join(racine, CHEMIN_CHANTIERS.split("/").join(sep)));
  } catch {
    return [];
  }
  return entrees
    .filter((nom) => !nom.startsWith(".") && nom.endsWith(".md"))
    .sort()
    .map((nom) => {
      const chemin = posix.join(CHEMIN_CHANTIERS, nom);
      return { fichier: posix.join("chantiers", nom), fiche: lireFiche(lire(racine, chemin), chemin) };
    });
}

/** Texte attendu d'`ETAT.md` pour l'état réel du dépôt. */
export function composerDepuisDepot(racine) {
  const roadmap = lire(racine, CHEMIN_ROADMAP);
  return composer({
    chantiers: lireChantiersRoadmap(roadmap),
    fiches: lireFiches(racine),
    dependances: lireDependancesRoadmap(roadmap),
  });
}

export function lireEtat(racine) {
  try {
    return lire(racine, CHEMIN_ETAT);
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
  const nombre = (attendu.match(/^\| \S+ — /gm) ?? []).length;

  if (!process.argv.includes("--ecrire")) {
    if (lireEtat(racine) === attendu) {
      console.log(`${CHEMIN_ETAT} à jour — ${nombre} chantiers.`);
      process.exit(0);
    }
    console.error(`${CHEMIN_ETAT} ne reflète plus les fiches de ${CHEMIN_CHANTIERS}/.`);
    console.error("\nPour le régénérer : npm run etat -- --ecrire");
    process.exit(1);
  }

  writeFileSync(join(racine, CHEMIN_ETAT.split("/").join(sep)), attendu);
  console.log(`${relative(process.cwd(), join(racine, CHEMIN_ETAT))} mis à jour — ${nombre} chantiers.`);
}
