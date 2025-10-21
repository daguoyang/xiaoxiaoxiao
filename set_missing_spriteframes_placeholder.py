#!/usr/bin/env python3
"""
将所有 prefab/scene/anim 中丢失或无效的 SpriteFrame 统一替换为一个占位图。

占位图默认：assets/resources/ui/Sprite/acheck/functionbg_3btn.png 的 spriteFrame uuid

使用前建议先运行 scan_missing_spriteframes.py 生成报告。
"""

from pathlib import Path
import json

ROOT = Path('.')
PLACEHOLDER_META = ROOT / 'assets/resources/ui/Sprite/acheck/functionbg_3btn.png.meta'


def load_placeholder_uuid():
    j = json.loads(PLACEHOLDER_META.read_text(encoding='utf-8'))
    sm = j.get('subMetas', {})
    for v in sm.values():
        if isinstance(v, dict) and v.get('importer') == 'sprite-frame':
            u = v.get('uuid')
            if isinstance(u, str):
                return u
    raise RuntimeError('未找到占位 SpriteFrame uuid')


def load_valid_uuids():
    uuids = set()
    for meta in (ROOT / 'assets').rglob('*.meta'):
        try:
            j = json.loads(meta.read_text(encoding='utf-8'))
        except Exception:
            continue
        u = j.get('uuid')
        if isinstance(u, str):
            uuids.add(u)
        sm = j.get('subMetas')
        if isinstance(sm, dict):
            for v in sm.values():
                if isinstance(v, dict):
                    su = v.get('uuid')
                    if isinstance(su, str):
                        uuids.add(su)
    return uuids


def index_nodes(objs):
    m = {}
    for i, o in enumerate(objs):
        if isinstance(o, dict) and o.get('__type__') == 'cc.Node':
            m[i] = o.get('_name') or ''
    return m


def fix_file(p: Path, placeholder_uuid: str, valid_uuids: set):
    try:
        data = json.loads(p.read_text(encoding='utf-8'))
    except Exception:
        return 0
    if not isinstance(data, list):
        return 0
    id2name = index_nodes(data)
    changed = 0
    for o in data:
        if not isinstance(o, dict) or o.get('__type__') != 'cc.Sprite':
            continue
        sf = o.get('spriteFrame')
        bad = False
        if not isinstance(sf, dict) or not isinstance(sf.get('__uuid__'), str):
            bad = True
        else:
            if sf['__uuid__'] not in valid_uuids:
                bad = True
        if bad:
            if not isinstance(o.get('spriteFrame'), dict):
                o['spriteFrame'] = {}
            o['spriteFrame']['__uuid__'] = placeholder_uuid
            changed += 1
    if changed:
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    return changed


def main():
    placeholder = load_placeholder_uuid()
    valid = load_valid_uuids()
    total = 0
    files = 0
    for ext in ('.prefab', '.scene', '.anim'):
        for f in (ROOT / 'assets').rglob(f'*{ext}'):
            c = fix_file(f, placeholder, valid)
            if c:
                files += 1
                total += c
    print(f'占位替换完成：修改 {files} 个文件，共替换 {total} 处')


if __name__ == '__main__':
    main()

