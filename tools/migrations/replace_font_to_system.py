#!/usr/bin/env python3
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
ASSETS = os.path.join(ROOT, 'assets')

# 当前项目中 AguBlack.ttf.meta 的 UUID（从仓库检索得出）
AGU_TTF_UUID = '9ee92600-9776-4247-a450-855f1d3d40b0'

def is_prefab_or_scene(path: str) -> bool:
    return path.endswith('.prefab') or path.endswith('.scene')

def walk_files(base):
    for root, _dirs, files in os.walk(base):
        for f in files:
            p = os.path.join(root, f)
            if is_prefab_or_scene(p):
                yield p

def process_file(p: str) -> bool:
    try:
        with open(p, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception:
        return False

    changed = False
    # 统一处理所有对象中 cc.Label 的 _font 字段
    if isinstance(data, list):
        for obj in data:
            if isinstance(obj, dict) and obj.get('__type__') == 'cc.Label':
                font = obj.get('_font')
                if isinstance(font, dict) and font.get('__uuid__') == AGU_TTF_UUID:
                    # 切换为系统字体，清空 _font 引用
                    obj['_isSystemFontUsed'] = True
                    obj['_font'] = None
                    # 如果未设置字体家族，给一个常见系统字体占位
                    obj.setdefault('_fontFamily', 'Arial')
                    changed = True
    if changed:
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, separators=(',', ':'), indent=2)
        return True
    return False

def main():
    target_dirs = [
        os.path.join(ASSETS, 'resources'),
    ]
    total = 0
    for d in target_dirs:
        for p in walk_files(d):
            if process_file(p):
                print('updated:', os.path.relpath(p, ROOT))
                total += 1
    print('done, files changed:', total)

if __name__ == '__main__':
    main()

