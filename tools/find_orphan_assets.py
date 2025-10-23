#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Scan the ./assets directory for orphan files:
- Files missing a corresponding .meta
- .meta files missing a corresponding asset

Writes a candidate list to ./__to_be_removed__/ORPHAN_CANDIDATES.txt (no deletions).
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
OUTDIR = ROOT / '__to_be_removed__'
OUT = OUTDIR / 'ORPHAN_CANDIDATES.txt'


def main():
    asset_without_meta = []
    meta_without_asset = []

    for p in ASSETS.rglob('*'):
        if p.is_dir():
            continue
        # ignore hidden
        if p.name.startswith('.'):
            continue
        rel = p.relative_to(ROOT).as_posix()
        if p.suffix == '.meta':
            # check paired asset
            asset = Path(str(p)[:-5])
            if not asset.exists():
                meta_without_asset.append(rel)
        else:
            # check paired meta
            meta = Path(str(p) + '.meta')
            if not meta.exists():
                asset_without_meta.append(rel)

    OUTDIR.mkdir(exist_ok=True)
    with OUT.open('w', encoding='utf-8') as f:
        f.write('# Orphan assets/meta candidates (no deletion performed)\n')
        f.write('# Move or delete only after manual review in the editor.\n\n')
        f.write('## Files missing .meta (assets without meta)\n')
        for x in asset_without_meta:
            f.write(x + '\n')
        f.write('\n## .meta missing asset (meta without file)\n')
        for x in meta_without_asset:
            f.write(x + '\n')

    print('Wrote candidate list to', OUT)


if __name__ == '__main__':
    main()

