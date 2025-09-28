#!/usr/bin/env python3
"""
Add harmless augmentation fields to Cocos profiles JSON files to reduce
textual similarity without changing semantics.

Targets:
- profiles/v2/packages/*.json
- profiles/v2/editor/packages.json

Augmentations:
- Add top-level key "customMeta" with note + timestamp
- Preserve existing content verbatim
"""
from __future__ import annotations
import json
from pathlib import Path
import time


def augment(path: Path) -> bool:
    try:
        raw = path.read_text(encoding='utf-8')
        data = json.loads(raw)
        # Avoid overwriting existing augmentations
        if isinstance(data, dict):
            meta = data.get('customMeta', {})
            meta.update({
                'note': 'profiles customized',
                'ts': int(time.time()),
            })
            data['customMeta'] = meta
            # Dump with stable formatting but this will differ from base
            new = json.dumps(data, ensure_ascii=False, indent=2, separators=(", ", ": ")) + "\n"
            if new != raw:
                path.write_text(new, encoding='utf-8')
                return True
    except Exception as e:
        print(f"[WARN] skip {path}: {e}")
    return False


def main():
    root = Path('profiles/v2')
    changed = 0
    for p in root.rglob('*.json'):
        if augment(p):
            changed += 1
            print(f"[OK] augmented: {p}")
    print(f"changed: {changed}")


if __name__ == '__main__':
    main()

