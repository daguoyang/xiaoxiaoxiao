#!/usr/bin/env python3
"""
目标化 UUID 重建（保守版）

仅修改与源码重复的：
  1) 脚本 .ts.meta（assets/script 下）
     - 生成新 uuid，写回 .meta
     - 不尝试改 prefab 内的 __type__；交给 Creator 重新导入重建

  2) 预制体 .prefab.meta（assets/resources/prefab 下）
     - 生成新 uuid，写回 .meta
     - 同时在 assets/ 内做原始 uuid → 新 uuid 的字符串替换（.prefab/.scene/.json）

不触碰：/ui/ 精灵图、场景 .scene.meta 顶层 uuid、图片纹理等

执行完毕后：需要删除 library/temp，打开 Creator 让其重新导入
"""

import json
import uuid
from pathlib import Path

BASE = Path('/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5')
TGT = Path('.')
EX = {'.git','node_modules','library','temp','build','.quarantine'}

def skip(p: Path) -> bool:
    return any(x in p.parts for x in EX)

def load_meta(p: Path):
    try:
        return json.loads(p.read_text(encoding='utf-8'))
    except Exception:
        return None

def save_meta(p: Path, data: dict):
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')

def collect_top_meta(root: Path):
    m={}
    for f in root.rglob('*.meta'):
        if skip(f):
            continue
        d=load_meta(f)
        if not isinstance(d, dict):
            continue
        u=d.get('uuid')
        if isinstance(u, str):
            m[u]=f
    return m

def replace_in_text_files(root: Path, old: str, new: str):
    count_files=0
    count_repl=0
    for f in root.rglob('*'):
        if f.is_dir() or skip(f):
            continue
        if f.suffix not in {'.prefab','.scene','.json'}:
            continue
        try:
            s=f.read_text(encoding='utf-8')
        except Exception:
            continue
        if old in s:
            s2=s.replace(old, new)
            f.write_text(s2, encoding='utf-8')
            count_files+=1
            count_repl+=1
    return count_files, count_repl

def main():
    base = collect_top_meta(BASE)
    tgt = collect_top_meta(TGT)
    inter = set(base.keys()) & set(tgt.keys())
    print(f'发现交集: {len(inter)}')

    to_change_scripts=[]
    to_change_prefabs=[]
    for u in inter:
        p = tgt[u]
        rel = str(p)
        if ('/assets/script/' in rel or rel.startswith('assets/script/')) and rel.endswith('.ts.meta'):
            to_change_scripts.append((u,p))
        elif ('/assets/resources/prefab/' in rel or rel.startswith('assets/resources/prefab/')) and rel.endswith('.prefab.meta'):
            to_change_prefabs.append((u,p))

    print(f'脚本 .meta 需要改: {len(to_change_scripts)}')
    print(f'预制体 .meta 需要改: {len(to_change_prefabs)}')

    mapping={}
    # 1) 脚本 .ts.meta：只改顶层 uuid
    for old, path in to_change_scripts:
        d=load_meta(path)
        if not d: continue
        new=str(uuid.uuid4())
        d['uuid']=new
        save_meta(path,d)
        mapping[old]=new
        print(f'[script] {path.name}: {old} -> {new}')

    # 2) 预制体 .prefab.meta：改顶层 uuid + 全项目引用替换
    for old, path in to_change_prefabs:
        d=load_meta(path)
        if not d: continue
        new=str(uuid.uuid4())
        d['uuid']=new
        save_meta(path,d)
        mapping[old]=new
        files,repl=replace_in_text_files(TGT/ 'assets', old, new)
        print(f'[prefab] {path.name}: {old} -> {new} | 替换 {files} 文件')

    # 保存映射
    out=TGT/f'uuid_mapping_targeted.json'
    out.write_text(json.dumps(mapping, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'映射已保存: {out} (共 {len(mapping)} 项)')

    print('\n下一步: 删除 library/ 与 temp/，在 Creator 中重新打开项目以重建脚本 __type__，然后重新构建。')

if __name__=='__main__':
    main()
