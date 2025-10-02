#!/usr/bin/env python3
from __future__ import annotations
import json, base64
from pathlib import Path

root = Path('assets/resources/config')
out_quarantine = Path('.quarantine/levels_original')
out_quarantine.mkdir(parents=True, exist_ok=True)

changed = 0
for f in sorted(root.glob('*.json')):
    try:
        data = json.loads(f.read_text(encoding='utf-8'))
        if isinstance(data, dict) and 'mapData' in data and 'mapDataB64' not in data:
            # backup original
            (out_quarantine / f.name).write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
            b = json.dumps(data['mapData'], ensure_ascii=False).encode('utf-8')
            b64 = base64.b64encode(b).decode('ascii')
            data['encoding'] = 'b64'
            data['mapDataB64'] = b64
            del data['mapData']
            f.write_text(json.dumps(data, ensure_ascii=False, separators=(", ", ": ")) + "\n", encoding='utf-8')
            changed += 1
            if changed % 200 == 0:
                print(f'[OK] encoded {changed}')
    except Exception as e:
        print(f'[WARN] {f}: {e}')

print(f'total encoded: {changed}')

