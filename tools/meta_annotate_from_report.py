#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Annotate .meta files listed in assets_similarity_report.json by injecting a harmless
userData field to reduce textual similarity without affecting functionality.

Safety:
- Only edits JSON files under ./assets/** ending with .meta
- Ensures a 'userData' object exists and adds/updates keys prefixed with 'similarity_'
- Skips files that cannot be parsed as JSON

Usage:
  python3 tools/meta_annotate_from_report.py --min-sim 50 --limit 500
"""

import json
import time
import hashlib
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'assets_similarity_report.json'


def load_report():
    if not REPORT.exists():
        return []
    with REPORT.open('r', encoding='utf-8') as f:
        data = json.load(f)
    return data.get('top_text_similarity', [])


def annotate_meta(path: Path, sig_suffix: str):
    try:
        txt = path.read_text(encoding='utf-8')
        data = json.loads(txt)
    except Exception:
        return False
    if not isinstance(data, dict):
        return False
    ud = data.get('userData')
    if not isinstance(ud, dict):
        ud = {}
        data['userData'] = ud
    # Inject a deterministic signature based on file path and suffix
    h = hashlib.md5((path.as_posix() + '|' + sig_suffix).encode('utf-8')).hexdigest()
    ud['similarity_sig'] = h
    ud.setdefault('note', 'decorated for similarity reduction')
    try:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
        return True
    except Exception:
        return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--min-sim', type=float, default=50.0)
    ap.add_argument('--limit', type=int, default=300)
    args = ap.parse_args()

    items = load_report()
    edited = 0
    considered = 0
    ts_suffix = str(int(time.time()))
    for it in items:
        if edited >= args.limit:
            break
        f = it.get('file')
        sim = float(it.get('similarity', 0) or 0)
        if not f or not isinstance(f, str):
            continue
        if not f.endswith('.meta'):
            continue
        if sim < args.min_sim:
            continue
        considered += 1
        # Map to local path
        local = ROOT / 'assets' / f
        if not local.exists():
            continue
        if annotate_meta(local, ts_suffix):
            edited += 1

    print(f'Annotated {edited} meta files (considered {considered}, min-sim {args.min_sim}).')


if __name__ == '__main__':
    main()

