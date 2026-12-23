#!/usr/bin/env python3
"""Bytes made by TiMini Print's own code for every family ported in src/printers/timini.js -> tests/fixtures/timini_v2_golden.json.

TiMini Print Community (https://github.com/Dejniel/TiMini-Print) is Apache-2.0, Copyright 2026 Daniel Banecki; see vendor/timini/NOTICE.
Usage (deps as in timini_import.py):  python3 -I scripts/timini_v2_golden.py <clone of TiMini-Print> .
zlib pictures: the compressed part is replaced by "ZLIB" + the raw rows on both sides, because two correct compressors never give the same bytes.
"""
import hashlib, json, subprocess, sys
from pathlib import Path

src, repo = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
sys.path.insert(0, str(src))
import timiniprint.protocol.families.bitmap as bitmap  # noqa: E402
bitmap.compress_zlib = lambda data, **_: b"ZLIB" + data
from timiniprint.devices.catalog import PrinterCatalog  # noqa: E402
from timiniprint.protocol import PrinterProtocol  # noqa: E402
from timiniprint.protocol.types import PaperMode  # noqa: E402
from timiniprint.raster import PixelFormat, RasterBuffer, RasterSet  # noqa: E402

cat, cases, seen = PrinterCatalog.load(), [], set()
MEDIA = {"continuous": PaperMode.PLAIN, "gap": PaperMode.TAG, "mark": PaperMode.BLACK_TAG}
for m in cat.models:
    d = cat.device_from_model(m.model_key)
    fam, var, enc, p = d.protocol_family.value, d.protocol_variant, d.image_pipeline.encoding.value, d.profile
    sig = (fam, var, enc, p.dev_dpi, p.a4xii)
    if fam in ("niimbot", "funny_lx") or sig in seen:
        continue
    seen.add(sig)
    w, h = p.default_paper_preset.paper_width_px // 8 * 8, 205 if fam.startswith("tiny") else 60
    px = [1 if (x < 10 if y == 0 else x % 2 == 0 if y == 1 else 0 if y == 2 else (x * 7 + y * 13) % 11 < 4 if y % 3 else (x // 40) % 2 == 0) else 0 for y in range(h) for x in range(w)]
    raster = RasterSet.from_single(RasterBuffer(pixels=px, width=w, pixel_format=PixelFormat.BW1))
    for media, mode in MEDIA.items():
        for level in (1, 3, 5) if media == "continuous" else (3,):
            try:
                job = PrinterProtocol(d).build_job(raster, is_text=False, blackening=level, paper_mode=mode)
            except ValueError:
                if media != "continuous":
                    continue
                try:
                    job = PrinterProtocol(d).build_job(raster, is_text=False, blackening=level)   # labels only, or no paper setting at all
                except ValueError:
                    continue
                if fam in ("eleph_tspl", "toprint_tspl", "toprint_hprt_esc", "yk_astra_p1"):
                    continue
            b = job.payload
            cases.append({"model": m.model_key, "f": fam, "v": var, "media": media, "level": level, "w": w, "h": h, "len": len(b),
                          "sha": hashlib.sha1(b).hexdigest(), "head": b[:64].hex(), "tail": b[-48:].hex()})
commit = subprocess.run(["git", "-C", str(src), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
(repo / "tests/fixtures/timini_v2_golden.json").write_text(json.dumps({"source_commit": commit, "cases": cases}, indent=0))
print(len(cases), "cases", sorted({(c["f"], c["v"]) for c in cases}, key=str))
