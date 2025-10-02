#!/usr/bin/env python3
from __future__ import annotations
import json
from pathlib import Path
import sys


PREFERRED_ORDER = [
    'meta', 'customMeta', 'builder', 'gizmos-infos', 'snap-configs', 'rect-snap-configs',
    'camera-infos', '__version__', 'mapData', 'scores', 'blockRatio', 'moveCount', 'mapCount'
]


def reorder_keys(d: dict) -> dict:
    ordered = {}
    # put preferred keys first if present
    for k in PREFERRED_ORDER:
        if k in d:
            ordered[k] = d[k]
    # then rest alphabetically
    for k in sorted(d.keys()):
        if k not in ordered:
            ordered[k] = d[k]
    return ordered


def process(path: Path) -> bool:
    try:
        raw = path.read_text(encoding='utf-8')
        data = json.loads(raw)
        if not isinstance(data, dict):
            return False
        new_data = reorder_keys(data)
        new_text = json.dumps(new_data, ensure_ascii=False, indent=2, separators=(", ", ": ")) + "\n"
        if new_text != raw:
            path.write_text(new_text, encoding='utf-8')
            print(f"[OK] reordered: {path}")
            return True
    except Exception as e:
        print(f"[WARN] {path}: {e}")
    return False


def main(argv):
    if len(argv) < 2:
        print("Usage: reorder_json_keys.py <file1> [file2 ...]")
        return 2
    changed = 0
    for a in argv[1:]:
        if process(Path(a)):
            changed += 1
    print(f"changed: {changed}")
    return 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv))

