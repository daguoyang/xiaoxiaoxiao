#!/usr/bin/env python3
"""
修复已知的 Prefab 引用缺失 UUID（安全资源：anim/particle），以防止加载期报错。

映射：
  exchange.anim          e5d93832-7f41-40ec-a940-a46acb1ed7b0 -> d5b1afc7-be6c-47a2-938a-ffa659197098
  star.plist             a81c94d7-a01e-4cfe-bb6c-8ef2f4bb676e -> 50f27903-b5b9-442b-b868-0111ed355b9c
  particle_falling.plist c6fe799c-74d8-4266-8654-895009ff78d9 -> b889f35b-db12-4c54-a18c-f5a4372f8cf8
  map_light_3.plist      25a34638-b987-41fe-aef1-6887da211a3f -> 2fd27415-cda4-4cd4-a2b3-aa2eb2735a7e
  streak.plist           affdb9d5-e5cd-4d91-bd87-f0a82c07abf8 -> 68c0c8a3-8fa0-42c9-aedb-9d3939377b20

目标：只替换源码中的 .prefab/.scene/.json/.meta/.ts/.js 文本文件；生成备份与报告。
"""
import os, json, shutil, re
from datetime import datetime

ROOT = 'assets'
EXTS = {'.prefab', '.scene', '.json', '.meta', '.ts', '.js'}
MAP = {
    'e5d93832-7f41-40ec-a940-a46acb1ed7b0': 'd5b1afc7-be6c-47a2-938a-ffa659197098',
    'a81c94d7-a01e-4cfe-bb6c-8ef2f4bb676e': '50f27903-b5b9-442b-b868-0111ed355b9c',
    'c6fe799c-74d8-4266-8654-895009ff78d9': 'b889f35b-db12-4c54-a18c-f5a4372f8cf8',
    '25a34638-b987-41fe-aef1-6887da211a3f': '2fd27415-cda4-4cd4-a2b3-aa2eb2735a7e',
    'affdb9d5-e5cd-4d91-bd87-f0a82c07abf8': '68c0c8a3-8fa0-42c9-aedb-9d3939377b20',
}

def files(root):
    for r,_,fs in os.walk(root):
        for f in fs:
            if os.path.splitext(f)[1] in EXTS:
                yield os.path.join(r,f)

def backup(fp, backup_root):
    rel = os.path.relpath(fp, '.')
    dst = os.path.join(backup_root, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(fp, dst)

def main():
    ts = datetime.now().strftime('%Y%m%d_%H%M%S')
    backup_root = os.path.join('uuid_backup', f'fix_missing_prefab_refs_{ts}')
    os.makedirs(backup_root, exist_ok=True)
    stats = { 'files_scanned':0, 'files_modified':0, 'total_replacements':0 }

    for fp in files(ROOT):
        try:
            s = open(fp,'r',encoding='utf-8').read()
        except Exception:
            continue
        stats['files_scanned'] += 1
        new = s
        local_repl = 0
        for old,newu in MAP.items():
            if old in new:
                local_repl += new.count(old)
                new = new.replace(old,newu)
        if new != s:
            backup(fp, backup_root)
            open(fp,'w',encoding='utf-8').write(new)
            stats['files_modified'] += 1
            stats['total_replacements'] += local_repl
            print(f'  ✅ {fp} ({local_repl} replacements)')

    rep = os.path.join(backup_root, 'report.json')
    open(rep,'w',encoding='utf-8').write(json.dumps({'mapping':MAP,'stats':stats},ensure_ascii=False,indent=2))
    print('\n📊', json.dumps(stats,ensure_ascii=False))
    print('备份:', backup_root)

if __name__=='__main__':
    main()

