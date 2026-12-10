"""Controleert de boekbestanden in data/ tegen de regels uit het plan.

Gebruik: python3 tools/valideer.py
         python3 tools/valideer.py --toon   (toont elke vraag met het aangeduide antwoord)
Het script kan niet weten welk antwoord inhoudelijk juist is: lees daarvoor --toon na.
Stopt met een foutmelding (exitcode 1) als iets niet klopt.
"""
import json, sys, glob, os, re

MAP = os.path.join(os.path.dirname(__file__), "..", "data")
fouten = []
alle_ids = set()


def fout(boek, tekst):
    fouten.append(f"{boek}: {tekst}")


for pad in sorted(glob.glob(os.path.join(MAP, "*.json"))):
    naam = os.path.basename(pad)
    if naam == "boeken.json":
        continue
    b = json.load(open(pad, encoding="utf-8"))
    for veld in ("id", "titel", "auteur", "uitgave", "categorie", "kleur", "inleiding", "ideeen", "gemaakt", "gecontroleerd"):
        if veld not in b:
            fout(naam, f"veld '{veld}' ontbreekt")
    if not 1 <= len(b.get("ideeen", [])) <= 50:
        fout(naam, "een boek heeft 1 tot 50 ideeën")
    for i in b.get("ideeen", []):
        wie = f"{naam} {i.get('id')}"
        if i["id"] in alle_ids:
            fout(wie, "id is niet uniek")
        alle_ids.add(i["id"])
        if len(i["kop"].split()) > 8:
            fout(wie, "kop is langer dan 8 woorden")
        if len(i["kernzin"]) > 140:
            fout(wie, f"kernzin is {len(i['kernzin'])} tekens (max 140)")
        if "voorbeelden" in i:
            # Nieuw formaat: 5 tot 10 zinnen uitleg, 3 tot 5 voorbeelden.
            zinnen = len(re.findall(r"[.!?](?:\s|$)", i["uitleg"]))
            if not 5 <= zinnen <= 10:
                fout(wie, f"uitleg heeft {zinnen} zinnen (5 tot 10)")
            if len(i["uitleg"]) > 1000:
                fout(wie, f"uitleg is {len(i['uitleg'])} tekens (max 1000, past anders niet op één scherm)")
            if not 3 <= len(i["voorbeelden"]) <= 5:
                fout(wie, "3 tot 5 voorbeelden")
            if any(len(v) > 170 for v in i["voorbeelden"]):
                fout(wie, "een voorbeeld is langer dan 170 tekens")
        else:
            if len(i["uitleg"]) > 280:
                fout(wie, f"uitleg is {len(i['uitleg'])} tekens (max 280)")
            for veld in ("voorbeeld", "onthoud"):
                if not i.get(veld):
                    fout(wie, f"'{veld}' ontbreekt")
        if not 1 <= len(i["quiz"]) <= 3:
            fout(wie, "een idee heeft 1 tot 3 quizvragen")
        for v in i["quiz"]:
            if len(v["opties"]) != 3:
                fout(wie, "meerkeuze heeft precies 3 opties")
            if not 0 <= v["juist"] < len(v["opties"]):
                fout(wie, "juiste optie bestaat niet")
            elif "--toon" in sys.argv:
                print(f"{i['id']}  {v['vraag']}\n    -> {v['opties'][v['juist']]}")
            if not v.get("feedback"):
                fout(wie, "feedback ontbreekt")

if fouten:
    print("\n".join(fouten))
    sys.exit(1)
print(f"Alles in orde: {len(alle_ids)} ideeën gecontroleerd.")
