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
                "definition": entree["body"],  # HTML, a assainir au rendu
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
                tests.append(
                    {
                        "id": tid,
                        "numero": tid,
                        "enonce": lignes[0],
                        "conditions": lignes[1:],
                        "methodologie": methodo,
                    }
                )

            critere = {
                "id": cid,
                "numero": cid,
                "thematiqueId": str(topic["number"]),
                "intitule": c["title"],
                "horsCasParticuliers": "hors cas particuliers" in c["title"].lower(),
                "tests": tests,
                "casParticuliers": [
                    normaliser_bloc(b, f"{cid}.cp{i + 1}")
                    for i, b in enumerate(c.get("particularCases", []))
                ],
                "notesTechniques": [
                    normaliser_bloc(b, f"{cid}.nt{i + 1}")
                    for i, b in enumerate(c.get("technicalNote", []))
                ],
                "references": parse_references(c["references"]),
            }

            textes = [critere["intitule"]]
            for t in tests:
                textes += [t["enonce"], *t["conditions"], t["methodologie"]]
            for bloc in critere["casParticuliers"] + critere["notesTechniques"]:
                textes += textes_du_bloc(bloc)
            trouvees = set().union(*(ancres(t) for t in textes)) if textes else set()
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
