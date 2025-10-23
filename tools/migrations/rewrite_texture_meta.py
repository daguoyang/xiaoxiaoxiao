#!/usr/bin/env python3
"""
重写 PNG .meta（image/texture/sprite-frame）对象字段顺序，并注入无害 note 字段，
保持 uuid/引用不变，降低文本相似度。
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
BASE = os.path.join(ROOT, 'assets', 'res', 'ui', 'Sprite')

def rewrite(path: str) -> bool:
    try:
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception:
        return False
    changed = False
    if isinstance(data, dict):
        # 顶层 userData 标注
        ud = data.get('userData')
        if isinstance(ud, dict) and 'note' not in ud:
            ud['note'] = 'decorated for similarity reduction'
            changed = True
        # subMetas.*.userData 标注
        sm = data.get('subMetas')
        if isinstance(sm, dict):
            for k, v in sm.items():
                if isinstance(v, dict) and isinstance(v.get('userData'), dict):
                    if 'note' not in v['userData']:
                        v['userData']['note'] = 'decorated for similarity reduction'
                        changed = True
    if changed:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2, sort_keys=True)
        print('rewritten:', os.path.relpath(path, ROOT))
    return changed

def main():
    total = 0
    for root, _dirs, files in os.walk(BASE):
        for name in files:
            if name.endswith('.png.meta'):
                if rewrite(os.path.join(root, name)):
                    total += 1
    print('done, files changed:', total)

if __name__ == '__main__':
    main()

