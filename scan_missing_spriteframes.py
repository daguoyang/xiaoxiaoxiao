#!/usr/bin/env python3
"""
扫描项目中 Prefab/Scene/Anim 文件里引用的 SpriteFrame，列出所有丢失（Missing Asset）的条目。

输出: missing_spriteframes_report.json
  {
    "summary": {"files": N, "missing": M},
    "entries": [
       {"file": "assets/.../mainMenu.prefab", "items": [
           {"node": "home", "uuid": "...", "line": 123}, ...
       ]},
       ...
    ]
  }
"""

import json
from pathlib import Path
import re

EXCLUDE_DIRS = {'.git', 'library', 'temp', 'build', '.quarantine', 'node_modules'}
ROOT = Path('.')

def should_skip(path: Path) -> bool:
    parts = set(path.parts)
    if parts & EXCLUDE_DIRS:
        return True
    for p in parts:
        if p.startswith('uuid_backup') or p.startswith('prefab_fix_backup_') or p.startswith('source_snapshot_'):
            return True
    return False

def collect_all_asset_uuids() -> set:
    """收集 assets 下所有 .meta 顶层 uuid 和 subMetas uuid（SpriteFrame等子资源）"""
    uuids = set()
    for meta in (ROOT / 'assets').rglob('*.meta'):
        if should_skip(meta):
            continue
        try:
            j = json.load(open(meta, 'r', encoding='utf-8'))
        except Exception:
            continue
        u = j.get('uuid')
        if isinstance(u, str):
            uuids.add(u)
        sm = j.get('subMetas')
        if isinstance(sm, dict):
            for v in sm.values():
                su = v.get('uuid') if isinstance(v, dict) else None
                if isinstance(su, str):
                    uuids.add(su)
    return uuids

def index_nodes(objs):
    """返回 id -> nodeName 映射（仅 cc.Node）"""
    id_to_name = {}
    for idx, o in enumerate(objs):
        try:
            if isinstance(o, dict) and o.get('__type__') == 'cc.Node':
                id_to_name[idx] = o.get('_name') or ''
        except Exception:
            pass
    return id_to_name

def scan_file_for_missing_spriteframes(path: Path, valid_uuids: set):
    """解析 Cocos 3.x prefab/scene json 数组，找 cc.Sprite.spriteFrame.__uuid__ 丢失的情况"""
    try:
        text = path.read_text(encoding='utf-8')
        data = json.loads(text)
        if not isinstance(data, list):
            return []
    except Exception:
        # 退化：粗略用正则扫描 spriteFrame 字段
        items = []
        for m in re.finditer(r'"spriteFrame"\s*:\s*\{[^}]*"__uuid__"\s*:\s*"([^"]+)"', text):
            u = m.group(1)
            if u not in valid_uuids:
                items.append({"node": "?", "uuid": u, "line": text.count('\n', 0, m.start())+1})
        return items

    id_to_name = index_nodes(data)
    missing = []
    for idx, o in enumerate(data):
        if not isinstance(o, dict):
            continue
        if o.get('__type__') != 'cc.Sprite':
            continue
        sf = o.get('spriteFrame')
        # sf 可能为 null/{} 或没有 __uuid__，都视为缺图
        if not isinstance(sf, dict) or not isinstance(sf.get('__uuid__'), str):
            node_ref = o.get('node')
            node_name = '?'
            if isinstance(node_ref, dict) and isinstance(node_ref.get('__id__'), int):
                node_name = id_to_name.get(node_ref['__id__'], '?')
            missing.append({"node": node_name, "uuid": None, "line": None})
            continue
        u = sf.get('__uuid__')
        if u not in valid_uuids:
            node_ref = o.get('node')
            node_name = '?'
            if isinstance(node_ref, dict) and isinstance(node_ref.get('__id__'), int):
                node_name = id_to_name.get(node_ref['__id__'], '?')
        
            # 估算行号（仅用于定位，非精确）
            try:
                text = text if isinstance(text, str) else path.read_text(encoding='utf-8')
                pos = text.find(u)
                line = text.count('\n', 0, pos) + 1 if pos >= 0 else None
            except Exception:
                line = None

            missing.append({"node": node_name, "uuid": u, "line": line})
    return missing

def main():
    valid_uuids = collect_all_asset_uuids()
    report = {"summary": {"files": 0, "missing": 0}, "entries": []}

    targets = []
    for ext in ('.prefab', '.scene', '.anim'):
        for f in (ROOT / 'assets').rglob(f'*{ext}'):
            if should_skip(f):
                continue
            targets.append(f)

    for f in sorted(targets):
        items = scan_file_for_missing_spriteframes(f, valid_uuids)
        if items:
            report['entries'].append({"file": str(f), "items": items})

    report['summary']['files'] = len(report['entries'])
    report['summary']['missing'] = sum(len(e['items']) for e in report['entries'])

    out = ROOT / 'missing_spriteframes_report.json'
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"生成报告: {out}  ->  有 {report['summary']['files']} 个文件存在缺图，共 {report['summary']['missing']} 处")

if __name__ == '__main__':
    main()
