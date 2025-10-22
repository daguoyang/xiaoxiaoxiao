#!/usr/bin/env python3
"""
Remap top-level UUIDs for a provided allowlist of .meta files.

Usage:
  python3 targeted_uuid_remap_list.py assets/path/to/A.meta assets/path/to/B.meta ...

Behavior:
  - For each provided .meta, generate a new UUID and write back
  - Replace old->new across assets (*.prefab, *.scene, *.json)
  - Merge mapping into uuid_mapping_targeted.json
  - Write a small summary under analysis/
"""
import sys
import json
import uuid
from pathlib import Path

ROOT = Path('.')
ASSETS = ROOT / 'assets'
SKIP_DIRS = {'.git','node_modules','library','temp','build','.quarantine'}

def should_skip(p: Path) -> bool:
    return any(part in SKIP_DIRS for part in p.parts)

def load_meta(p: Path):
    try:
        return json.loads(p.read_text(encoding='utf-8'))
    except Exception:
        return None

def save_meta(p: Path, data: dict):
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')

def replace_in_assets(old: str, new: str):
    changed = []
    for f in ASSETS.rglob('*'):
        if f.is_dir() or should_skip(f):
            continue
        if f.suffix not in {'.prefab', '.scene', '.json'}:
            continue
        try:
            s = f.read_text(encoding='utf-8')
        except Exception:
            continue
        if old in s:
            s2 = s.replace(old, new)
            f.write_text(s2, encoding='utf-8')
            changed.append(str(f.relative_to(ROOT)))
    return changed

def merge_mapping(mapping: dict):
    out = ROOT / 'uuid_mapping_targeted.json'
    if out.exists():
        try:
            existing = json.loads(out.read_text(encoding='utf-8'))
            if isinstance(existing, dict):
                existing.update(mapping)
                mapping = existing
        except Exception:
            pass
    out.write_text(json.dumps(mapping, ensure_ascii=False, indent=2), encoding='utf-8')
    return out

def main():
    metas = [Path(p) for p in sys.argv[1:]]
    if not metas:
        print('Usage: python3 targeted_uuid_remap_list.py <meta1> <meta2> ...')
        sys.exit(1)

    mapping = {}
    summary = {}
    for mp in metas:
        if not mp.exists():
            print(f"⚠️  跳过（不存在）: {mp}")
            continue
        j = load_meta(mp)
        if not isinstance(j, dict):
            print(f"⚠️  跳过（无法解析）: {mp}")
            continue
        old = j.get('uuid')
        if not isinstance(old, str) or len(old) < 10:
            print(f"⚠️  跳过（无有效uuid）: {mp}")
            continue
        new = str(uuid.uuid4())
        j['uuid'] = new
        save_meta(mp, j)
        mapping[old] = new
        changed_files = replace_in_assets(old, new)
        summary[str(mp)] = {
            'old': old,
            'new': new,
            'updated_files_count': len(changed_files),
            'updated_files_sample': changed_files[:10]
        }
        print(f"✅ {mp.name}: {old} -> {new} | 引用更新 {len(changed_files)} 文件")

    if not mapping:
        print('ℹ️  未产生任何映射')
        return

    out = merge_mapping(mapping)
    print(f"映射合并至: {out} (新增 {len(mapping)} 项)")

    out_summary = ROOT / 'analysis' / 'uuid_remap_custom_summary.json'
    out_summary.parent.mkdir(parents=True, exist_ok=True)
    out_summary.write_text(json.dumps({'changes': summary}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"变更摘要: {out_summary}")
    print("后续操作: 删除 library/ 与 temp/，在 Creator 中 Reimport，并构建轻测。")

if __name__ == '__main__':
    main()

