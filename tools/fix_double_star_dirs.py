#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Fix accidental '**' directories created during plan-based moves.

Moves files from any '.../**/...' folder to its parent (replacing '/**/' with '/'),
and moves paired .meta accordingly. Skips conflicts.
"""

from pathlib import Path
import shutil
import os

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'


def main():
    fixed = 0
    for root, dirs, files in os.walk(ASSETS):
        if '**' in dirs:
            star_dir = Path(root) / '**'
            parent = star_dir.parent
            for f in list(star_dir.iterdir()):
                target = parent / f.name
                if target.exists():
                    continue
                shutil.move(str(f), str(target))
                # Move meta if paired
                src_meta = Path(str(f) + '.meta')
                if src_meta.exists():
                    dst_meta = Path(str(target) + '.meta')
                    shutil.move(str(src_meta), str(dst_meta))
                fixed += 1
            # Remove dir if empty
            try:
                star_dir.rmdir()
            except Exception:
                pass
    print('Fixed items:', fixed)


if __name__ == '__main__':
    main()
