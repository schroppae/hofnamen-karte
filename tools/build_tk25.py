#!/usr/bin/env python3
"""Baut Kartenkacheln aus der historischen TK25 (Ausgabe 1959) der
Bayerischen Vermessungsverwaltung (OpenData, CC BY 4.0).

Die PDF-Scans sind nicht georeferenziert. Die Pixelpositionen der vier
Blattecken (innerer Kartenrahmen) wurden einmal von Hand bestimmt und stehen
unten in BLAETTER. Die geographischen Ecken kommen aus der amtlichen
Blattübersicht (KML, bereits in WGS84).

Braucht GDAL (gdal_translate, gdalwarp, gdalbuildvrt, gdal2tiles.py).
Läuft in GitHub Actions: .github/workflows/tk25.yml
"""
import pathlib
import re
import subprocess
import urllib.request

BASIS = "https://geodaten.bayern.de/odd/m/3/daten/historischekarten/tk25"
KML = BASIS + "/kml/hist_tk25.kml"

# Blatt: (PDF-Datei, Pixel-Ecken oben-links, oben-rechts, unten-rechts, unten-links)
BLAETTER = {
    "8235": ("02_8235_N_1959.pdf", (208.5, 384), (3153, 382), (3156, 3016), (207.5, 3017)),
    "8335": ("02_8335_N_1959.pdf", (244.3, 356), (3192, 360), (3183, 3002), (230.3, 2991)),
}

ZOOM = "11-15"
ARBEIT = pathlib.Path("tk25-arbeit")
ZIEL = pathlib.Path("tiles/tk25-1959")


def run(*cmd):
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


def blattecken(kml, nr):
    """Ecken des Blatts aus der KML: Liste [(lon, lat), ...]."""
    m = re.search(r"<name>" + nr + r" .*?<coordinates>(.*?)</coordinates>", kml, re.S)
    pts = [tuple(map(float, p.split(",")[:2])) for p in m.group(1).split()]
    lons = [p[0] for p in pts]
    lats = [p[1] for p in pts]
    w, e, s, n = min(lons), max(lons), min(lats), max(lats)

    def nah(x, y):
        return min(pts, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2)

    return nah(w, n), nah(e, n), nah(e, s), nah(w, s)


def main():
    ARBEIT.mkdir(exist_ok=True)
    kml = urllib.request.urlopen(KML, timeout=120).read().decode("utf-8")
    warped = []
    for nr, (pdf, *pix) in BLAETTER.items():
        geo = blattecken(kml, nr)
        print(nr, "Ecken", geo)
        p = ARBEIT / pdf
        if not p.exists():
            urllib.request.urlretrieve(f"{BASIS}/daten/{pdf}", p)
        gcps = []
        for (px, py), (lon, lat) in zip(pix, geo):
            gcps += ["-gcp", str(px), str(py), str(lon), str(lat)]
        tif = ARBEIT / f"{nr}_gcp.tif"
        run("gdal_translate", "-q", "-of", "GTiff", "-a_srs", "EPSG:4326", *gcps, str(p), str(tif))
        cut = ARBEIT / f"{nr}_cut.geojson"
        ring = list(geo) + [geo[0]]
        cut.write_text('{"type":"FeatureCollection","features":[{"type":"Feature","properties":{},'
                       '"geometry":{"type":"Polygon","coordinates":[' +
                       str([list(c) for c in ring]) + ']}}]}')
        out = ARBEIT / f"{nr}_3857.tif"
        run("gdalwarp", "-q", "-overwrite", "-tps", "-r", "bilinear", "-t_srs", "EPSG:3857",
            "-cutline", str(cut), "-crop_to_cutline", "-dstalpha", str(tif), str(out))
        warped.append(str(out))
    vrt = ARBEIT / "alle.vrt"
    run("gdalbuildvrt", "-q", str(vrt), *warped)
    if ZIEL.exists():
        run("rm", "-rf", str(ZIEL))
    run("gdal2tiles.py", "--xyz", "-q", "-z", ZOOM, "-r", "bilinear", "-w", "none",
        "--processes=4", str(vrt), str(ZIEL))


if __name__ == "__main__":
    main()
