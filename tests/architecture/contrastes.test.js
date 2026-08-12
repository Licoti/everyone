/**
 * Contrôle automatisé des contrastes — DESIGN_SYSTEM.md §2.2, lot 4.
 *
 * Le contrôle recalcule **toutes** les lignes du tableau de DESIGN_SYSTEM.md §2.2
 * depuis les jetons CSS et les compare à leurs seuils. Il itère sur le tableau :
 * aucun effectif n'est codé en dur, sans quoi il redeviendrait faux à la première
 * paire ajoutée.
 *
 * Les jetons n'existent pas encore — ils sont livrés par le lot 4
 * (src/ui/styles/). Le contrôle est donc déclaré ici, et non implémenté : la
 * commande `npm run test:contrast` existe (CLAUDE.md), et ne rend aucun vert
 * qu'elle n'aurait pas mérité.
 */

import test from "node:test";

test("les contrastes sont recalculés depuis les jetons et comparés à leurs seuils", {
  todo: "Lot 4 — socle d'interface : exige src/ui/styles/ et les jetons de DESIGN_SYSTEM.md §2.1",
});
