"""Körs av GitHub Actions varje halvtimme (.github/workflows/tidsstyrd-publicering.yml).

Startar en ny publicering hos Netlify (build hook) när en artikel i artiklar.json har passerat sin
"publiceras"-tid men ännu inte finns på alriksbilar.se. Annars görs ingenting – så kostar det inga
Netlify-krediter de halvtimmar då inget ska ut. Med --tvinga startas publiceringen alltid.
"""
import json, os, re, sys, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

SV = ZoneInfo("Europe/Stockholm")
SAJT = "https://alriksbilar.se/artiklar.json"


def svensk_tid(s):
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?", str(s or "").strip())
    if not m:
        return None
    y, mo, d, h, mi = (int(x or 0) for x in m.groups())
    return datetime(y, mo, d, h, mi, tzinfo=SV)


def main():
    tvinga = "--tvinga" in sys.argv
    nu = datetime.now(SV)
    with open("artiklar.json", encoding="utf-8") as f:
        alla = json.load(f).get("artiklar", [])
    dags = [a["slug"] for a in alla if a.get("publiceras") and (t := svensk_tid(a["publiceras"])) and t <= nu]
    vantar = [(a["slug"], a["publiceras"]) for a in alla if a.get("publiceras") and a["slug"] not in dags]
    for s, p in vantar:
        print(f"väntar: {s} ({p} svensk tid)")

    saknas = []
    if dags:
        try:
            req = urllib.request.Request(SAJT, headers={"User-Agent": "alriksbilar-tidsstyrd-publicering", "Cache-Control": "no-cache"})
            with urllib.request.urlopen(req, timeout=30) as r:
                ute = {a.get("slug") for a in json.load(r).get("artiklar", [])}
            saknas = [s for s in dags if s not in ute]
        except Exception as e:
            print(f"kunde inte läsa {SAJT}: {e} – publicerar för säkerhets skull")
            saknas = dags

    if not saknas and not tvinga:
        print(f"{nu:%Y-%m-%d %H:%M}: inget nytt att publicera.")
        return
    hook = os.environ.get("NETLIFY_BUILD_HOOK", "").strip()
    if not hook:
        sys.exit("Hemligheten NETLIFY_BUILD_HOOK saknas i GitHub (Settings → Secrets and variables → Actions).")
    titel = "Tidsstyrd publicering: " + (", ".join(saknas) or "manuell")
    req = urllib.request.Request(hook + "?trigger_title=" + urllib.request.quote(titel), data=b"{}", method="POST",
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"{titel} – Netlify svarade {r.status}")


if __name__ == "__main__":
    main()
