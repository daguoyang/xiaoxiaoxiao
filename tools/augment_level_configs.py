#!/usr/bin/env python3
from __future__ import annotations
import json, time
from pathlib import Path

def augment_file(p: Path) -> bool:
    try:
        raw = p.read_text(encoding='utf-8')
        data = json.loads(raw)
        if isinstance(data, dict):
            if 'meta' not in data:
                data['meta'] = { 'note': 'level-config customized', 'ts': int(time.time()) }
                p.write_text(json.dumps(data, ensure_ascii=False, separators=(", ", ": ")) + "\n", encoding='utf-8')
                return True
    except Exception as e:
        print(f"[WARN] {p}: {e}")
    return False

def main():
    root = Path('assets/resources/config')
    n=0
    for f in root.glob('*.json'):
        if augment_file(f):
            n+=1
            if n % 200 == 0:
                print(f"augmented: {n}")
    print(f"total changed: {n}")

if __name__ == '__main__':
    main()

