#!/usr/bin/env python3
"""
Phase 3 UUID rebuild & sync tool

- Applies an explicit UUID mapping (e.g. uuid_mapping_phase3.json)
- Replaces both raw UUIDs and Base64-encoded script UUID references
- Auto-regenerates remaining collisions vs. the source project
- Updates .meta top-level uuids and references in .prefab/.scene/.anim/.json/.ts/.js
- Creates a full assets/ snapshot before modifications
"""

import os
import sys
import json
import uuid
import base64
import shutil
from pathlib import Path
from datetime import datetime
from typing import Dict, Set, Tuple, List


# Defaults based on your repo
TARGET_DIR = Path("/Users/jiawanzi/Downloads/糖果消消乐-认真修改版")
BASE_DIR = Path("/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5")
DEFAULT_MAPPING_FILE = TARGET_DIR / "uuid_mapping_phase3.json"

# Extensions to apply textual replacements in
REFERENCE_EXTS = {".prefab", ".scene", ".anim", ".json", ".ts", ".js"}

# Exclude heavy/irrelevant dirs
EXCLUDES = {".git", "node_modules", "library", "temp", "build", ".quarantine"}


def uuid_to_base64(u: str) -> str:
    try:
        hex_str = u.replace("-", "")
        if len(hex_str) != 32:
            return ""
        data = bytes.fromhex(hex_str)
        return base64.b64encode(data).decode("ascii").rstrip("=")
    except Exception:
        return ""


def should_skip(path: Path) -> bool:
    parts = list(path.parts)
    # Static excludes
    if any(x in parts for x in EXCLUDES):
        return True
    # Dynamic backup/snapshot folders created by our tools
    for p in parts:
        if p.startswith("uuid_backup") or p.startswith("prefab_fix_backup_") or p.startswith("source_snapshot_"):
            return True
    return False


def load_mapping(mapping_path: Path) -> Dict[str, str]:
    if not mapping_path.exists():
        print(f"❌ Mapping file not found: {mapping_path}")
        sys.exit(1)
    with open(mapping_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    # Normalize keys/values to lowercase UUIDs
    norm = {}
    for k, v in data.items():
        norm[str(k).lower()] = str(v).lower()
    return norm


def collect_top_meta_uuids(root: Path) -> Dict[str, Path]:
    out: Dict[str, Path] = {}
    for meta in root.rglob("*.meta"):
        if should_skip(meta):
            continue
        try:
            with open(meta, "r", encoding="utf-8") as f:
                j = json.load(f)
            u = j.get("uuid")
            if isinstance(u, str):
                out[u.lower()] = meta
        except Exception:
            continue
    return out


def snapshot_assets(target_root: Path) -> Path:
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    snap_dir = target_root / f"uuid_backup_phase3_{ts}"
    assets_src = target_root / "assets"
    assets_dst = snap_dir / "assets"
    print(f"📦 Creating snapshot: {snap_dir}")
    if assets_src.exists():
        shutil.copytree(assets_src, assets_dst)
    else:
        print("⚠️ assets/ missing — nothing to snapshot")
    return snap_dir


def apply_mapping_to_meta(target_root: Path, mapping: Dict[str, str]) -> int:
    """
    Update .meta files:
    - Replace top-level uuid when present in mapping
    - Also fix subMetas uuid that embed the top-level uuid in the form "<uuid>@suffix"
    """
    changed = 0
    for meta in (target_root / "assets").rglob("*.meta"):
        if should_skip(meta):
            continue
        try:
            with open(meta, "r", encoding="utf-8") as f:
                j = json.load(f)

            touched = False
            u = j.get("uuid")
            if isinstance(u, str):
                old = u.lower()
                if old in mapping:
                    newu = mapping[old]
                    j["uuid"] = newu
                    touched = True

                    # Fix subMetas UUIDs like "<uuid>@xxxx"
                    sm = j.get("subMetas")
                    if isinstance(sm, dict):
                        for k, v in sm.items():
                            try:
                                su = v.get("uuid")
                                if isinstance(su, str) and su.startswith(old + "@"):
                                    v["uuid"] = newu + su[len(old):]
                                    touched = True
                            except Exception:
                                pass

            if touched:
                with open(meta, "w", encoding="utf-8") as f:
                    json.dump(j, f, ensure_ascii=False, indent=2)
                changed += 1
        except Exception:
            continue
    return changed


def reconcile_submeta_uuids(target_root: Path) -> int:
    """Ensure subMetas uuid prefix matches top-level uuid for texture-like metas.
    Fixes cases where top-level changed earlier but subMetas kept olduuid@suffix.
    Returns count of files updated.
    """
    fixed = 0
    for meta in (target_root / "assets").rglob("*.meta"):
        if should_skip(meta):
            continue
        try:
            with open(meta, "r", encoding="utf-8") as f:
                j = json.load(f)
        except Exception:
            continue

        top = j.get("uuid")
        sm = j.get("subMetas")
        if not (isinstance(top, str) and isinstance(sm, dict) and sm):
            continue

        touched = False
        for k, v in sm.items():
            try:
                su = v.get("uuid")
                if not isinstance(su, str):
                    continue
                # pattern: <prefix>@suffix
                if "@" in su:
                    pre, suf = su.split("@", 1)
                    if pre != top:
                        v["uuid"] = f"{top}@{suf}"
                        touched = True
            except Exception:
                continue

        if touched:
            try:
                with open(meta, "w", encoding="utf-8") as f:
                    json.dump(j, f, ensure_ascii=False, indent=2)
                fixed += 1
            except Exception:
                pass

    return fixed


def iter_reference_files(target_root: Path):
    for f in (target_root / "assets").rglob("*"):
        if f.is_dir() or should_skip(f):
            continue
        if f.suffix in REFERENCE_EXTS:
            yield f


def build_b64_mapping(mapping: Dict[str, str]) -> Dict[str, str]:
    out = {}
    for old, new in mapping.items():
        b_old = uuid_to_base64(old)
        b_new = uuid_to_base64(new)
        if b_old and b_new:
            out[b_old] = b_new
    return out


def apply_mapping_to_references(target_root: Path, mapping: Dict[str, str]) -> Tuple[int, int]:
    """
    Replace raw UUIDs and base64 script encodings in reference files.
    Returns: (files_modified, total_replacements)
    """
    files_mod = 0
    total_repl = 0
    b64map = build_b64_mapping(mapping)

    for f in iter_reference_files(target_root):
        try:
            raw = f.read_text(encoding="utf-8")
        except Exception:
            continue

        newc = raw
        repl = 0

        # Raw UUIDs first
        for old, new in mapping.items():
            if old in newc:
                c = newc.count(old)
                newc = newc.replace(old, new)
                repl += c

        # Then base64 encodings (script component references)
        for oldb, newb in b64map.items():
            if oldb in newc:
                c = newc.count(oldb)
                newc = newc.replace(oldb, newb)
                repl += c

        if repl > 0 and newc != raw:
            try:
                f.write_text(newc, encoding="utf-8")
                files_mod += 1
                total_repl += repl
            except Exception:
                # keep going
                pass

    return files_mod, total_repl


def compute_collisions(base_meta: Dict[str, Path], target_meta: Dict[str, Path]) -> Set[str]:
    return set(base_meta.keys()) & set(target_meta.keys())


def auto_fix_remaining_collisions(target_root: Path, base_root: Path, already_mapped: Dict[str, str]) -> Dict[str, str]:
    """
    Generate new UUIDs for any remaining collisions; update meta & references immediately.
    Returns a mapping added ({old:new}).
    """
    base = collect_top_meta_uuids(base_root)
    target = collect_top_meta_uuids(target_root)
    collisions = compute_collisions(base, target)
    remaining = [u for u in collisions if u not in already_mapped]

    if not remaining:
        return {}

    add_map: Dict[str, str] = {}
    for old in remaining:
        add_map[old] = str(uuid.uuid4())

    # Update meta files for these
    apply_mapping_to_meta(target_root, add_map)
    # Update textual references
    apply_mapping_to_references(target_root, add_map)

    return add_map


def clean_caches(target_root: Path):
    for d in ["library", "temp"]:
        p = target_root / d
        if p.exists():
            try:
                shutil.rmtree(p)
                print(f"🗑️  Deleted {d}/")
            except Exception as e:
                print(f"⚠️  Failed to delete {d}/: {e}")


def main():
    import argparse
    ap = argparse.ArgumentParser(description="Phase 3 UUID rebuild & sync")
    ap.add_argument("--mapping", default=str(DEFAULT_MAPPING_FILE), help="Path to uuid mapping JSON (old->new)")
    ap.add_argument("--no-snapshot", action="store_true", help="Do not create assets/ snapshot")
    ap.add_argument("--no-clean", action="store_true", help="Do not delete library/ temp/")
    args = ap.parse_args()

    target_root = TARGET_DIR
    base_root = BASE_DIR
    mapping_file = Path(args.mapping)

    print("🚀 Phase 3 - UUID Rebuild & Sync")
    print("=" * 60)
    print(f"Project: {target_root}")
    print(f"Baseline: {base_root}")
    print(f"Mapping: {mapping_file}")

    if not args.no_snapshot:
        snapshot_assets(target_root)

    # Load mapping and apply
    mapping = load_mapping(mapping_file)
    print(f"📋 Mapping entries: {len(mapping)}")

    # 1) Update .meta top-level uuids
    changed_meta = apply_mapping_to_meta(target_root, mapping)
    print(f"✅ Updated .meta files: {changed_meta}")

    # 2) Update references across assets (raw + base64)
    files_mod, total_repl = apply_mapping_to_references(target_root, mapping)
    print(f"✅ Updated reference files: {files_mod}, replacements: {total_repl}")

    # 3) Auto-fix any remaining collisions
    base_meta = collect_top_meta_uuids(base_root)
    target_meta = collect_top_meta_uuids(target_root)
    before = compute_collisions(base_meta, target_meta)
    print(f"🔎 Collisions before auto-fix: {len(before)}")

    added_map = auto_fix_remaining_collisions(target_root, base_root, mapping)
    if added_map:
        print(f"🎲 Auto-generated new UUIDs for {len(added_map)} remaining collisions")
        # Persist combined mapping for traceability
        combined = dict(mapping)
        combined.update(added_map)
        out_map = target_root / f"uuid_mapping_phase3_applied_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(out_map, "w", encoding="utf-8") as f:
            json.dump(combined, f, ensure_ascii=False, indent=2)
        print(f"📝 Saved combined mapping: {out_map.name}")

    # 4) Recompute collisions
    base_meta2 = collect_top_meta_uuids(base_root)
    target_meta2 = collect_top_meta_uuids(target_root)
    after = compute_collisions(base_meta2, target_meta2)
    print(f"📊 Collisions after: {len(after)}")

    # 5) Clean caches to force reimport
    if not args.no_clean:
        print("🧹 Cleaning caches (library/ temp/)...")
        clean_caches(target_root)

    print("=" * 60)
    print("✅ Phase 3 UUID sync completed")


if __name__ == "__main__":
    main()
