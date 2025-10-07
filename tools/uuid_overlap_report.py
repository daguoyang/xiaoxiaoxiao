#!/usr/bin/env python3
from __future__ import annotations
import re
from pathlib import Path
from collections import Counter, defaultdict

UUID_RE = re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")

def collect_uuids(root: Path, exclude_quarantine: bool) -> set[str]:
    out = set()
    for p in root.rglob('*'):
        if not p.is_file():
            continue
        if exclude_quarantine and '.quarantine' in p.parts:
            continue
        try:
            s = p.read_text(errors='ignore')
        except Exception:
            continue
        out.update(UUID_RE.findall(s))
    return out

def find_usages(root: Path, uuids: set[str]) -> dict[str, list[str]]:
    m = defaultdict(list)
    for p in root.rglob('*'):
        if not p.is_file():
            continue
        if '.quarantine' in p.parts:
            continue
        try:
            s = p.read_text(errors='ignore')
        except Exception:
            continue
        hits = set(UUID_RE.findall(s)) & uuids
        for u in hits:
            m[u].append(str(p))
    return m

def main():
    target_root = Path('.')
    baseline_root = Path('.quarantine/糖果消消乐-经典三消3.8 5')
    T = collect_uuids(target_root, exclude_quarantine=True)
    B = collect_uuids(baseline_root, exclude_quarantine=False)
    inter = T & B
    print(f"target UUIDs: {len(T)} baseline UUIDs: {len(B)} overlap: {len(inter)}")
    usages = find_usages(target_root, inter)
    # Top by usage count
    top = sorted(((u, len(files)) for u, files in usages.items()), key=lambda x: x[1], reverse=True)[:50]
    for u, cnt in top:
        print(f"{u}\t{cnt}")
        for f in usages[u][:5]:
            print(f"  - {f}")

if __name__ == '__main__':
    main()

