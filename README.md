# Hofnamen im Isarwinkel

Eine kleine Karte, die die alten Hofnamen rund um Bad Tölz, Gaißach, Lenggries und die Jachenau anzeigt.
Die Namen stammen aus OpenStreetMap (Attribut `loc_name` an den Gebäuden), das Luftbild ist das aktuelle
DOP20 der Bayerischen Vermessungsverwaltung (Open Data, CC BY 4.0).

## Bedienung
- Oben suchen nach Hofname, Adresse oder alter Hausnummer.
- „Karte“ / „Luftbild“ schaltet den Hintergrund um.
- Ab einer gewissen Vergrößerung stehen die Hofnamen direkt an den Höfen.
- Ein Klick auf einen Hof zeigt Adresse, alte Hausnummer und Links zu BayernAtlas und OpenStreetMap.

## Dateien
- `index.html` – die ganze Seite
- `data/hoefe.json` – die Hofnamen (wird erzeugt)
- `tools/update_data.py` – holt die Hofnamen neu aus OpenStreetMap

## Daten aktualisieren
Auf GitHub passiert das jeden Montag automatisch (siehe `.github/workflows/daten.yml`),
oder von Hand unter **Actions → Hofnamen aktualisieren → Run workflow**.

Auf dem eigenen Rechner: `python3 tools/update_data.py` im Ordner ausführen.

## Auf eigenen Webspace legen
Einfach den ganzen Ordner (`index.html` und `data/`) per FTP hochladen. Es braucht keinen Server-Code.
Wichtig: Die Seite muss über `http(s)://` aufgerufen werden, nicht als Datei vom Rechner,
sonst kann der Browser `data/hoefe.json` nicht laden.

## Gebiet ändern
In `tools/update_data.py` die Zeile `BBOX = (...)` anpassen (Süd, West, Nord, Ost).

## Quellen und Lizenzen
- Hofnamen/Adressen: © OpenStreetMap-Mitwirkende, [ODbL](https://opendatacommons.org/licenses/odbl/). `data/hoefe.json` ist ein Auszug daraus und steht ebenfalls unter der ODbL.
- Luftbild DOP20: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de)
- Karte 1959: Historische TK25 (Blätter 8235, 8335), Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, CC BY 4.0; georeferenziert und gekachelt mit `tools/build_tk25.py` (Workflow „Historische Karte bauen“), Kacheln in `tiles/`
- Kartenkacheln: openstreetmap.org, gemäß [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)
- Leaflet 1.9.4 (BSD-2-Clause), liegt unter `lib/leaflet/`
- Details und Datenschutzhinweis: `hinweise.html`
