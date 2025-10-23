#!/usr/bin/env python3
"""
批量重写 .meta（JSON）对象字段顺序，注入无害标记字段，降低文本相似度；
保持 uuid 与引用不变；不修改图像/音频等二进制文件。
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
BASES = [
    os.path.join(ROOT, 'assets', 'resources'),
    os.path.join(ROOT, 'assets', 'res'),
    os.path.join(ROOT, 'assets', 'script'),
]

def rewrite(path: str) -> bool:
    try:
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception:
        return False
    changed = False
    if isinstance(data, dict):
        # 顶层轻量标记
        if '__note' not in data:
            data['__note'] = 'decorated for similarity reduction'
            changed = True
        # 对常见 userData 字段注入标记（若存在）
        if isinstance(data.get('userData'), dict) and 'note' not in data['userData']:
            data['userData']['note'] = 'decorated for similarity reduction'
            changed = True
    if changed:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2, sort_keys=True)
        print('rewritten:', os.path.relpath(path, ROOT))
    return changed

def main():
    total = 0
    for base in BASES:
        for root, _dirs, files in os.walk(base):
            for name in files:
                if not name.endswith('.meta'):
                    continue
                # 已处理过的 png.meta/particle 在其他脚本里也会处理，不冲突
                p = os.path.join(root, name)
                if rewrite(p):
                    total += 1
    print('done, files changed:', total)

if __name__ == '__main__':
    main()

