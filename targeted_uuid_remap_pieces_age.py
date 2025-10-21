#!/usr/bin/env python3
"""
Allowlisted UUID remap for low-risk assets:
- assets/resources/prefab/pieces/{block,grid,map,rocket,score}.prefab.meta
- assets/res/oldui/wxagency/age.png.meta

Actions per item:
- Read old top-level uuid from .meta
- Generate new uuid and write back
- Replace old->new across assets/*.prefab, *.scene, *.json
- Merge into uuid_mapping_targeted.json (create if missing)

After running:
- Delete library/ and temp/
- Reopen in Creator to reimport
"""

import json
import uuid
from pathlib import Path

ROOT = Path('.')
ASSETS = ROOT / 'assets'

ALLOWLIST = [
    ASSETS / 'resources/prefab/pieces/block.prefab.meta',
    ASSETS / 'resources/prefab/pieces/grid.prefab.meta',
    ASSETS / 'resources/prefab/pieces/map.prefab.meta',
    ASSETS / 'resources/prefab/pieces/rocket.prefab.meta',
    ASSETS / 'resources/prefab/pieces/score.prefab.meta',
    ASSETS / 'res/oldui/wxagency/age.png.meta',
]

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
    changes = {}
    mapping = {}

    for meta_path in ALLOWLIST:
        if not meta_path.exists():
            print(f"⚠️  跳过（不存在）: {meta_path}")
            continue
        j = load_meta(meta_path)
        if not isinstance(j, dict):
            print(f"⚠️  跳过（无法解析）: {meta_path}")
            continue
        old = j.get('uuid')
        if not isinstance(old, str) or len(old) < 10:
            print(f"⚠️  跳过（无有效uuid）: {meta_path}")
            continue
        new = str(uuid.uuid4())
        j['uuid'] = new
        save_meta(meta_path, j)
        mapping[old] = new
        changed_files = replace_in_assets(old, new)
        changes[str(meta_path.relative_to(ROOT))] = {
            'old': old,
            'new': new,
            'updated_files_count': len(changed_files),
            'updated_files_sample': changed_files[:10],
        }
        print(f"✅ {meta_path.name}: {old} -> {new} | 引用更新 {len(changed_files)} 文件")

    if not mapping:
        print('ℹ️  未产生任何映射（可能清单文件不存在或不可解析）')
        return

    out = merge_mapping(mapping)
    print(f"\n映射合并至: {out} (新增 {len(mapping)} 项)")

    summary = ROOT / 'analysis' / 'uuid_remap_pieces_age_summary.json'
    summary.parent.mkdir(parents=True, exist_ok=True)
    summary.write_text(json.dumps({'changes': changes}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"变更摘要: {summary}")
    print("\n后续操作: 删除 library/ 与 temp/，重开 Creator 以 Reimport，并构建轻测。")

if __name__ == '__main__':
    main()

