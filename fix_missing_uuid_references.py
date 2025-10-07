#!/usr/bin/env python3
"""
Fix missing UUID references that cause preload to hang.

Context:
- Some prefabs reference old UUIDs from another project:
    - startbtn.anim (AnimationClip)
    - background.plist (ParticleAsset)
    - AguBlack.ttf (TTFFont)
- These UUIDs are not present in current project's .meta files, which stalls preload.

What this script does:
- Replaces the three old UUIDs with the correct, existing UUIDs in this project.
- Scans only under `assets/` and updates text-based files (.prefab/.scene/.json/.meta/.ts/.js).
- Creates a timestamped backup of any modified file in `uuid_backup/missing_ref_fix_<timestamp>/`.
- Writes a small JSON report listing all replacements.

Run:
  python3 fix_missing_uuid_references.py
"""
import os
import re
import json
import shutil
from datetime import datetime


# Old UUIDs (from base project) -> New UUIDs (present in current project)
UUID_MAP = {
    # AnimationClip: assets/res/anim/startbtn.anim.meta
    "ee451a04-6c86-49b1-b486-a6cc32ef05ae": "2e54c49d-7b75-45ef-abf4-0640abd99be1",
    # ParticleAsset: assets/res/particles/background.plist.meta
    "2118b7fa-59ed-4a06-a89b-db39e042c04e": "25c79d57-d92c-4997-9799-f885d659785b",
    # TTFFont: assets/res/font/AguBlack.ttf.meta
    "389f5ff2-8c63-46c4-888d-31fd2984ec0f": "9ee92600-9776-4247-a450-855f1d3d40b0",
}


SCAN_ROOT = "assets"
TEXT_EXTS = {".prefab", ".scene", ".json", ".meta", ".ts", ".js"}


def collect_files(root: str):
    files = []
    for r, _, fs in os.walk(root):
        for f in fs:
            ext = os.path.splitext(f)[1]
            if ext in TEXT_EXTS:
                files.append(os.path.join(r, f))
    return files


def ensure_backup_dir(base_dir: str):
    os.makedirs(base_dir, exist_ok=True)


def backup_file(src_path: str, backup_root: str):
    rel = os.path.relpath(src_path, '.')
    dst = os.path.join(backup_root, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src_path, dst)


def main():
    print("🔧 Fixing missing UUID references in prefabs/scenes...")

    files = collect_files(SCAN_ROOT)
    print(f"📁 Files to scan: {len(files)}")

    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    backup_root = os.path.join("uuid_backup", f"missing_ref_fix_{timestamp}")
    ensure_backup_dir(backup_root)

    # Build regex to match any old UUID (exact string match)
    pattern = re.compile("|".join(re.escape(u) for u in UUID_MAP.keys()))

    stats = {
        "files_scanned": 0,
        "files_modified": 0,
        "total_replacements": 0,
        "by_uuid": {k: 0 for k in UUID_MAP.keys()},
        "by_file": {},
        "backup_dir": backup_root,
        "mapping": UUID_MAP,
    }

    for fp in files:
        try:
            with open(fp, 'r', encoding='utf-8') as f:
                content = f.read()
        except Exception:
            continue

        # Quick check
        if not pattern.search(content):
            stats["files_scanned"] += 1
            continue

        # Make replacement while counting
        replaced = False
        for old, new in UUID_MAP.items():
            count = content.count(old)
            if count:
                if not replaced:
                    # backup only once per file
                    backup_file(fp, backup_root)
                    replaced = True
                content = content.replace(old, new)
                stats["total_replacements"] += count
                stats["by_uuid"][old] += count
                stats.setdefault("by_file", {})[fp] = stats["by_file"].get(fp, 0) + count

        if replaced:
            try:
                with open(fp, 'w', encoding='utf-8') as f:
                    f.write(content)
                stats["files_modified"] += 1
                print(f"  ✅ {fp} ({stats['by_file'][fp]} replacements)")
            except Exception as e:
                print(f"  ❌ Failed to write {fp}: {e}")

        stats["files_scanned"] += 1

    # Save report
    report = os.path.join("uuid_backup", f"missing_ref_fix_report_{timestamp}.json")
    with open(report, 'w', encoding='utf-8') as f:
        json.dump(stats, f, indent=2, ensure_ascii=False)

    print("\n📊 Summary:")
    print(f"  Files scanned:   {stats['files_scanned']}")
    print(f"  Files modified:  {stats['files_modified']}")
    print(f"  Replacements:    {stats['total_replacements']}")
    for old, cnt in stats["by_uuid"].items():
        print(f"    {old} -> {UUID_MAP[old]} : {cnt}")
    print(f"  Backup:          {backup_root}")
    print(f"  Report:          {report}")


if __name__ == "__main__":
    main()

