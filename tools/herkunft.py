"""Wertet die OSM-Versionsgeschichte aller Höfe aus: wer hat loc_name eingetragen, wann, mit welcher Quelle."""
import csv, json, time, urllib.request

API = "https://api.openstreetmap.org/api/0.6"
UA = {"User-Agent": "hofnamen-karte-herkunft/1.0 (github.com/schroppae/hofnamen-karte)"}

def get(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            print("retry", url, e); time.sleep(3 * (i + 1))
    raise RuntimeError(url)

hoefe = json.load(open("data/hoefe.json"))["hoefe"]
rows, cs_ids = [], set()
for h in hoefe:
    typ, oid = h["id"].split("/")
    vers = get(f"{API}/{typ}/{oid}/history.json")["elements"]
    first = next((v for v in vers if "loc_name" in v.get("tags", {})), None)
    cur = vers[-1]
    last, prev = None, None
    for v in vers:
        val = v.get("tags", {}).get("loc_name")
        if val != prev and val is not None:
            last = v
        prev = val
    t = cur.get("tags", {})
    later = last if last and last is not first else None
    row = {
        "id": h["id"], "hofname": t.get("loc_name", ""), "adresse": h.get("adresse", ""), "ort": h.get("ort", ""),
        "versionen": len(vers),
        "erst_version": first["version"] if first else "", "erst_user": first.get("user", "") if first else "",
        "erst_datum": first["timestamp"][:10] if first else "",
        "erst_changeset": first["changeset"] if first else "", "erst_wert": first["tags"]["loc_name"] if first else "",
        "geaendert_user": later.get("user", "") if later else "",
        "geaendert_datum": later["timestamp"][:10] if later else "",
        "geaendert_changeset": later["changeset"] if later else "",
        "obj_v1_user": vers[0].get("user", ""), "obj_v1_datum": vers[0]["timestamp"][:10],
        "tag_source": t.get("source", ""), "tag_source_loc_name": t.get("source:loc_name", ""),
        "tag_note": t.get("note", ""), "tag_old_addr": t.get("old_addr:housenumber", ""),
    }
    for k in ("erst_changeset", "geaendert_changeset"):
        if row[k]: cs_ids.add(row[k])
    rows.append(row)
    time.sleep(0.3)

cs = {}
ids = sorted(cs_ids)
for i in range(0, len(ids), 100):
    for c in get(f"{API}/changesets.json?changesets={','.join(map(str, ids[i:i+100]))}")["changesets"]:
        cs[c["id"]] = c.get("tags", {})
    time.sleep(1)

for r in rows:
    for p in ("erst", "geaendert"):
        tg = cs.get(r[f"{p}_changeset"], {}) if r[f"{p}_changeset"] else {}
        r[f"{p}_cs_comment"] = tg.get("comment", "")
        r[f"{p}_cs_source"] = tg.get("source", "")
        r[f"{p}_cs_editor"] = tg.get("created_by", "")

with open("herkunft.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
json.dump(rows, open("herkunft.json", "w"), ensure_ascii=False, indent=1)
print(len(rows), "Höfe,", len(cs), "Changesets")
