#!/usr/bin/env python3
"""
Phase A: Safely regenerate UUIDs for 8 jpg metas under res/ui/Sprite/acheck/starfield-*.jpg.meta
and replace all occurrences across assets (prefab/scene/json/meta/ts/js/plist/mtl).

Outputs:
- uuid_phaseA_map.json: {old_uuid: new_uuid}
- uuid_phaseA_report.json: details of files modified and counts

This script is conservative: it only rewrites the 8 target .meta files' uuid field, and
performs plain-text replacement of old->new across text files under assets/.
"""
import os, json, uuid, re
from datetime import datetime

TARGET_FILES = [
    'assets/res/ui/Sprite/acheck/starfield-gamma-2.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-gamma-1.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-alpha-1.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-delta-1.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-beta-1.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-delta-2.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-beta-2.jpg.meta',
    'assets/res/ui/Sprite/acheck/starfield-alpha-2.jpg.meta',
]

TEXT_EXTS = {'.prefab', '.scene', '.json', '.meta', '.ts', '.js', '.mtl', '.plist'}

def load_uuid(meta_path):
    try:
        with open(meta_path, 'r', encoding='utf-8') as f:
            d=json.load(f)
        return d.get('uuid')
    except Exception:
        return None

def save_uuid(meta_path, new_uuid):
    with open(meta_path, 'r', encoding='utf-8') as f:
        d=json.load(f)
    d['uuid']=new_uuid
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)

def list_text_files(root='assets'):
    files=[]
    for r,_,fs in os.walk(root):
        for fn in fs:
            ext=os.path.splitext(fn)[1]
            if ext in TEXT_EXTS:
                files.append(os.path.join(r,fn))
    return files

def replace_in_file(path, mapping):
    try:
        with open(path,'r',encoding='utf-8') as f:
            s=f.read()
    except Exception:
        return 0
    orig=s
    total=0
    for old,new in mapping.items():
        if old in s:
            cnt=s.count(old)
            s=s.replace(old,new)
            total+=cnt
    if total>0 and s!=orig:
        with open(path,'w',encoding='utf-8') as f:
            f.write(s)
    return total

def main():
    # collect existing uuids
    mapping={}
    for p in TARGET_FILES:
        if not os.path.exists(p):
            print(f"❌ 缺失文件: {p}")
            continue
        old=load_uuid(p)
        if not old:
            print(f"❌ 无法读取UUID: {p}")
            continue
        new=str(uuid.uuid4())
        mapping[old]=new
    if not mapping:
        print('未生成任何映射，退出')
        return

    # update meta files first
    for p in TARGET_FILES:
        old=load_uuid(p)
        if old and old in mapping:
            save_uuid(p, mapping[old])
            print(f"  ✅ 更新 {p}: {old} -> {mapping[old]}")

    # replace across project
    modified=0
    files_changed=0
    per_file={}
    for path in list_text_files('assets'):
        c=replace_in_file(path, mapping)
        if c>0:
            files_changed+=1
            modified+=c
            per_file[path]=c
    ts=datetime.now().strftime('%Y%m%d_%H%M%S')
    map_file=f'uuid_phaseA_map_{ts}.json'
    rep_file=f'uuid_phaseA_report_{ts}.json'
    with open(map_file,'w',encoding='utf-8') as f:
        json.dump(mapping, f, ensure_ascii=False, indent=2)
    with open(rep_file,'w',encoding='utf-8') as f:
        json.dump({'mapping':mapping,'files_changed':files_changed,'total_replacements':modified,'details':per_file}, f, ensure_ascii=False, indent=2)
    print('\n📊 统计:')
    print('  替换总数:', modified)
    print('  修改文件:', files_changed)
    print('  映射表:', map_file)
    print('  报告:', rep_file)

if __name__=='__main__':
    main()

