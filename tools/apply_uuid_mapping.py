#!/usr/bin/env python3
from __future__ import annotations
import json, time
from pathlib import Path
import sys


def load_json(p: Path):
    return json.loads(p.read_text(encoding='utf-8'))


def backup_files(files: list[str], backup_root: Path):
    for f in files:
        src = Path(f)
        if not src.exists():
            continue
        dst = backup_root / src
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            dst.write_text(src.read_text(encoding='utf-8'), encoding='utf-8')
        except Exception:
            # skip binary
            try:
                dst.write_bytes(src.read_bytes())
            except Exception:
                pass


def apply_mapping_subset(mapping: dict[str, str], affected: dict[str, list[str]], limit: int):
    # choose first N uuids deterministically
    uuids = sorted(mapping.keys())[:limit]
    # collect unique files to touch
    files = set()
    for u in uuids:
        for f in affected.get(u, []):
            files.add(f)
    ts = time.strftime('%Y%m%d_%H%M%S')
    backup_root = Path('.quarantine') / f'uuid_remap_batch_{ts}'
    backup_files(sorted(files), backup_root)

    # perform textual replacement per file (all uuids in this subset)
    for f in sorted(files):
        p = Path(f)
        try:
            s = p.read_text(encoding='utf-8')
        except Exception:
            # skip binary
            continue
        orig = s
        for u in uuids:
            new = mapping[u]
            if u in s:
                s = s.replace(u, new)
        if s != orig:
            p.write_text(s, encoding='utf-8')
    return uuids, sorted(files), str(backup_root)


def main(argv: list[str]) -> int:
    # usage: apply_uuid_mapping.py <limit>
    limit = int(argv[1]) if len(argv) > 1 else 50
    mapping = load_json(Path('tools/uuid_remap/mapping_dry_run.json'))
    affected = load_json(Path('tools/uuid_remap/affected_files.json'))
    uuids, files, backup_dir = apply_mapping_subset(mapping, affected, limit)
    print(json.dumps({
        'batch': {'uuids': len(uuids), 'files': len(files), 'backup': backup_dir},
        'sample': uuids[:5]
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv))

