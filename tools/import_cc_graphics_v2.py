"""Import approved CC V2 art into the existing Studio catalog, offline.
Default is a read-only plan. --apply writes only the checkout.
Full mockups remain reference boards, never editable/exportable backgrounds.
"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import struct
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
GRAPHICS = "content-agent-api/canarias_site/studio/graphics"
GROUPS = {"islas": "islands", "simbolos": "symbols", "meses": "monthly"}

def digest(data):
    return hashlib.sha256(data).hexdigest()

def dimensions(data):
    if data[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR":
        raise ValueError("Not a PNG")
    w, h = struct.unpack(">II", data[16:24])
    if not (0 < w <= 10000 and 0 < h <= 10000):
        raise ValueError("Invalid dimensions")
    return w, h

def safe_path(value, prefix):
    p = PurePosixPath(value)
    if p.is_absolute() or ".." in p.parts or "\\" in value or p.parts[0] != prefix or p.suffix != ".png":
        raise ValueError(f"Unsafe path: {value}")
    return p

def run(bundle, repo, apply=False):
    target = repo / GRAPHICS
    catalog_path = target / "catalog.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    originals, assets = catalog["originals"], catalog["assets"]
    hashes = {x["sha256"]: x["file"] for x in originals}
    art_hashes = {x["sha256"] for x in assets}
    ids = {x["id"] for x in assets}
    used = {x["file"] for x in originals + assets}
    pending = []
    counts = {"new_originals": 0, "new_assets": 0, "duplicate_originals": 0, "duplicate_assets": 0}
    with ZipFile(bundle) as z:
        if len(set(z.namelist())) != len(z.namelist()):
            raise ValueError("Duplicate archive names")
        manifest = json.loads(z.read("manifest.json"))
        if len(manifest["originals"]) != 108 or len(manifest["derived_assets"]) != 28:
            raise ValueError("Unexpected V2 manifest counts")
        sources = {}
        def read_png(p):
            info = z.getinfo(str(p))
            if info.file_size > 20_000_000:
                raise ValueError(f"Asset too large: {p}")
            data = z.read(info)
            return data, digest(data), dimensions(data)
        def queue(file, data):
            if file in used or (target / file).exists():
                raise ValueError(f"Unexpected destination collision: {file}")
            used.add(file)
            pending.append((file, data))
        for row in manifest["originals"]:
            p = safe_path(row["path"], "originales")
            data, sha, (w, h) = read_png(p)
            if sha != row["sha256"] or (w, h) != (row["width"], row["height"]):
                raise ValueError(f"Original integrity mismatch: {p}")
            if row["original_name"] in sources:
                raise ValueError("Ambiguous original name")
            sources[row["original_name"]] = sha
            if sha in hashes:
                counts["duplicate_originals"] += 1
                continue
            file = "originals/v2/" + "/".join(p.parts[1:])
            queue(file, data)
            originals.append(dict(file=file, width=w, height=h, sha256=sha, bytes=len(data),
                                  family=row["category"], status="reference_only"))
            hashes[sha] = file
            counts["new_originals"] += 1
        for row in manifest["derived_assets"]:
            p = safe_path(row["path"], "assets")
            if len(p.parts) != 3 or p.parts[1] not in GROUPS or row["operation"] != "crop_only" or row["status"] != "decorative_asset":
                raise ValueError(f"Unapproved asset kind: {p}")
            if row["source"] not in sources:
                raise ValueError(f"Missing original: {p}")
            data, sha, (w, h) = read_png(p)
            x1, y1, x2, y2 = row["crop_px"]
            if (w, h) != (x2-x1, y2-y1):
                raise ValueError(f"Crop dimensions mismatch: {p}")
            if sha in art_hashes:
                counts["duplicate_assets"] += 1
                continue
            category = GROUPS[p.parts[1]]
            id = "v2-" + p.parts[1] + "-" + p.stem
            file = category + "/v2/" + p.name
            if id in ids:
                raise ValueError(f"Asset ID collision: {id}")
            queue(file, data)
            item = dict(id=id, file=file, label=p.stem.replace("-", " ").title() + " · V2",
                        category=category, width=w, height=h, source=row["source"],
                        crop=row["crop_px"], sha256=sha, style="flat" if category != "monthly" else "editorial",
                        collection="v2", original_sha256=sources[row["source"]])
            if category == "islands":
                item["island"] = p.stem
            if category == "monthly":
                item["month"] = int(p.stem.split("-")[0])
            assets.append(item)
            ids.add(id)
            art_hashes.add(sha)
            counts["new_assets"] += 1
    counts.update(total_originals=len(originals), total_assets=len(assets), write_bytes=sum(len(d) for _, d in pending))
    if apply and pending:
        for file, data in pending:
            dest = target / file
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
        tmp = catalog_path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(catalog_path)
    return counts

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("bundle", type=Path)
    p.add_argument("--repo-root", type=Path, default=ROOT)
    p.add_argument("--apply", action="store_true")
    args = p.parse_args()
    print(json.dumps(run(args.bundle, args.repo_root, args.apply), indent=2))
