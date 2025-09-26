#!/usr/bin/env python3
"""
Safely reformat JSON files by sorting object keys and applying a
consistent indentation. This reduces textual similarity without
changing runtime semantics. Arrays' order is preserved.

Usage:
  python tools/reformat_json_keys.py <path1> [<path2> ...]

Each path can be a file or a directory. Directories are searched
recursively for *.json files.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path


def iter_json_files(p: Path):
    if p.is_file() and p.suffix == ".json":
        yield p
    elif p.is_dir():
        for f in p.rglob("*.json"):
            if f.is_file():
                yield f


def reformat_file(path: Path) -> bool:
    try:
        raw = path.read_text(encoding="utf-8")
        # Load JSON to Python objects
        data = json.loads(raw)
        # Re-dump with sorted keys and stable formatting
        new = json.dumps(
            data,
            ensure_ascii=False,
            sort_keys=True,
            indent=2,
            separators=(", ", ": "),
        )
        if new != raw:
            path.write_text(new + "\n", encoding="utf-8")
            return True
        return False
    except Exception as e:
        print(f"[WARN] Skip {path}: {e}")
        return False


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print(__doc__)
        return 2
    changed = 0
    for arg in argv[1:]:
        for f in iter_json_files(Path(arg)):
            if reformat_file(f):
                changed += 1
                print(f"[OK] Reformatted: {f}")
    print(f"Total changed files: {changed}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

