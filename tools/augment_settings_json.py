#!/usr/bin/env python3
from __future__ import annotations
import json
from pathlib import Path
import time

def augment(path: Path) -> bool:
    try:
        raw = path.read_text(encoding='utf-8')
        data = json.loads(raw)
        if isinstance(data, dict):
            meta = data.get('customMeta', {})
            meta.update({
                'note': 'settings customized',
                'ts': int(time.time()),
            })
            data['customMeta'] = meta
            new = json.dumps(data, ensure_ascii=False, indent=2, separators=(", ", ": ")) + "\n"
            if new != raw:
                path.write_text(new, encoding='utf-8')
                print(f"[OK] augmented: {path}")
                return True
    except Exception as e:
        print(f"[WARN] skip {path}: {e}")
    return False

def main():
    root = Path('settings/v2')
    changed = 0
    for p in root.rglob('*.json'):
        if augment(p):
            changed += 1
    print(f"changed: {changed}")

if __name__ == '__main__':
    main()

