#!/usr/bin/env python3
"""Holt alle Gebäude mit Hofnamen (OSM-Tag loc_name) im Isarwinkel
und schreibt sie nach data/hoefe.json.

Aufruf (aus dem Ordner hofnamen-karte):  python3 tools/update_data.py
Braucht nur Python 3, keine Zusatzpakete.
"""
import json
import pathlib
import sys
import time
import urllib.parse
import urllib.request

# Gebiet: Süd, West, Nord, Ost (Bad Heilbrunn/Sachsenkam bis Lenggries/Jachenau)
BBOX = (47.50, 11.38, 47.83, 11.72)

SERVERS = [
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]

QUERY = """[out:json][timeout:120];
nwr["loc_name"]["building"]({s},{w},{n},{e});
out tags center;""".format(s=BBOX[0], w=BBOX[1], n=BBOX[2], e=BBOX[3])

OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "hoefe.json"


def fetch():
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for attempt in range(3):
        for url in SERVERS:
            try:
                req = urllib.request.Request(
                    url, data=body,
                    headers={"User-Agent": "hofnamen-karte/1.0"})
                with urllib.request.urlopen(req, timeout=180) as r:
                    data = json.load(r)
                if "elements" in data:
                    print(f"OK von {url}")
                    return data["elements"]
            except Exception as exc:  # noqa: BLE001
                print(f"{url}: {exc}", file=sys.stderr)
        time.sleep(20)
    sys.exit("Kein Overpass-Server erreichbar. Später nochmal probieren.")


def convert(elements):
    hoefe = []
    for el in elements:
        t = el.get("tags", {})
        name = t.get("loc_name", "").strip()
        if not name:
            continue
        if "center" in el:
            lat, lon = el["center"]["lat"], el["center"]["lon"]
        elif "lat" in el:
            lat, lon = el["lat"], el["lon"]
        else:
            continue
        strasse = t.get("addr:street") or t.get("addr:place") or ""
        nr = t.get("addr:housenumber", "")
        hoefe.append({
            "id": f"{el['type']}/{el['id']}",
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "name": name,
            "adresse": " ".join(x for x in (strasse, nr) if x),
            "ort": t.get("addr:city", ""),
            "altnr": t.get("old_addr:housenumber", ""),
        })
    hoefe.sort(key=lambda h: h["name"].lower())
    return hoefe


def main():
    hoefe = convert(fetch())
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "stand": time.strftime("%Y-%m-%d"),
        "quelle": "© OpenStreetMap-Mitwirkende, ODbL",
        "hoefe": hoefe,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
                   encoding="utf-8")
    print(f"{len(hoefe)} Höfe gespeichert in {OUT}")


if __name__ == "__main__":
    main()
