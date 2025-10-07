#!/usr/bin/env python3
from __future__ import annotations
import re, json, uuid
from pathlib import Path
from typing import Dict, Set

UUID_RE = re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")

TARGET_ROOT = Path('.')
BASELINE_ROOT = Path('.quarantine/糖果消消乐-经典三消3.8 5')

def collect_uuids(root: Path, exclude_quarantine: bool) -> Set[str]:
    out=set()
    for p in root.rglob('*'):
        if not p.is_file():
            continue
        if exclude_quarantine and '.quarantine' in p.parts:
            continue
        try:
            s=p.read_text(errors='ignore')
        except Exception:
            continue
        out.update(UUID_RE.findall(s))
    return out

def build_usage_index(root: Path, uuids: Set[str]) -> Dict[str, Set[Path]]:
    idx = {u:set() for u in uuids}
    for p in root.rglob('*'):
        if not p.is_file():
            continue
        if '.quarantine' in p.parts:
            continue
        try:
            s=p.read_text(errors='ignore')
        except Exception:
            continue
        hits = set(UUID_RE.findall(s)) & uuids
        for u in hits:
            idx[u].add(p)
    return idx

def plan_mapping(overlap: Set[str]) -> Dict[str,str]:
    mapping={}
    for u in overlap:
        mapping[u]=str(uuid.uuid4())
    return mapping

def apply_mapping(mapping: Dict[str,str], root: Path):
    for p in root.rglob('*'):
        if not p.is_file():
            continue
        if '.quarantine' in p.parts:
            continue
        try:
            s=p.read_text(errors='ignore')
        except Exception:
            continue
        replaced=False
        for old,new in mapping.items():
            if old in s:
                s=s.replace(old,new)
                replaced=True
        if replaced:
            p.write_text(s, encoding='utf-8')

def main():
    T=collect_uuids(TARGET_ROOT, True)
    B=collect_uuids(BASELINE_ROOT, False)
    overlap=T & B
    usage=build_usage_index(TARGET_ROOT, overlap)
    # Build mapping (dry-run): not applied, for review
    mapping = plan_mapping(overlap)
    outdir = Path('tools/uuid_remap')
    outdir.mkdir(parents=True, exist_ok=True)
    Path(outdir/'mapping_dry_run.json').write_text(json.dumps(mapping, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    # Detailed report of affected files per UUID
    detailed = {u: sorted([str(p) for p in ps]) for u,ps in usage.items()}
    Path(outdir/'affected_files.json').write_text(json.dumps(detailed, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    # Summary
    report={'target_uuid_count':len(T),'baseline_uuid_count':len(B),'overlap_count':len(overlap)}
    Path('uuid_overlap_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({'summary':report, 'outputs':{'mapping':'tools/uuid_remap/mapping_dry_run.json','affected':'tools/uuid_remap/affected_files.json'}}, ensure_ascii=False))
    print('Dry-run only. Ready to apply after your confirmation.')

if __name__=='__main__':
    main()
