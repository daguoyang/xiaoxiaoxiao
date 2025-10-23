#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Automate safe asset moves (no deletion) to reduce samepath similarity without using the editor.

Strategy:
- Read preview mappings from ASSET_RENAME_BATCH1_PREVIEW.json and ASSET_RENAME_BATCH2_PREVIEW.json
- Only process files under assets/res/ui/Sprite/** with image extensions (png/jpg)
- Skip any source whose path is referenced as a string in code (to avoid breaking dynamic loads)
- Move the asset and its paired .meta together; UUID remains the same so Prefab/Scene references remain valid
- Create target directories as needed
- Write a log to ASSET_AUTO_MOVE_REPORT.json

NOTE: This does not delete anything. It only moves files. If a move conflicts, it will skip.
"""

from pathlib import Path
import json
import shutil
import re

ROOT = Path(__file__).resolve().parents[1]
PRE1 = ROOT / 'ASSET_RENAME_BATCH1_PREVIEW.json'
PRE2 = ROOT / 'ASSET_RENAME_BATCH2_PREVIEW.json'
OUT = ROOT / 'ASSET_AUTO_MOVE_REPORT.json'
CODE_DIRS = [ROOT / 'assets' / 'script', ROOT / 'assets' / 'scripts']
PLAN = ROOT / 'ASSET_RENAME_PLAN.json'

INCLUDE_PREFIX = 'assets/res/ui/Sprite/'
INCLUDE_EXT = {'.png', '.jpg', '.jpeg'}


def load_preview(p: Path):
    if not p.exists():
        return []
    data = json.loads(p.read_text(encoding='utf-8'))
    return data.get('mappings', [])


def load_plan_groups():
    if not PLAN.exists():
        return []
    data = json.loads(PLAN.read_text(encoding='utf-8'))
    return data.get('groups', [])


def appears_in_code(path_rel: str) -> bool:
    # Check literal occurrences of the source path (without leading 'assets/') in code
    needle1 = path_rel
    if needle1.startswith('assets/'):
        needle1 = needle1[len('assets/'):]
    # Also check without extension
    stem = str(Path(needle1))
    stem_noext = str(Path(needle1).with_suffix(''))
    pattern = re.escape(needle1)
    pattern2 = re.escape(stem_noext)
    for base in CODE_DIRS:
        if not base.exists():
            continue
        for f in base.rglob('*.ts'):
            try:
                txt = f.read_text(encoding='utf-8', errors='ignore')
            except Exception:
                continue
            if needle1 in txt or pattern in txt or stem_noext in txt or pattern2 in txt:
                return True
    return False


def sanitize_target(target: str) -> str:
    # Remove any '/**' tokens from target templates produced by preview
    return target.replace('/**', '')


def compute_target_from_group(src: Path, group: dict) -> Path:
    from_pat = group.get('from', '')
    to_pat = group.get('to', '')
    if not from_pat or not to_pat:
        return None
    # Normalize
    from_root = from_pat.split('**')[0].rstrip('/')
    if not from_root.startswith('assets/'):
        from_root = 'assets/' + from_root
    to_root = to_pat.rstrip('/')
    to_root = to_root.replace('/**', '')
    if not to_root.startswith('assets/'):
        to_root = 'assets/' + to_root
    rel = src.relative_to(ROOT).as_posix()
    if not rel.startswith(from_root):
        return None
    suffix = rel[len(from_root):].lstrip('/')
    return ROOT / to_root / suffix


def safe_move(src: Path, dst: Path):
    # Ensure parent
    dst.parent.mkdir(parents=True, exist_ok=True)
    # If exists, skip
    if dst.exists():
        return False, 'target_exists'
    shutil.move(str(src), str(dst))
    return True, 'ok'


def main():
    mappings = load_preview(PRE1) + load_preview(PRE2)
    moved = []
    skipped = []
    moved_set = set()
    for m in mappings:
        src_rel = m.get('source')
        tgt_rel = sanitize_target(m.get('target', ''))
        if not src_rel or not tgt_rel:
            continue
        # filter include
        if not src_rel.startswith(INCLUDE_PREFIX):
            continue
        src_p = ROOT / src_rel
        if not src_p.is_file() or src_p.suffix.lower() not in INCLUDE_EXT:
            continue
        # skip if code references this path
        if appears_in_code(src_rel):
            skipped.append({'source': src_rel, 'reason': 'referenced_in_code'})
            continue
        dst_p = ROOT / tgt_rel
        # move file
        ok, reason = safe_move(src_p, dst_p)
        if not ok:
            skipped.append({'source': src_rel, 'target': tgt_rel, 'reason': reason})
            continue
        # move .meta if exists
        src_meta = Path(str(src_p) + '.meta')
        if src_meta.exists():
            dst_meta = Path(str(dst_p) + '.meta')
            dst_meta.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(src_meta), str(dst_meta))
        moved.append({'source': src_rel, 'target': tgt_rel})
        moved_set.add(src_rel)

    # Fallback by plan groups for remaining images under assets/res/ui/Sprite/**
    groups = load_plan_groups()
    for g in groups:
        from_pat = g.get('from', '')
        if not from_pat.startswith('assets/res/ui/Sprite/'):
            continue
        # enumerate files under from root
        root_prefix = from_pat.split('**')[0].rstrip('/')
        root_dir = ROOT / root_prefix
        if not root_dir.exists():
            continue
        for src_p in root_dir.rglob('*'):
            if not src_p.is_file() or src_p.suffix.lower() not in INCLUDE_EXT:
                continue
            src_rel = src_p.relative_to(ROOT).as_posix()
            if src_rel in moved_set:
                continue
            # skip if referenced in code
            if appears_in_code(src_rel):
                skipped.append({'source': src_rel, 'reason': 'referenced_in_code'})
                continue
            dst_p = compute_target_from_group(src_p, g)
            if not dst_p:
                continue
            ok, reason = safe_move(src_p, dst_p)
            if not ok:
                skipped.append({'source': src_rel, 'target': dst_p.relative_to(ROOT).as_posix(), 'reason': reason})
                continue
            # move meta
            src_meta = Path(str(src_p) + '.meta')
            if src_meta.exists():
                dst_meta = Path(str(dst_p) + '.meta')
                dst_meta.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(str(src_meta), str(dst_meta))
            moved.append({'source': src_rel, 'target': dst_p.relative_to(ROOT).as_posix(), 'via': 'plan'})
            moved_set.add(src_rel)

    report = {'moved': moved, 'skipped': skipped}
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"Moved {len(moved)} files; skipped {len(skipped)}. Report: {OUT}")


if __name__ == '__main__':
    main()
