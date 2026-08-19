/**
 * Lecture de Markdown — le strict nécessaire aux générateurs de `docs/suivi/`.
 *
 * Aucune bibliothèque : `ARCHITECTURE.md` §2.2 interdit toute dépendance
 * d'exécution, et `ROADMAP.md` lot 1 rappelle qu'un analyseur généraliste
 * accepterait silencieusement des constructions non prévues. Ici on ne rend
 * rien : on découpe des sections et des tableaux dont on connaît la forme.
 *
 * Rien de ce module ne touche au disque.
 */

/** Une ligne ouvrant ou fermant un bloc de code clôturé. */
const estCloture = (ligne) => /^\s*```/.test(ligne);

/**
 * Lignes de niveau texte : celles hors des blocs de code clôturés.
 *
 * Sans cette précaution, le gabarit d'entrée cité dans `JOURNAL.md` — un
 * `## [TYPE] Titre court` à l'intérieur d'un bloc — serait lu comme une entrée.
 */
export function lignesHorsCode(source) {
  const retenues = [];
  let dansCode = false;
  for (const ligne of source.split("\n")) {
    if (estCloture(ligne)) {
      dansCode = !dansCode;
      continue;
    }
    if (!dansCode) retenues.push(ligne);
  }
  return retenues;
}

/**
 * Corps d'une section `## <titre>`, jusqu'à la section de même niveau suivante.
 * `origine` ne sert qu'à situer l'erreur.
 */
export function section(source, titre, origine) {
  const lignes = source.split("\n");
  const debut = lignes.findIndex((l) => l.trimEnd() === `## ${titre}`);
  if (debut === -1) throw new Error(`${origine} : section « ${titre} » introuvable.`);
  const suite = lignes.slice(debut + 1);
  const fin = suite.findIndex((l) => l.startsWith("## "));
  return (fin === -1 ? suite : suite.slice(0, fin)).join("\n");
}

/** Cellules d'une ligne de tableau, sans les délimiteurs. */
export function cellules(ligne) {
  return ligne
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

/** La ligne `|---|---|` qui sépare l'en-tête du corps. */
export const estSeparateur = (ligne) => /^\|[\s|:-]+\|$/.test(ligne.trim());

/**
 * Lignes de corps d'un tableau Markdown : ce qui suit la ligne de séparation,
 * jusqu'à la première ligne qui n'est plus un tableau.
 */
export function lignesDeTableau(source) {
  const lignes = [];
  let dansTableau = false;
  for (const ligne of source.split("\n")) {
    if (!ligne.trim().startsWith("|")) {
      dansTableau = false;
      continue;
    }
    if (estSeparateur(ligne)) {
      dansTableau = true;
      continue;
    }
    if (dansTableau) lignes.push(ligne);
  }
  return lignes;
}

/**
 * Ancre d'un titre : minuscules, ponctuation retirée, **chaque** espace restant
 * transformé en tiret — GitHub ne les fusionne pas, « a : b » donne « a--b ».
 * Les accents sont conservés, GitHub ne les translittère pas.
 *
 * Au mieux : les rendus Markdown ne s'accordent pas tous sur cette règle. Ce qui
 * est garanti, c'est le lien vers le fichier ; l'ancre n'est qu'un confort, et
 * l'intitulé exact figure dans l'index pour retrouver l'entrée à la recherche.
 */
export function ancre(titre) {
  return titre
    .toLowerCase()
    .replace(/[`*_[\]()<>.,;:!?'"«»§—–≥≤/\\]/g, "")
    .trim()
    .replace(/ /g, "-");
}
