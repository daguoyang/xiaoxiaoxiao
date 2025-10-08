#!/usr/bin/env python3
"""
生成“剩余重叠UUID”的映射表（仅生成，不修改源码）。
用途：用于构建后 post_build_uuid_replace.js 的一次性替换，避免触碰源码的 prefab/script/scene。

规则：
- 基线：/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5/assets
- 目标：当前工程 assets/
- 取二者交集（重叠UUID），并排除已经在 Phase A/B 中处理过的 uuid（通过查找 uuid_phaseA_map_*.json、uuid_sound_batch_map_*.json 进行排除）。
- 输出：uuid_remaining_map_<ts>.json（{old_uuid: new_uuid}）
"""
import os, json, uuid, glob
from datetime import datetime

BASE = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5/assets"
TARGET = 'assets'

def collect_uuids(root):
    s=set()
    for r,_,fs in os.walk(root):
        for f in fs:
            if f.endswith('.meta'):
                p=os.path.join(r,f)
                try:
                    d=json.load(open(p,'r',encoding='utf-8'))
                    u=d.get('uuid')
                    if u: s.add(u)
                except: pass
    return s

def load_prev_maps():
    prev={}
    for pattern in ['uuid_phaseA_map_*.json','uuid_sound_batch_map_*.json']:
        for fp in glob.glob(pattern):
            try:
                m=json.load(open(fp,'r',encoding='utf-8'))
                prev.update(m)
            except: pass
    return prev

def main():
    base=collect_uuids(BASE)
    tgt=collect_uuids(TARGET)
    overlap=base & tgt
    prev=load_prev_maps()
    # 排除已处理旧uuid
    remain=[u for u in overlap if u not in prev]
    mapping={u:str(uuid.uuid4()) for u in remain}
    ts=datetime.now().strftime('%Y%m%d_%H%M%S')
    out=f'uuid_remaining_map_{ts}.json'
    json.dump(mapping, open(out,'w',encoding='utf-8'), ensure_ascii=False, indent=2)
    print('重叠总数:', len(overlap))
    print('已处理旧uuid:', len(prev))
    print('本次生成映射:', len(mapping))
    print('映射表:', out)

if __name__=='__main__':
    main()
