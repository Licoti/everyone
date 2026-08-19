/**
 * Contrôle du tableau d'avancement — `docs/suivi/ETAT.md`.
 *
 * Même partition que le manifeste : les cas témoins, sur des chaînes en mémoire,
 * démontrent que la règle mord ; un dernier test porte sur le dépôt réel.
 *
 * Ce que ces tests garantissent : `ETAT.md` ne peut pas diverger des fiches, et
 * une fiche ne peut pas inventer un chantier absent de `ROADMAP.md`.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  composer,
  composerDepuisDepot,
  etatChantier,
  lireChantiersRoadmap,
  lireDependancesRoadmap,
  lireEtat,
  lireFiche,
  lireFiches,
} from "../../scripts/etat.mjs";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");

const ROADMAP_TEMOIN = `# ROADMAP.md

## 1. Principes de découpage

Un lot = un domaine, un livrable, un critère de vérification.

## 2. Lots

### Lot 0 — Socle

**Vérification.** La chaîne d'intégration passe.

### Lot 5 — Configuration d'un audit

#### 5a — Accueil et création

**Vérification.** Un audit créé est persisté.

#### 5b — Échantillon

**Vérification.** Ajouter une URL reste un geste rapide.

### Lot 9 — Accessibilité et stabilisation

## 3. Ordre et dépendances

\`\`\`
0 ─→ 5a ─→ 5b ─→ 9
\`\`\`

Les lots sont séquentiels.

## 4. Hors périmètre V1

### Lot fantôme — ne doit pas être lu
`;

const fiche = (id, etats, critereVerifie = "non") => `# Fiche

**Chantier :** ${id} · **Critère vérifié :** ${critereVerifie}

## Tickets

| # | Ticket | Lire | Règle | État | Remarque |
|---|---|---|---|---|---|
${etats
  .map((etat, i) => `| ${id}-${i + 1} | Un ticket | \`DOMAIN.md\` §1 | la garde §8.0 | ${etat} | |`)
  .join("\n")}

## Remarques

Texte libre.
`;

test("les chantiers viennent de ROADMAP.md §2 — un lot subdivisé est un regroupement", () => {
  assert.deepEqual(lireChantiersRoadmap(ROADMAP_TEMOIN), [
    { id: "0", titre: "Socle" },
    { id: "5a", titre: "Accueil et création" },
    { id: "5b", titre: "Échantillon" },
    { id: "9", titre: "Accessibilité et stabilisation" },
  ]);
});

test("le diagramme de dépendances est recopié de §3, jamais reconstruit", () => {
  assert.equal(lireDependancesRoadmap(ROADMAP_TEMOIN), "0 ─→ 5a ─→ 5b ─→ 9");
});

test("un état de ticket inconnu est refusé", () => {
  assert.throws(() => lireFiche(fiche("0", ["presque fait"]), "temoin.md"), /« presque fait » inconnu/);
});

test("une fiche sans ligne d'en-tête est refusée", () => {
  assert.throws(() => lireFiche("# Fiche\n\n## Tickets\n"), /ligne d'en-tête absente ou mal formée/);
});

test("une fiche est lue : identifiant, critère, tickets", () => {
  const lue = lireFiche(fiche("5a", ["fait", "en cours"], "oui"));
  assert.equal(lue.id, "5a");
  assert.equal(lue.critereVerifie, true);
  assert.deepEqual(
    lue.tickets.map((t) => [t.numero, t.etat, t.lire, t.regle]),
    [
      ["5a-1", "fait", "`DOMAIN.md` §1", "la garde §8.0"],
      ["5a-2", "en cours", "`DOMAIN.md` §1", "la garde §8.0"],
    ],
  );
});

test("un ticket sans colonne « Lire » est refusé", () => {
  // C'est elle qui rend une session par ticket viable : sans elle, exécuter un
  // ticket impose de recharger tout le contexte du lot.
  const sansLire = fiche("0", ["à faire"]).replace("`DOMAIN.md` §1", "");
  assert.throws(() => lireFiche(sansLire, "temoin.md"), /colonne « Lire » vide/);
});

test("un ticket sans colonne « Règle » est refusé", () => {
  // Elle porte ce qu'il faut neutraliser pour éprouver le ticket. « — » dispense,
  // le vide non : un ticket dont personne n'a dit ce qu'il garantit est mal posé.
  const sansRegle = fiche("0", ["à faire"]).replace("la garde §8.0", "");
  assert.throws(() => lireFiche(sansRegle, "temoin.md"), /colonne « Règle » vide/);
});

test("« — » dispense de la mise en défaut, une règle nommée l'exige", () => {
  const [avec] = lireFiche(fiche("0", ["à faire"])).tickets;
  assert.equal(avec.poseUneRegle, true);
  assert.equal(avec.regle, "la garde §8.0");

  const sans = lireFiche(fiche("0", ["à faire"]).replace("la garde §8.0", "—"));
  assert.equal(sans.tickets[0].poseUneRegle, false);
});

test("l'état d'un chantier est dérivé de ses tickets, jamais déclaré", () => {
  const derive = (etats, critere) => etatChantier(lireFiche(fiche("0", etats, critere)));

  assert.equal(etatChantier(null), "à faire", "aucune fiche : le chantier n'est pas découpé");
  assert.equal(derive([]), "à faire", "fiche sans ticket");
  assert.equal(derive(["fait", "à faire"]), "en cours");
  assert.equal(derive(["en cours"]), "en cours");
  assert.equal(derive(["fait", "bloqué"], "oui"), "bloqué", "un blocage prime sur tout le reste");
  assert.equal(derive(["fait", "fait"], "oui"), "fait");
});

test("une fiche dont aucun ticket n'est entamé donne « découpé », pas « à faire »", () => {
  // Le point d'arrêt entre /decoupe, qui exige un arbitrage, et le premier /ticket.
  assert.equal(etatChantier(lireFiche(fiche("0", ["à faire", "à faire"]))), "découpé");
  assert.equal(etatChantier(null), "à faire", "sans fiche, le chantier n'est pas découpé");
});

test("tous les tickets faits ne suffisent pas : sans critère au vert, « à vérifier »", () => {
  // ROADMAP.md §1, principe 5 : aucun lot n'est terminé sans son critère au vert.
  assert.equal(etatChantier(lireFiche(fiche("0", ["fait", "fait"], "non"))), "à vérifier");
});

test("une fiche dont le chantier est inconnu de ROADMAP.md est refusée", () => {
  assert.throws(
    () =>
      composer({
        chantiers: lireChantiersRoadmap(ROADMAP_TEMOIN),
        fiches: [{ fichier: "chantiers/lot-42.md", fiche: lireFiche(fiche("42", ["fait"])) }],
        dependances: lireDependancesRoadmap(ROADMAP_TEMOIN),
      }),
    /chantier « 42 » inconnu/,
  );
});

test("deux fiches pour le même chantier sont refusées", () => {
  assert.throws(
    () =>
      composer({
        chantiers: lireChantiersRoadmap(ROADMAP_TEMOIN),
        fiches: [
          { fichier: "chantiers/a.md", fiche: lireFiche(fiche("0", ["fait"])) },
          { fichier: "chantiers/b.md", fiche: lireFiche(fiche("0", ["fait"])) },
        ],
        dependances: lireDependancesRoadmap(ROADMAP_TEMOIN),
      }),
    /Deux fiches pour le chantier « 0 »/,
  );
});

test("le tableau porte le décompte des tickets et le lien vers la fiche", () => {
  const rendu = composer({
    chantiers: lireChantiersRoadmap(ROADMAP_TEMOIN),
    fiches: [
      { fichier: "chantiers/lot-0-socle.md", fiche: lireFiche(fiche("0", ["fait", "en cours"])) },
    ],
    dependances: lireDependancesRoadmap(ROADMAP_TEMOIN),
  });
  assert.match(rendu, /\| 0 — Socle \| 1\/2 \| en cours \| \[fiche\]\(chantiers\/lot-0-socle\.md\) \|/);
  assert.match(rendu, /\| 5a — Accueil et création \| — \| à faire \| — \|/);
  assert.match(rendu, /\*\*4 chantiers :\*\* 1 en cours · 3 à faire\./);
});

test("le récapitulatif distingue « découpé » de « à faire »", () => {
  const rendu = composer({
    chantiers: lireChantiersRoadmap(ROADMAP_TEMOIN),
    fiches: [{ fichier: "chantiers/lot-0-socle.md", fiche: lireFiche(fiche("0", ["à faire"])) }],
    dependances: lireDependancesRoadmap(ROADMAP_TEMOIN),
  });
  assert.match(rendu, /\*\*4 chantiers :\*\* 1 découpé · 3 à faire\./);
});

test("la composition est déterministe : aucun diff sans modification", () => {
  const entrees = {
    chantiers: lireChantiersRoadmap(ROADMAP_TEMOIN),
    fiches: [{ fichier: "chantiers/lot-0-socle.md", fiche: lireFiche(fiche("0", ["fait"], "oui")) }],
    dependances: lireDependancesRoadmap(ROADMAP_TEMOIN),
  };
  assert.equal(composer(entrees), composer(entrees));
});

test("toutes les fiches du dépôt portent un chantier connu de ROADMAP.md", () => {
  const roadmap = readFileSync(join(RACINE, "docs", "ROADMAP.md"), "utf8");
  const connus = new Set(lireChantiersRoadmap(roadmap).map((c) => c.id));
  // Aucun effectif en dur : le test itère sur ce que le document contient.
  assert.ok(connus.size > 0);
  for (const { fichier, fiche } of lireFiches(RACINE)) {
    assert.ok(connus.has(fiche.id), `${fichier} : chantier « ${fiche.id} » inconnu de ROADMAP.md §2.`);
  }
});

test("docs/suivi/ETAT.md est à jour", () => {
  assert.equal(
    lireEtat(RACINE),
    composerDepuisDepot(RACINE),
    "\ndocs/suivi/ETAT.md ne reflète plus les fiches de docs/suivi/chantiers/." +
      "\nPour le régénérer : npm run etat -- --ecrire",
  );
});
