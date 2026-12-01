#!/usr/bin/env bash
set -euo pipefail

# Run from repository root. Requires: bash, curl, tar, unzip, python3, npm.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
OUT="$ROOT/assets/third-party"
INCOMING="$ROOT/assets/incoming"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT" "$INCOMING"

fetch_npm() {
  local package="$1" folder="$2"
  echo "Fetching $package (latest published release)…"
  mkdir -p "$OUT/$folder"
  (cd "$TMP" && npm pack "$package@latest" --silent)
  local tgz
  tgz="$(find "$TMP" -maxdepth 1 -name '*.tgz' -printf '%T@ %p\n' | sort -nr | head -1 | cut -d' ' -f2-)"
  local unpack="$TMP/unpack-$folder"
  mkdir -p "$unpack"
  tar -xzf "$tgz" -C "$unpack"
  cp -R "$unpack/package/." "$OUT/$folder/"
  echo "$package latest" > "$OUT/$folder/SOURCE-PACKAGE.txt"
}

# Open Doodles: scrape only official SVG links from its own public gallery.
echo "Fetching Open Doodles SVGs from the official gallery…"
mkdir -p "$OUT/open-doodles"
python3 - "$OUT/open-doodles" <<'PY'
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urlparse
from pathlib import Path
import sys, time

out = Path(sys.argv[1])
page = "https://www.opendoodles.com/"
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        href=a.get("href","")
        if tag=="a" and href.lower().endswith(".svg") and "opendoodles.s3" in href:
            self.links.append(href)
p=Links()
req=Request(page,headers={"User-Agent":"FOTITAS asset-library downloader"})
with urlopen(req,timeout=30) as r: p.feed(r.read().decode("utf-8","replace"))
urls=list(dict.fromkeys(p.links))
if not urls: raise SystemExit("No official SVG links found; inspect the gallery manually.")
for i,url in enumerate(urls,1):
    name=Path(urlparse(url).path).name
    req=Request(url,headers={"User-Agent":"FOTITAS asset-library downloader"})
    with urlopen(req,timeout=30) as r: data=r.read()
    (out/name).write_bytes(data)
    print(f"{i}/{len(urls)} {name}")
    time.sleep(.05)
(out/"SOURCE.txt").write_text("Source: https://www.opendoodles.com/\nLicense: CC0 1.0; see https://www.opendoodles.com/about\n")
PY

# Official npm distributions include the upstream SVG files and license notices.
fetch_npm "@tabler/icons" "tabler"
fetch_npm "lucide-static" "lucide"
fetch_npm "bootstrap-icons" "bootstrap-icons"

# Open Peeps is offered as a free CC0 library through its official Gumroad download.
# Do not bypass checkout or automate account/email gates: user places the downloaded
# archive into assets/incoming/ and this script extracts it on the next run.
shopt -s nullglob
for archive in "$INCOMING"/*.zip; do
  echo "Extracting manually downloaded Open Peeps archive: $(basename "$archive")"
  mkdir -p "$OUT/open-peeps"
  unzip -oq "$archive" -d "$OUT/open-peeps"
done

# Preserve the upstream license files and write a simple inventory.
find "$OUT" -type f \( -iname 'license*' -o -iname 'copying*' -o -iname 'notice*' \) -print > "$OUT/UPSTREAM-LICENSE-FILES.txt"
python3 - "$OUT" <<'PY'
from pathlib import Path
import csv, sys
root=Path(sys.argv[1])
rows=[]
for p in sorted(root.rglob("*.svg")):
    rel=p.relative_to(root).as_posix()
    if rel.startswith("tabler/") and "/icons/outline/" not in rel and "/icons/outline" not in rel:
        # Keep all package files intact; classify non-outline/filled source assets separately.
        group="tabler-other"
    elif rel.startswith("tabler/"): group="tabler-outline"
    elif rel.startswith("lucide/"): group="lucide-outline"
    elif rel.startswith("bootstrap-icons/"): group="bootstrap-supplemental"
    elif rel.startswith("open-doodles/"): group="open-doodles"
    elif rel.startswith("open-peeps/"): group="open-peeps"
    else: group="other"
    rows.append((rel,group))
with (root/"asset-manifest.csv").open("w",newline="",encoding="utf-8") as f:
    w=csv.writer(f); w.writerow(["path","source_group"]); w.writerows(rows)
print(f"Indexed {len(rows)} SVG files.")
PY

echo "Done. Review assets/third-party/asset-manifest.csv and upstream licenses before shipping."
