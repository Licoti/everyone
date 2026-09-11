#!/usr/bin/env python3
"""
Transformation du RGAA officiel vers les donnees derivees de l'application.

Entree  : data/source/rgaa/<version>/{criteres,glossaire,methodologies}.json
          (fichiers officiels DISIC, committes verbatim, jamais modifies)
Sortie  : data/derived/rgaa/<version>/referentiel.json
          data/derived/rgaa/<version>/referentiel.sample.json

Le script est deterministe et echoue bruyamment sur toute donnee inattendue.
Voir REFERENTIELS.md §3.
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

VERSION = "4.1.2"
SOURCE = "https://github.com/DISIC/accessibilite.numerique.gouv.fr/tree/main/RGAA"
LICENCE = "Licence Ouverte 2.0 (Etalab)"

ATTENDU_THEMATIQUES = 13
ATTENDU_CRITERES = 106
ATTENDU_TESTS = 258

# Criteres du jeu reduit destine a la conception (REFERENTIELS.md §9)
ECHANTILLON = ["2.1", "1.1", "1.3", "3.2", "4.1", "7.1"]

# Ancres pointant hors du glossaire : liens vers le site officiel (REFERENTIELS.md §4.1).
# Enumeration explicite, jamais alimentee par defaut — invariant 7 de §4.3 : reclasser
# silencieusement une ancre non resolue en « externe » ferait passer une ancre mal
# orthographiee pour un lien legitime. Toute ancre non resolue absente d'ici fait echouer
# le build.
ANCRES_EXTERNES = ("table-descriptions-techniques",)

ANCRE_RE = re.compile(r"\[([^\]]+)\]\(#([a-z0-9-]+)\)")
WCAG_RE = re.compile(r"^(?P<critere>[\d.]+)\s+(?P<intitule>.+?)\s+\((?P<niveau>A{1,3})\)$")


class ErreurTransformation(Exception):
    pass


def slug(texte):
    """Reproduit les ancres du site officiel. L'apostrophe est un separateur."""
    texte = texte.replace("\u2019", "-").replace("'", "-")
    texte = unicodedata.normalize("NFD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", texte.lower()).strip("-")


def ancres(texte):
    return {m.group(2) for m in ANCRE_RE.finditer(texte)}


# ---------------------------------------------------------------------------
# Conversion Markdown -> HTML (ARCHITECTURE.md §5.2)
#
# Convertisseur restreint et strict. Il ne gere que le sous-ensemble reellement
# employe par le corpus — liens vers le glossaire, code en ligne, gras, listes
# ordonnees et non ordonnees — et echoue sur toute autre syntaxe plutot que de
# l'ignorer. Aucune bibliotheque Markdown (REFERENTIELS.md §10) : une
# bibliotheque generaliste accepterait silencieusement une construction non
# prevue, alors que le corpus est fixe et qu'une syntaxe nouvelle signale un
# changement a examiner.
#
# glossaire.json est deja du HTML (REFERENTIELS.md §4.1) : il ne passe pas par
# ici, il va directement a l'assainissement.
# ---------------------------------------------------------------------------

# Sentinelle des jetons internes. Absente du corpus, et refusee en entree : un
# texte qui la porterait pourrait forger un jeton et se faire reinjecter.
JETON = "\x00"

LIEN_RE = re.compile(r"\[([^\[\]]*)\]\(([^()\s]*)\)")
CODE_RE = re.compile(r"`([^`]*)`")
GRAS_RE = re.compile(r"\*\*([^*]+)\*\*")

# Le HTML brut rencontre dans un champ Markdown n'est pas une syntaxe
# inattendue : il traverse le convertisseur intact et c'est l'assainisseur qui
# decide de son sort. Aucun attribut du corpus ne porte de chevron.
BALISE_BRUTE_RE = re.compile(r"</?[a-zA-Z][a-zA-Z0-9]*(?:\s[^<>]*)?/?>")

ORDONNEE_RE = re.compile(r"^(\d+)\.\s+(.*)$")
PUCE_RE = re.compile(r"^-\s+(.*)$")

# Un lien a l'interieur d'un <code> : verification de la passe 4 sur la sortie.
LIEN_DANS_CODE_RE = re.compile(r"<code>(?:(?!</code>).)*<a\b", re.DOTALL)

# Indentations admises, et niveau d'imbrication correspondant. Mesure sur
# data/source/rgaa/4.1.2/ : 788 etapes et 21 puces a 0, 394 puces a 3, 2 a 5.
NIVEAU_PAR_INDENTATION = {0: 0, 3: 1, 5: 2}

# Une image se cherche avant le retrait des liens : sans quoi la cible serait
# prise pour un lien et il ne resterait qu'un point d'exclamation anodin.
IMAGE_RE = re.compile(r"!\[")

# Syntaxes refusees, cherchees sur ce que le convertisseur ne sait pas traiter.
SYNTAXES_INLINE_REFUSEES = (
    (re.compile(r"`"), "delimiteur de code en ligne non apparie"),
    (re.compile(r"[\[\]]"), "crochet hors d'un lien Markdown"),
    (re.compile(r"\*"), "gras ou emphase non reconnu"),
    (re.compile(r"_"), "emphase par tiret bas"),
    (re.compile(r"~"), "texte barre"),
)

SYNTAXES_BLOC_REFUSEES = (
    (re.compile(r"^#{1,6}(\s|$)"), "titre Markdown"),
    (re.compile(r"^>"), "citation Markdown"),
    (re.compile(r"^(```|~~~)"), "bloc de code delimite"),
    (re.compile(r"^\|"), "tableau Markdown"),
    (re.compile(r"^(-{3,}|\*{3,}|_{3,})\s*$"), "regle horizontale"),
    (re.compile(r"^[*+]\s"), "puce dont le marqueur n'est pas -"),
)


def echapper(texte):
    """Passe 3, appliquee au texte nu. L'esperluette d'abord, sans quoi les
    echappements produits seraient echappes a leur tour."""
    return texte.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def echapper_hors_balises(texte):
    """Passe 3 : echappe le texte, laisse le HTML brut traverser."""
    morceaux, position = [], 0
    for m in BALISE_BRUTE_RE.finditer(texte):
        morceaux.append(echapper(texte[position:m.start()]))
        morceaux.append(m.group(0))
        position = m.end()
    morceaux.append(echapper(texte[position:]))
    return "".join(morceaux)


def verifier_syntaxe_inline(texte, ou):
    """Refuse ce que le convertisseur ne sait pas traiter. Le controle porte sur
    le texte prive de ce qu'il sait traiter : ce qui subsiste est soit du texte
    ordinaire, soit une syntaxe non prevue."""
    sans_code = BALISE_BRUTE_RE.sub(" ", CODE_RE.sub(" ", texte))
    if IMAGE_RE.search(sans_code):
        raise ErreurTransformation(f"Syntaxe Markdown non prevue en {ou} : image Markdown")

    reste = GRAS_RE.sub(" ", LIEN_RE.sub(" ", sans_code))
    for motif, libelle in SYNTAXES_INLINE_REFUSEES:
        if motif.search(reste):
            raise ErreurTransformation(f"Syntaxe Markdown non prevue en {ou} : {libelle}")


def convertir_inline(texte, ou):
    """Convertit un fragment mono-ligne, sans enveloppe <p> : le schema de
    REFERENTIELS.md §4.3 type deja les blocs (paragraphe / liste), et un <p>
    dans un intitule rendu en titre dupliquerait cette structure.

    L'ordre des passes de ARCHITECTURE.md §5.2 est impératif. Il se lit dans
    l'enchainement ci-dessous et nulle part ailleurs.
    """
    if JETON in texte:
        raise ErreurTransformation(f"Caractere de controle interdit en {ou}")
    if "\n" in texte:
        raise ErreurTransformation(f"Saut de ligne dans un champ mono-ligne en {ou}")
    verifier_syntaxe_inline(texte, ou)

    memoire = {}

    # Passe 1 — extraction des liens Markdown [texte](cible).
    # Un lien situe a l'interieur d'un code en ligne n'est pas extrait : c'est
    # ainsi qu'aucun lien n'est cree dans un <code> (passe 4).
    en_code = [(m.start(), m.end()) for m in CODE_RE.finditer(texte)]

    def extraire_lien(m):
        if any(debut <= m.start() and m.end() <= fin for debut, fin in en_code):
            return m.group(0)
        cle = f"{JETON}{len(memoire)}{JETON}"
        memoire[cle] = ("lien", m.group(1), m.group(2))
        return cle

    reste = LIEN_RE.sub(extraire_lien, texte)

    # Passe 2 — code en ligne, y compris dans un libelle de lien.
    def extraire_code(fragment):
        def prendre(m):
            cle = f"{JETON}{len(memoire)}{JETON}"
            memoire[cle] = ("code", m.group(1))
            return cle

        return CODE_RE.sub(prendre, fragment)

    reste = extraire_code(reste)
    for cle, valeur in list(memoire.items()):
        if valeur[0] == "lien":
            memoire[cle] = ("lien", extraire_code(valeur[1]), valeur[2])

    # Passe 3 — echappement de <, > et & dans le texte restant. Les jetons ne
    # portent aucun de ces caracteres : le contenu des codes en ligne est hors
    # d'atteinte, et n'est echappe qu'une fois, a la reinjection.
    reste = echapper_hors_balises(reste)
    for cle, valeur in list(memoire.items()):
        if valeur[0] == "lien":
            memoire[cle] = ("lien", echapper_hors_balises(valeur[1]), valeur[2])

    reste = GRAS_RE.sub(r"<strong>\1</strong>", reste)
    for cle, valeur in list(memoire.items()):
        if valeur[0] == "lien":
            libelle = GRAS_RE.sub(r"<strong>\1</strong>", valeur[1])
            memoire[cle] = ("lien", libelle, valeur[2])

    def rendre(cle):
        valeur = memoire[cle]
        if valeur[0] == "code":
            return f"<code>{echapper(valeur[1])}</code>"
        libelle = valeur[1]
        for interne in list(memoire):
            if interne in libelle:
                libelle = libelle.replace(interne, rendre(interne))
        return f'<a href="{echapper(valeur[2])}">{libelle}</a>'

    for cle in memoire:
        reste = reste.replace(cle, rendre(cle))

    # Passe 4 — constat sur la sortie, pas seulement sur la construction.
    if LIEN_DANS_CODE_RE.search(reste):
        raise ErreurTransformation(f"Lien cree a l'interieur d'un <code> en {ou}")
    return reste


def convertir_bloc(texte, ou):
    """Convertit un champ multi-ligne : listes ordonnees, listes a puces
    imbriquees, paragraphes. Chaque ligne passe par convertir_inline().

    Une liste a puces non indentee qui s'intercale entre deux etapes d'une liste
    ordonnee est imbriquee dans l'etape ouverte, jamais traitee en liste sœur :
    l'etape suivante rouvrirait un <ol> et s'afficherait « 1. », alterant en
    silence un contenu normatif. Le controle de numerotation ci-dessous rend ce
    choix opposable : toute liste ordonnee produite suit 1, 2, 3...
    """
    blocs = []
    ordonnee = None  # liste ordonnee ouverte
    puces = None  # liste a puces de premier niveau ouverte
    paragraphe = None
    dernier = {}  # dernier element cree, par niveau d'imbrication

    def fermer_listes():
        nonlocal ordonnee, puces
        ordonnee, puces = None, None
        dernier.clear()

    for numero_ligne, ligne in enumerate(texte.replace("\r\n", "\n").split("\n"), start=1):
        position = f"{ou} ligne {numero_ligne}"

        if not ligne.strip():
            paragraphe = None  # un blanc ferme le paragraphe, jamais les listes
            continue

        indentation = len(ligne) - len(ligne.lstrip(" "))
        contenu = ligne[indentation:]

        for motif, libelle in SYNTAXES_BLOC_REFUSEES:
            if motif.search(contenu):
                raise ErreurTransformation(
                    f"Syntaxe Markdown non prevue en {position} : {libelle}"
                )
        if indentation not in NIVEAU_PAR_INDENTATION:
            raise ErreurTransformation(
                f"Indentation inattendue ({indentation} espaces) en {position}"
            )

        etape = ORDONNEE_RE.match(contenu) if indentation == 0 else None
        if etape:
            paragraphe = None
            puces = None
            dernier.clear()
            if ordonnee is None:
                ordonnee = {"type": "ol", "numeros": [], "elements": []}
                blocs.append(ordonnee)
            element = {"contenu": convertir_inline(etape.group(2), position), "sous": []}
            ordonnee["numeros"].append(int(etape.group(1)))
            ordonnee["elements"].append(element)
            dernier[0] = element
            continue

        puce = PUCE_RE.match(contenu)
        if puce:
            paragraphe = None
            # Passe a 1 quand une liste ordonnee est ouverte : la puce prolonge
            # son etape, elle n'ouvre pas une liste sœur.
            niveau = NIVEAU_PAR_INDENTATION[indentation]
            if indentation == 0 and ordonnee is not None:
                niveau = 1

            if niveau == 0:
                if puces is None:
                    puces = {"type": "ul", "elements": []}
                    blocs.append(puces)
                conteneur = puces["elements"]
            else:
                parent = dernier.get(niveau - 1)
                if parent is None:
                    raise ErreurTransformation(
                        f"Puce imbriquee sans element parent en {position}"
                    )
                conteneur = parent["sous"]

            element = {"contenu": convertir_inline(puce.group(1), position), "sous": []}
            conteneur.append(element)
            dernier[niveau] = element
            for plus_profond in [n for n in dernier if n > niveau]:
                del dernier[plus_profond]
            continue

        if indentation != 0:
            raise ErreurTransformation(f"Ligne de texte indentee en {position}")
        fermer_listes()
        if paragraphe is None:
            paragraphe = {"type": "p", "lignes": []}
            blocs.append(paragraphe)
        paragraphe["lignes"].append(convertir_inline(contenu, position))

    for bloc in blocs:
        if bloc["type"] == "ol" and bloc["numeros"] != list(range(1, len(bloc["numeros"]) + 1)):
            raise ErreurTransformation(
                f"Numerotation de liste ordonnee non sequentielle en {ou} : {bloc['numeros']}"
            )

    return "".join(rendre_bloc(b) for b in blocs)


def rendre_bloc(bloc):
    if bloc["type"] == "p":
        return "<p>" + "\n".join(bloc["lignes"]) + "</p>"
    balise = bloc["type"]
    return f"<{balise}>" + "".join(rendre_element(e) for e in bloc["elements"]) + f"</{balise}>"


def rendre_element(element):
    sous = ""
    if element["sous"]:
        sous = "<ul>" + "".join(rendre_element(e) for e in element["sous"]) + "</ul>"
    return f"<li>{element['contenu']}{sous}</li>"


def normaliser_bloc(brut, identifiant):
    """Un bloc source est un paragraphe (str) ou une liste ({'ul': [...]})."""
    if isinstance(brut, str):
        return {"id": identifiant, "type": "paragraphe", "texte": brut}
    if isinstance(brut, dict) and set(brut) == {"ul"}:
        return {
            "id": identifiant,
            "type": "liste",
            "items": [re.sub(r"^-\s*", "", x) for x in brut["ul"]],
        }
    raise ErreurTransformation(f"Bloc de contenu inconnu en {identifiant} : {brut!r}")


def textes_du_bloc(bloc):
    return [bloc["texte"]] if bloc["type"] == "paragraphe" else list(bloc["items"])


def convertir_bloc_normalise(bloc):
    """Convertit le contenu d'un bloc normalise, sans toucher a son type.

    Les blocs sont mono-ligne : mesure sur data/source/rgaa/4.1.2/, seules les
    258 methodologies portent un saut de ligne. Ils ressortent donc convertis
    en ligne, sans enveloppe <p> — le schema de REFERENTIELS.md §4.3 porte deja
    le type du bloc (paragraphe / liste).
    """
    if bloc["type"] == "paragraphe":
        return {**bloc, "texte": convertir_inline(bloc["texte"], bloc["id"])}
    return {
        **bloc,
        "items": [
            convertir_inline(x, f"{bloc['id']} item {i + 1}")
            for i, x in enumerate(bloc["items"])
        ],
    }


def parse_wcag(entree):
    """'1.1.1 Non-text Content (A)' -> dict. Echoue si le format change."""
    m = WCAG_RE.match(entree.strip())
    if not m:
        raise ErreurTransformation(f"Reference WCAG non reconnue : {entree!r}")
    return {
        "critere": m.group("critere"),
        "intitule": m.group("intitule"),
        "niveau": m.group("niveau"),
    }


def parse_references(references):
    wcag, techniques = [], []
    for bloc in references:
        if not bloc:
            continue  # quatre criteres ont un bloc vide dans la source
        if "wcag" in bloc:
            wcag = [parse_wcag(e) for e in bloc["wcag"]]
        elif "techniques" in bloc:
            techniques = list(bloc["techniques"])
        else:
            raise ErreurTransformation(f"Bloc de reference inconnu : {list(bloc)}")
    return {"wcag": wcag, "techniques": techniques}


def transformer(src):
    criteres_src = json.loads((src / "criteres.json").read_text(encoding="utf-8"))
    glossaire_src = json.loads((src / "glossaire.json").read_text(encoding="utf-8"))
    methodo_src = json.loads((src / "methodologies.json").read_text(encoding="utf-8"))

    # --- Glossaire -------------------------------------------------------
    glossaire, vus = [], set()
    for entree in glossaire_src["glossary"]:
        identifiant = slug(entree["title"])
        if identifiant in vus:
            raise ErreurTransformation(f"Identifiant de glossaire duplique : {identifiant}")
        vus.add(identifiant)
        glossaire.append(
            {
                "id": identifiant,
                "terme": entree["title"],
                # Deja du HTML (REFERENTIELS.md §4.1) : ne passe pas par le
                # convertisseur, va directement a l'assainissement (§5.2).
                "definition": entree["body"],
            }
        )

    # --- Thematiques et criteres ----------------------------------------
    thematiques = []
    nb_criteres = nb_tests = 0
    ancres_referencees = set()
    methodo_utilisees = set()

    for topic in criteres_src["topics"]:
        criteres = []
        for bloc in topic["criteria"]:
            c = bloc["criterium"]
            cid = f"{topic['number']}.{c['number']}"
            nb_criteres += 1

            # Les ancres se relevent sur le Markdown source, jamais sur le HTML
            # produit : la conversion a change les liens en href, et une ancre
            # citee dans un code en ligne n'est justement pas un lien.
            textes_source = [c["title"]]

            tests = []
            for num in sorted(c["tests"], key=lambda k: int(k)):
                lignes = c["tests"][num]
                if not lignes:
                    raise ErreurTransformation(f"Test vide : {cid}.{num}")
                if any(not isinstance(x, str) for x in lignes):
                    raise ErreurTransformation(f"Contenu de test inattendu : {cid}.{num}")
                tid = f"{cid}.{num}"
                nb_tests += 1
                methodo = methodo_src.get(tid)
                if methodo is None:
                    raise ErreurTransformation(f"Methodologie absente pour le test {tid}")
                methodo_utilisees.add(tid)
                textes_source += [*lignes, methodo]
                tests.append(
                    {
                        "id": tid,
                        "numero": tid,
                        "enonce": convertir_inline(lignes[0], f"{tid} enonce"),
                        "conditions": [
                            convertir_inline(x, f"{tid} condition {i + 1}")
                            for i, x in enumerate(lignes[1:])
                        ],
                        "methodologie": convertir_bloc(methodo, f"{tid} methodologie"),
                    }
                )

            cas_particuliers = [
                normaliser_bloc(b, f"{cid}.cp{i + 1}")
                for i, b in enumerate(c.get("particularCases", []))
            ]
            notes_techniques = [
                normaliser_bloc(b, f"{cid}.nt{i + 1}")
                for i, b in enumerate(c.get("technicalNote", []))
            ]
            for bloc in cas_particuliers + notes_techniques:
                textes_source += textes_du_bloc(bloc)

            critere = {
                "id": cid,
                "numero": cid,
                "thematiqueId": str(topic["number"]),
                "intitule": convertir_inline(c["title"], f"{cid} intitule"),
                "horsCasParticuliers": "hors cas particuliers" in c["title"].lower(),
                "tests": tests,
                "casParticuliers": [convertir_bloc_normalise(b) for b in cas_particuliers],
                "notesTechniques": [convertir_bloc_normalise(b) for b in notes_techniques],
                "references": parse_references(c["references"]),
            }

            trouvees = set().union(*(ancres(x) for x in textes_source))
            ancres_referencees |= trouvees
            # Construction, non filtrage : les ancres non resolues sont rejetees par
            # le controle d'integrite ci-dessous, jamais absorbees en silence.
            critere["termesGlossaire"] = sorted(trouvees - set(ANCRES_EXTERNES))

            criteres.append(critere)

        thematiques.append(
            {
                "id": str(topic["number"]),
                "numero": topic["number"],
                "titre": topic["topic"],
                "criteres": criteres,
            }
        )

    # --- Controles d'integrite (REFERENTIELS.md §3) ----------------------
    erreurs = []
    if len(thematiques) != ATTENDU_THEMATIQUES:
        erreurs.append(f"{len(thematiques)} thematiques au lieu de {ATTENDU_THEMATIQUES}")
    if nb_criteres != ATTENDU_CRITERES:
        erreurs.append(f"{nb_criteres} criteres au lieu de {ATTENDU_CRITERES}")
    if nb_tests != ATTENDU_TESTS:
        erreurs.append(f"{nb_tests} tests au lieu de {ATTENDU_TESTS}")
    orphelines = set(methodo_src) - methodo_utilisees
    if orphelines:
        erreurs.append(f"methodologies orphelines : {sorted(orphelines)}")
    non_resolues = ancres_referencees - vus - set(ANCRES_EXTERNES)
    if non_resolues:
        erreurs.append(f"ancres non resolues non declarees : {sorted(non_resolues)}")
    if erreurs:
        raise ErreurTransformation("; ".join(erreurs))

    # La sortie porte la liste declaree, pas une liste deduite du corpus (invariant 7).
    externes = sorted(ANCRES_EXTERNES)

    return {
        "id": "rgaa",
        "version": VERSION,
        "label": "Referentiel general d'amelioration de l'accessibilite",
        "langue": "fr",
        "source": SOURCE,
        "licence": LICENCE,
        "formatContenu": {"criteres": "markdown", "glossaire": "html"},
        "metriques": {
            "nombreThematiques": len(thematiques),
            "nombreCriteres": nb_criteres,
            "nombreTests": nb_tests,
            "nombreTermesGlossaire": len(glossaire),
            "criteresParThematique": {
                t["id"]: len(t["criteres"]) for t in thematiques
            },
        },
        "ancresExternes": externes,
        "thematiques": thematiques,
        "glossaire": glossaire,
    }


def reduire(ref, ids):
    """Jeu reduit pour la conception : meme structure, contenu filtre."""
    gardes = set(ids)
    thematiques, termes = [], set()
    for t in ref["thematiques"]:
        criteres = [c for c in t["criteres"] if c["id"] in gardes]
        if criteres:
            thematiques.append({**t, "criteres": criteres})
            for c in criteres:
                termes |= set(c["termesGlossaire"])

    manquants = gardes - {c["id"] for t in thematiques for c in t["criteres"]}
    if manquants:
        raise ErreurTransformation(f"Criteres absents de l'echantillon : {sorted(manquants)}")

    return {
        **ref,
        "echantillon": True,
        "echantillonCriteres": sorted(gardes),
        "thematiques": thematiques,
        "glossaire": [g for g in ref["glossaire"] if g["id"] in termes],
    }


def main():
    racine = Path(__file__).resolve().parent.parent
    src = racine / "data" / "source" / "rgaa" / VERSION
    out = racine / "data" / "derived" / "rgaa" / VERSION

    ref = transformer(src)

    # Apres la transformation : un build qui echoue ne laisse pas de repertoire vide.
    out.mkdir(parents=True, exist_ok=True)
    (out / "referentiel.json").write_text(
        json.dumps(ref, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (out / "referentiel.sample.json").write_text(
        json.dumps(reduire(ref, ECHANTILLON), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    m = ref["metriques"]
    print(f"RGAA {VERSION}")
    print(f"  {m['nombreThematiques']} thematiques, {m['nombreCriteres']} criteres, "
          f"{m['nombreTests']} tests, {m['nombreTermesGlossaire']} termes")
    if ref["ancresExternes"]:
        print(f"  ancres externes (site officiel) : {ref['ancresExternes']}")
    print(f"  -> {out}")


if __name__ == "__main__":
    try:
        main()
    except ErreurTransformation as e:
        print(f"ECHEC : {e}", file=sys.stderr)
        sys.exit(1)
