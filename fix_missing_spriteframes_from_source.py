#!/usr/bin/env python3
"""
根据源码工程的 Prefab，自动修复目标工程里 SpriteFrame 丢失的问题：

- 对比相同相对路径的 prefab（assets 下的路径一致）
- 以“节点名 → 源 prefab 中对应 cc.Sprite 的 spriteFrame.__uuid__”为准
- 将 uuid 通过 uuid_mapping_phase3.json 做前缀映射（old@xxxx → new@xxxx）
- 写回目标 prefab 的 spriteFrame.__uuid__

输出：fix_spriteframes_report.json（修改统计 + 未能修复的条目）
"""

from pathlib import Path
import json
import re

TARGET = Path('.')
BASE = Path('/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5')

EXCLUDE_DIRS = {'.git', 'library', 'temp', 'build', '.quarantine', 'node_modules'}


def should_skip(p: Path) -> bool:
    parts = set(p.parts)
    if parts & EXCLUDE_DIRS:
        return True
    for s in parts:
        if s.startswith('uuid_backup') or s.startswith('prefab_fix_backup_') or s.startswith('source_snapshot_'):
            return True
    return False


def load_json(path: Path):
    try:
        return json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return None


def node_index(objs):
    """返回 id->name 映射（仅 cc.Node）"""
    id2name = {}
    for i, o in enumerate(objs or []):
        if isinstance(o, dict) and o.get('__type__') == 'cc.Node':
            id2name[i] = o.get('_name') or ''
    return id2name


def collect_spriteframes_by_node(objs):
    """从 prefab json 数组里收集：nodeName -> [uuid1, uuid2,...]"""
    id2name = node_index(objs)
    mapping = {}
    for o in objs or []:
        if not isinstance(o, dict):
            continue
        if o.get('__type__') != 'cc.Sprite':
            continue
        node_ref = o.get('node')
        if not (isinstance(node_ref, dict) and isinstance(node_ref.get('__id__'), int)):
            continue
        node_name = id2name.get(node_ref['__id__']) or '?'
        sf = o.get('spriteFrame')
        if not isinstance(sf, dict):
            continue
        u = sf.get('__uuid__')
        if not isinstance(u, str):
            continue
        mapping.setdefault(node_name, []).append(u)
    return mapping


def collect_valid_uuids(root: Path) -> set:
    uuids = set()
    for meta in (root / 'assets').rglob('*.meta'):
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
                if isinstance(v, dict):
                    su = v.get('uuid')
                    if isinstance(su, str):
                        uuids.add(su)
    return uuids


def load_phase3_map(root: Path):
    mp = root / 'uuid_mapping_phase3.json'
    if not mp.exists():
        return {}
    try:
        d = json.loads(mp.read_text(encoding='utf-8'))
        return {k.lower(): v.lower() for k, v in d.items()}
    except Exception:
        return {}


def build_uuid_relpath_index(root: Path):
    """返回两个索引：
    - top_uuid -> relative path of asset.meta
    - relative path -> top_uuid
    仅针对 assets 下的 .meta 顶层 uuid
    """
    top_to_rel = {}
    rel_to_top = {}
    base_assets = root / 'assets'
    for meta in base_assets.rglob('*.meta'):
        try:
            j = json.load(open(meta, 'r', encoding='utf-8'))
            u = j.get('uuid')
            if isinstance(u, str):
                rel = str(meta.relative_to(root))
                top_to_rel[u] = rel
                rel_to_top[rel] = u
        except Exception:
            continue
    return top_to_rel, rel_to_top


def translate_uuid_by_rel(u: str, base_top_to_rel: dict, target_rel_to_top: dict) -> str:
    """按照相对路径把 base 的 uuid 映射到 target：
    - 把 base 的 top uuid（或 top@suffix）转换成 target 的对应 top（或 top@suffix）
    - 若找不到对应相对路径，返回原值
    """
    if not isinstance(u, str):
        return u
    if '@' in u:
        pre, suf = u.split('@', 1)
        rel = base_top_to_rel.get(pre)
        if not rel:
            return u
        ttop = target_rel_to_top.get(rel)
        if not ttop:
            return u
        return f"{ttop}@{suf}"
    # no suffix
    rel = base_top_to_rel.get(u)
    if not rel:
        return u
    ttop = target_rel_to_top.get(rel)
    return ttop or u


def translate_uuid(u: str, phase3: dict) -> str:
    """将 old@xxx 里的 old 按 phase3 映射到 new@xxx；普通 uuid 直接映射或原样返回"""
    if not isinstance(u, str):
        return u
    if '@' in u:
        pre, suf = u.split('@', 1)
        new_pre = phase3.get(pre.lower(), pre)
        return f"{new_pre}@{suf}"
    return phase3.get(u.lower(), u)


def fix_target_prefab(target_prefab: Path, base_prefab: Path, valid_uuids: set, phase3: dict,
                      base_top_to_rel: dict, target_rel_to_top: dict, force: bool=False):
    tjson = load_json(target_prefab)
    bjson = load_json(base_prefab)
    if not (isinstance(tjson, list) and isinstance(bjson, list)):
        return 0, []

    id2name_t = node_index(tjson)
    src_map = collect_spriteframes_by_node(bjson)

    changed = 0
    logs = []
    for i, o in enumerate(tjson):
        if not isinstance(o, dict) or o.get('__type__') != 'cc.Sprite':
            continue
        node_ref = o.get('node')
        if not (isinstance(node_ref, dict) and isinstance(node_ref.get('__id__'), int)):
            continue
        node_name = id2name_t.get(node_ref['__id__'], '?')
        sf = o.get('spriteFrame')
        need_fix = (not isinstance(sf, dict)) or (not isinstance(sf.get('__uuid__'), str))
        if not need_fix:
            # 也处理无效 uuid 的情况
            if sf['__uuid__'] not in valid_uuids:
                need_fix = True

        if not need_fix:
            continue

        candidates = src_map.get(node_name)
        if not candidates:
            # 找不到同名节点，跳过
            if not force:
                continue
            # 强制模式：无法按节点名匹配时，跳过（安全起见不乱填）
            continue
        # 取第一个候选
        src_uuid = candidates[0]
        # 先按 Phase3 映射，再按相对路径映射补强
        new_uuid = translate_uuid(src_uuid, phase3)
        new_uuid = translate_uuid_by_rel(new_uuid, base_top_to_rel, target_rel_to_top)
        if new_uuid not in valid_uuids:
            # 目标资源中不存在，放弃
            logs.append({"node": node_name, "src_uuid": src_uuid, "translated": new_uuid, "reason": "uuid_not_found_in_target"})
            continue

        # 写回
        if not isinstance(o.get('spriteFrame'), dict):
            o['spriteFrame'] = {}
        o['spriteFrame']['__uuid__'] = new_uuid
        changed += 1
        logs.append({"node": node_name, "use_uuid": new_uuid})

    if changed:
        try:
            target_prefab.write_text(json.dumps(tjson, ensure_ascii=False, indent=2), encoding='utf-8')
        except Exception:
            pass

    return changed, logs


def main():
    report = {"changed_files": [], "unmapped": [], "summary": {"files": 0, "replaced": 0}}
    valid_uuids = collect_valid_uuids(TARGET)
    phase3 = load_phase3_map(TARGET)
    b_top_to_rel, _ = build_uuid_relpath_index(BASE)
    _, t_rel_to_top = build_uuid_relpath_index(TARGET)

    # 如果没有缺图报告，则尝试生成
    msr = TARGET / 'missing_spriteframes_report.json'
    if not msr.exists():
        print('missing_spriteframes_report.json 不存在，请先运行 scan_missing_spriteframes.py')
        return
    data = json.loads(msr.read_text(encoding='utf-8'))

    for entry in data.get('entries', []):
        f = Path(entry['file'])
        if not f.exists():
            continue
        # 寻找源码中的相同相对路径
        rel = f.relative_to(TARGET)
        base_prefab = BASE / rel
        if not base_prefab.exists():
            report['unmapped'].append({"file": str(f), "reason": "base_prefab_not_found"})
            continue

        c, logs = fix_target_prefab(f, base_prefab, valid_uuids, phase3, b_top_to_rel, t_rel_to_top, force=True)
        if c:
            report['changed_files'].append({"file": str(f), "count": c, "logs": logs[:10]})
            report['summary']['files'] += 1
            report['summary']['replaced'] += c

    out = TARGET / 'fix_spriteframes_report.json'
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"修复完成: 修改 {report['summary']['files']} 个文件，共替换 {report['summary']['replaced']} 处。报告: {out}")


if __name__ == '__main__':
    main()
