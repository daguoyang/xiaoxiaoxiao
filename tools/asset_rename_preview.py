#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Generate a preview mapping for asset renames based on ASSET_RENAME_PLAN.json
and filter by items flagged in assets_similarity_report.json (top_text_similarity).

- Reads plan from ./ASSET_RENAME_PLAN.json
- Reads report from ./assets_similarity_report.json
- Scans local ./assets/** files and computes suggested target paths
- Writes ./ASSET_RENAME_BATCH1_PREVIEW.json

No files are moved. This is a planning tool only.
"""

import json
import sys
import os
from glob import glob
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
PLAN = ROOT / 'ASSET_RENAME_PLAN.json'
REPORT = ROOT / 'assets_similarity_report.json'
OUT = ROOT / 'ASSET_RENAME_BATCH1_PREVIEW.json'


def load_json(p: Path):
    with p.open('r', encoding='utf-8') as f:
        return json.load(f)


def normalize_glob(pattern: str) -> str:
    # Convert repo-rooted paths into absolute glob
    # Expect patterns like 'assets/res/ui/Sprite/**'
    if pattern.startswith('assets/'):
        return str((ROOT / pattern).as_posix())
    # Allow plan patterns missing leading 'assets/'
    return str((ASSETS / pattern).as_posix())


def to_rel(p: Path) -> str:
    try:
        return p.relative_to(ROOT).as_posix()
    except Exception:
        return p.as_posix()


def compute_target(src_path: Path, from_pat: str, to_pat: str) -> Path:
    # Replace the leading from-root with to-root
    from_root = from_pat.split('**')[0]
    if not from_root:
        return Path(to_pat) / src_path.name
    # Normalize separators
    from_root = from_root.rstrip('/')
    src_str = to_rel(src_path)
    # Ensure both begin with 'assets/'
    if not from_root.startswith('assets/'):
        from_root = 'assets/' + from_root
    # Build target by replacing prefix
    if src_str.startswith(from_root):
        suffix = src_str[len(from_root):].lstrip('/')
        to_root = to_pat.rstrip('/')
        if not to_root.startswith('assets/'):
            to_root = 'assets/' + to_root
        return Path(to_root) / suffix
    # Fallback
    return Path(to_pat) / src_path.name


def load_flagged_set(report: Path) -> set:
    if not report.exists():
        return set()
    data = load_json(report)
    flagged = set()
    for item in data.get('top_text_similarity', []):
        f = item.get('file')
        if isinstance(f, str) and f:
            # Normalize to repo-relative path under assets
            flagged.add('assets/' + f.strip('/'))
    return flagged


def main():
    if not PLAN.exists():
        print('Plan not found:', PLAN, file=sys.stderr)
        sys.exit(1)

    plan = load_json(PLAN)
    groups = plan.get('groups', [])
    flagged = load_flagged_set(REPORT)

    mappings = []
    total_scanned = 0
    total_matched = 0

    for g in groups:
        from_pat = g.get('from')
        to_pat = g.get('to')
        if not from_pat or not to_pat:
            continue
        abs_glob = normalize_glob(from_pat)
        files = [Path(p) for p in glob(abs_glob, recursive=True)]
        files = [p for p in files if p.is_file()]
        total_scanned += len(files)
        # Prefer files that appear in the report
        files_sorted = sorted(files, key=lambda p: (to_rel(p) not in flagged, to_rel(p)))
        for src in files_sorted:
            rel_src = to_rel(src)
            # Prefer moving the actual asset when a .meta is flagged
            if rel_src.endswith('.meta'):
                asset_rel = rel_src[:-5]
                asset_abs = ROOT / asset_rel
                if asset_abs.exists():
                    # Suggest mapping for asset file; meta will be regenerated
                    tgt_asset = compute_target(asset_abs, from_pat, to_pat)
                    mappings.append({
                        'source': to_rel(asset_abs),
                        'target': tgt_asset.as_posix(),
                        'note': 'Move via Editor to regenerate .meta/UUID'
                    })
                    total_matched += 1
                    continue
            # Generic mapping
            tgt = compute_target(src, from_pat, to_pat)
            mappings.append({'source': rel_src, 'target': tgt.as_posix()})
            total_matched += 1

    # Deduplicate by source, keep first occurrence (report-prioritized)
    dedup = {}
    for m in mappings:
        dedup.setdefault(m['source'], m)
    final_list = list(dedup.values())

    out = {
        'summary': {
            'scanned_files': total_scanned,
            'suggested_moves': len(final_list),
            'report_flagged_count': len(flagged)
        },
        'mappings': final_list[:200],  # limit preview to 200 entries
        'note': 'Preview only. Execute in Cocos Editor to regenerate .meta/UUID properly.'
    }

    with OUT.open('w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print('Wrote preview:', to_rel(OUT))
    print('Scanned:', total_scanned, 'Suggested:', len(final_list))


if __name__ == '__main__':
    main()

