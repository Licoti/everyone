/**
 * Convertisseur Markdown → HTML — ARCHITECTURE.md §5.2.
 *
 * Le convertisseur est **restreint et strict** : il ne gère que le sous-ensemble
 * réellement employé par le corpus — liens vers le glossaire, code en ligne,
 * gras, listes ordonnées et non ordonnées — et **échoue sur toute autre syntaxe**
 * plutôt que de l'ignorer (`REFERENTIELS.md` §10 : aucune bibliothèque Markdown).
 *
 * **L'ordre des passes est le cœur de ce fichier.** §5.2 le fixe :
 *
 * 1. extraction des liens `[texte](cible)` ;
 * 2. code en ligne, y compris dans un libellé de lien ;
 * 3. échappement de `<`, `>` et `&` dans le texte restant ;
 * 4. aucun lien créé à l'intérieur d'un `<code>` ;
 * 5. liste blanche sur le HTML produit — **ticket 1-4**, hors de ce fichier.
 *
 * Échapper avant d'extraire le code en ligne — inverser 2 et 3 — n'arrête pas le
 * build : il produit `&amp;lt;script&amp;gt;`, soit `&lt;script&gt;` affiché en
 * clair aux 586 endroits que §5.2 dénombre. Les tests d'échappement du code en
 * ligne ci-dessous sont les seuls à tomber sur cette inversion ; c'est ce qui les
 * rend utiles.
 *
 * Les appels au harnais sont dans le corps des tests, jamais au niveau module :
 * un `python3` absent doit faire tomber ces tests, pas empêcher l'import.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { DERIVE, convertir } from "./harnais.mjs";

/** ARCHITECTURE.md §5.2 : occurrences de `<` intérieures à un code en ligne. */
const OCCURRENCES_DE_CHEVRON_EN_CODE = 586;

const lireDerive = (nom) => JSON.parse(readFileSync(join(DERIVE, nom), "utf8"));

/** Convertit un fragment et échoue si le convertisseur l'a refusé. */
function html(texte, mode = "inline") {
  const [resultat] = convertir([{ texte, mode }]);
  assert.equal(resultat.erreur, undefined, `refus inattendu : ${resultat.erreur}`);
  return resultat.html;
}

/** Convertit un fragment et échoue si le convertisseur l'a accepté. */
function refus(texte, mode = "inline") {
  const [resultat] = convertir([{ texte, mode }]);
  assert.equal(resultat.html, undefined, `accepté alors qu'attendu refusé : ${resultat.html}`);
  return resultat.erreur;
}

/** Tous les champs de contenu issus du Markdown, hors glossaire. */
function champsDeContenu(ref) {
  const champs = [];
  for (const thematique of ref.thematiques) {
    for (const critere of thematique.criteres) {
      champs.push([`${critere.id}.intitule`, critere.intitule]);
      for (const t of critere.tests) {
        champs.push([`${t.id}.enonce`, t.enonce]);
        t.conditions.forEach((x, i) => champs.push([`${t.id}.condition${i + 1}`, x]));
        champs.push([`${t.id}.methodologie`, t.methodologie]);
      }
      for (const bloc of [...critere.casParticuliers, ...critere.notesTechniques]) {
        if (bloc.type === "paragraphe") champs.push([bloc.id, bloc.texte]);
        else bloc.items.forEach((x, i) => champs.push([`${bloc.id}.${i + 1}`, x]));
      }
    }
  }
  return champs;
}

const compter = (texte, motif) => (texte.match(motif) ?? []).length;

// --- Passe 2 puis passe 3 : le code en ligne est échappé une fois ----------

test("un nom de balise cité en code produit un `<code>` échappé une seule fois", () => {
  assert.equal(
    html("un élément `<img>` ou `<canvas>`"),
    "un élément <code>&lt;img&gt;</code> ou <code>&lt;canvas&gt;</code>",
  );
});

test("l'échappement n'est jamais double : aucun `&amp;lt;` produit", () => {
  // Le fragment n'est pas pris au hasard. `<script>` a la forme d'une balise :
  // la passe 3 le laisserait traverser même inversée, et le test ne prouverait
  // rien. `<!DOCTYPE html>` n'en a pas la forme — c'est le cas réel du critère
  // 8.1 — et il est échappé deux fois dès que l'échappement précède
  // l'extraction du code en ligne.
  const produit = html("la balise DOCTYPE (par exemple `<!DOCTYPE html>`) & le reste");
  assert.equal(
    produit,
    "la balise DOCTYPE (par exemple <code>&lt;!DOCTYPE html&gt;</code>) &amp; le reste",
  );
  assert.ok(!produit.includes("&amp;lt;"), "échappement appliqué deux fois");
});

test("le corpus dérivé porte les 586 chevrons de code en ligne, échappés une fois", () => {
  const champs = champsDeContenu(lireDerive("referentiel.json"));

  const doubles = champs.filter(([, valeur]) => valeur.includes("&amp;lt;"));
  assert.deepEqual(doubles.map(([ou]) => ou), [], "échappement double : passes 2 et 3 inversées");

  const chevrons = champs
    .flatMap(([, valeur]) => [...valeur.matchAll(/<code>(.*?)<\/code>/gs)])
    .reduce((total, m) => total + compter(m[1], /&lt;/g), 0);
  assert.equal(
    chevrons,
    OCCURRENCES_DE_CHEVRON_EN_CODE,
    "chevrons échappés à l'intérieur d'un <code> (ARCHITECTURE.md §5.2)",
  );
});

// --- Passe 1 : les liens, et la passe 2 à l'intérieur d'un libellé ---------

test("un lien Markdown vers le glossaire devient un `<a>` d'ancre interne", () => {
  assert.equal(
    html("des [images porteuses d’information](#image-porteuse-d-information) ;"),
    'des <a href="#image-porteuse-d-information">images porteuses d’information</a> ;',
  );
});

test("le code en ligne est converti jusque dans un libellé de lien", () => {
  // Les deux seuls cas du corpus, cités mot pour mot par ARCHITECTURE.md §5.2.
  assert.equal(
    html("[liste des valeurs possibles pour l’attribut `autocomplete`](#ancre)"),
    '<a href="#ancre">liste des valeurs possibles pour l’attribut <code>autocomplete</code></a>',
  );
});

// --- Passe 4 : aucun lien créé à l'intérieur d'un `<code>` ----------------

test("un lien écrit dans un code en ligne reste du texte : aucun `<a>` dans un `<code>`", () => {
  const produit = html("la forme `[texte](#ancre)` est un exemple");
  assert.equal(produit, "la forme <code>[texte](#ancre)</code> est un exemple");
  assert.ok(!produit.includes("<a "), "lien créé à l'intérieur d'un <code>");
});

// --- Passe 3 : échappement du texte restant, HTML brut préservé ------------

test("les chevrons et esperluettes hors code sont échappés", () => {
  assert.equal(html('l’étiquette "A>B" & la suivante'), 'l’étiquette "A&gt;B" &amp; la suivante');
});

test("le HTML brut traverse le convertisseur intact", () => {
  // §5.2 : « Le HTML brut rencontré dans un champ Markdown n'est pas une syntaxe
  // inattendue : il est remis à l'assainisseur, qui seul décide de son sort. »
  assert.equal(
    html('une valeur de type <span lang="en">“scope”</span>.'),
    'une valeur de type <span lang="en">“scope”</span>.',
  );
});

test("le gras Markdown devient `<strong>`", () => {
  assert.equal(html("**le test est validé**"), "<strong>le test est validé</strong>");
});

// --- Strict : toute autre syntaxe fait échouer le build --------------------

test("toute syntaxe hors du sous-ensemble employé est refusée", () => {
  const refusees = [
    ["# Titre", "bloc"],
    ["> citation", "bloc"],
    ["```\ncode\n```", "bloc"],
    ["| a | b |", "bloc"],
    ["* puce", "bloc"],
    ["+ puce", "bloc"],
    ["---", "bloc"],
    ["  ligne décalée", "bloc"],
    ["1. étape\n    - puce sur-indentée", "bloc"],
    ["![alternative](image.png)", "inline"],
    ["~~barré~~", "inline"],
    ["_emphase_", "inline"],
    ["*emphase*", "inline"],
    ["code `non fermé", "inline"],
    ["un [crochet] sans cible", "inline"],
    ["un **gras non fermé", "inline"],
    ["mono-ligne\navec un saut", "inline"],
  ];

  const acceptees = convertir(refusees.map(([texte, mode]) => ({ texte, mode })))
    .map((resultat, i) => (resultat.erreur ? null : refusees[i][0]))
    .filter((x) => x !== null);

  assert.deepEqual(acceptees, [], "syntaxes acceptées alors qu'elles doivent faire échouer");
});

// --- Blocs : listes ordonnées, listes à puces, paragraphes ----------------

test("une méthodologie devient une liste ordonnée, puces imbriquées dans leur étape", () => {
  assert.equal(
    html("1. Retrouver les éléments ;\n2. Vérifier que :\n   - Soit A ;\n   - Soit B.\n3. Fin.", "bloc"),
    "<ol><li>Retrouver les éléments ;</li>" +
      "<li>Vérifier que :<ul><li>Soit A ;</li><li>Soit B.</li></ul></li>" +
      "<li>Fin.</li></ol>",
  );
});

test("une puce de troisième niveau s'imbrique dans la puce qui la précède", () => {
  assert.equal(
    html("1. Vérifier que :\n   - Soit A, au moyen :\n     - Soit de X ;\n     - Soit de Y.", "bloc"),
    "<ol><li>Vérifier que :<ul><li>Soit A, au moyen :" +
      "<ul><li>Soit de X ;</li><li>Soit de Y.</li></ul></li></ul></li></ol>",
  );
});

test("un paragraphe ferme la liste ordonnée ; les puces qui le suivent sont une liste sœur", () => {
  assert.equal(
    html("1. Étape unique.\n\nLe critère est non applicable si :\n\n- Cas A ;\n- Cas B.", "bloc"),
    "<ol><li>Étape unique.</li></ol>" +
      "<p>Le critère est non applicable si :</p>" +
      "<ul><li>Cas A ;</li><li>Cas B.</li></ul>",
  );
});

test("une liste à puces non indentée entre deux étapes s'imbrique dans l'étape ouverte", () => {
  // Arbitrage du ticket 1-3, verrouillé par le contrôle de numérotation
  // ci-dessous : en lecture littérale de l'indentation, l'étape 3 rouvrirait un
  // `<ol>` et s'afficherait « 1. » — un contenu normatif altéré en silence.
  assert.equal(
    html("1. Retrouver ;\n2. Vérifier que :\n\n- À l’activation ;\n- Au survol.\n\n3. Fin.", "bloc"),
    "<ol><li>Retrouver ;</li>" +
      "<li>Vérifier que :<ul><li>À l’activation ;</li><li>Au survol.</li></ul></li>" +
      "<li>Fin.</li></ol>",
  );
});

test("une numérotation de liste ordonnée non séquentielle fait échouer le build", () => {
  assert.match(refus("1. Première ;\n3. Troisième.", "bloc"), /[Nn]um/);
  assert.match(refus("2. Deuxième ;\n3. Troisième.", "bloc"), /[Nn]um/);
});

test("deux lignes de texte consécutives forment un seul paragraphe", () => {
  assert.equal(html("Première ligne.\nSeconde ligne.", "bloc"), "<p>Première ligne.\nSeconde ligne.</p>");
});

test("la méthodologie 10.14.2 du corpus dérivé porte une seule liste de trois étapes", () => {
  const ref = lireDerive("referentiel.json");
  const critere = ref.thematiques
    .flatMap((t) => t.criteres)
    .find((c) => c.id === "10.14");
  const methodologie = critere.tests.find((t) => t.id === "10.14.2").methodologie;

  assert.equal(compter(methodologie, /<ol>/g), 1, "une seule liste ordonnée");
  const sansSousListes = methodologie.replace(/<ul>.*?<\/ul>/gs, "");
  assert.equal(compter(sansSousListes, /<li>/g), 3, "trois étapes de premier niveau");
});

// --- Le corpus dérivé ne porte plus de Markdown ---------------------------

test("aucun champ de contenu du corpus dérivé ne porte encore de syntaxe Markdown", () => {
  const restes = [];
  for (const [ou, valeur] of champsDeContenu(lireDerive("referentiel.json"))) {
    if (valeur.includes("`")) restes.push(`${ou} : délimiteur de code en ligne`);
    if (/\]\(#/.test(valeur)) restes.push(`${ou} : lien Markdown`);
    if (valeur.includes("**")) restes.push(`${ou} : gras Markdown`);
    if (/^\s*(\d+\.|-)\s/m.test(valeur)) restes.push(`${ou} : marqueur de liste`);
  }
  assert.deepEqual(restes, [], "Markdown non converti");
});

// --- `glossaire.json` ne passe pas par le convertisseur --------------------

test("le convertisseur refuse une définition de glossaire, que le corpus dérivé porte pourtant", () => {
  // §5.2 : « glossaire.json, déjà en HTML, ne passe pas par le convertisseur :
  // il va directement à l'assainissement. » La définition de « Contraste » porte
  // la formule `0,2126 * R`, dont l'astérisque isolé fait échouer le
  // convertisseur : la voir intacte dans le corpus dérivé établit le contournement.
  const definition = lireDerive("referentiel.json").glossaire.find(
    (g) => g.id === "contraste",
  ).definition;

  assert.ok(definition.includes("0,2126 * R"), "la formule de luminosité est intacte");
  assert.match(refus(definition), /emphase/, "le convertisseur bute sur l’astérisque isolé");
});

test("les entités du glossaire dérivé ne sont pas ré-échappées", () => {
  const source = JSON.parse(
    readFileSync(join(DERIVE, "..", "..", "..", "source", "rgaa", "4.1.2", "glossaire.json"), "utf8"),
  );
  const attendu = source.glossary.reduce((n, e) => n + compter(e.body, /&(lt|gt|quot);/g), 0);
  const produit = lireDerive("referentiel.json").glossaire.reduce(
    (n, g) => n + compter(g.definition, /&(lt|gt|quot);/g),
    0,
  );

  assert.ok(attendu > 0, "la source porte bien des entités HTML");
  assert.equal(produit, attendu, "entités du glossaire altérées par une conversion");
});
