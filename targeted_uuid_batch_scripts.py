#!/usr/bin/env python3
"""
分批修改与源码重复的 .ts.meta（仅脚本），不触碰 UI/Prefab/Scene。

策略：
- 只选择 assets/script/**/*.ts.meta 中与源码 UUID 重复的文件
- 排除 UI 相关目录：game/ui、game/views、game/ui/item
- 优先包含：core、helpers、definitions、utils、platform、net、wx 等
- 默认 batch_size=10，可通过命令行参数覆盖

执行后：
- 仅修改 .meta 顶层 uuid；不替换任何 prefab/scene 引用
- 输出映射到 uuid_mapping_batch_scripts.json
- 建议删除 library/temp 并在 Creator 中重新打开项目以重建脚本映射
"""

import argparse
import json
import uuid
from pathlib import Path

BASE = Path('/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5')
TGT = Path('.')
EX = {'.git','node_modules','library','temp','build','.quarantine'}


def skip(p: Path) -> bool:
    return any(x in p.parts for x in EX)


def collect_top_meta(root: Path):
    m={}
    for f in root.rglob('*.meta'):
        if skip(f):
            continue
        try:
            j=json.loads(f.read_text(encoding='utf-8'))
        except Exception:
            continue
        u=j.get('uuid')
        if isinstance(u, str):
            m[u]=f
    return m


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--batch', type=int, default=10, help='batch size (default 10)')
    args=ap.parse_args()

    base = collect_top_meta(BASE)
    tgt = collect_top_meta(TGT)
    inter = set(base.keys()) & set(tgt.keys())

    # 只挑脚本 .ts.meta
    cand=[]
    for u in inter:
        p=tgt[u]
        s=str(p)
        if (('assets/script/' in s or s.startswith('assets/script')) and s.endswith('.ts.meta')):
            # 过滤 UI 相关
            if any(seg in s for seg in ['game/ui/', 'game/views/', 'game/ui/item']):
                continue
            cand.append((s,u,p))

    # 排序：按照目录优先级
    priority = ['helpers','core','definitions','utils','platform','net','wx']
    def score(path):
        for i, seg in enumerate(priority):
            if f'/{seg}/' in path or path.endswith(f'/{seg}.ts.meta'):
                return i
        return len(priority)+1

    cand.sort(key=lambda x: (score(x[0]), x[0]))
    batch=cand[:args.batch]

    if not batch:
        print('无可处理的脚本 .meta 重复项（或已被排除 UI）')
        return

    mapping={}
    for path,u,p in [(c[0],c[1],c[2]) for c in batch]:
        try:
            j=json.loads(p.read_text(encoding='utf-8'))
        except Exception:
            continue
        new=str(uuid.uuid4())
        j['uuid']=new
        p.write_text(json.dumps(j, ensure_ascii=False, indent=2), encoding='utf-8')
        mapping[u]=new
        print(f'[script] {Path(path).name}: {u} -> {new}')

    out=TGT/'uuid_mapping_batch_scripts.json'
    out.write_text(json.dumps(mapping, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'批次完成: {len(mapping)} 项，映射写入 {out}')
    print('下一步：删除 library/temp 并在 Creator 中重新打开项目以重建脚本映射。')


if __name__=='__main__':
    main()

