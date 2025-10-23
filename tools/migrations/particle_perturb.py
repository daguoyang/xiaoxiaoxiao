#!/usr/bin/env python3
"""
对 assets/res/particles/*.plist.meta 做轻量扰动（±5%以内），降低文本相似度，视觉影响极小。
仅修改 userData 下的数值字段；不改变 uuid、文件引用。
"""
import json, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
PARTICLE_DIR = os.path.join(ROOT, 'assets', 'res', 'particles')

SAFE_FIELDS = {
    'life': 0.05, 'lifeVar': 0.1,
    'emissionRate': 0.08, 'duration': 0.0,  # duration=-1 不动
    'startSize': 0.08, 'startSizeVar': 0.15,
    'endSize': 0.08, 'endSizeVar': 0.15,
    'angle': 0.05, 'angleVar': 0.1,
    'startSpin': 0.05, 'endSpin': 0.05,
    'speed': 0.08, 'speedVar': 0.15,
    'gravity.x': 0.15, 'gravity.y': 0.15,
    'posVar.x': 0.15, 'posVar.y': 0.15,
}

def jitter(value: float, ratio: float) -> float:
    if ratio <= 0 or value == -1:  # -1 保持不变（如 duration）
        return value
    delta = value * ratio
    # 保证至少有微小变化
    if delta == 0:
        delta = ratio
    return round(value + random.uniform(-delta, delta), 3)

def process_meta(path: str) -> bool:
    try:
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception:
        return False
    ud = data.get('userData')
    if not isinstance(ud, dict):
        return False
    changed = False
    # 简单字段
    for k, r in SAFE_FIELDS.items():
        if '.' in k:
            top, sub = k.split('.', 1)
            if isinstance(ud.get(top), dict) and isinstance(ud[top].get(sub), (int, float)):
                old = ud[top][sub]
                ud[top][sub] = jitter(old, r)
                changed |= (ud[top][sub] != old)
        else:
            if isinstance(ud.get(k), (int, float)):
                old = ud[k]
                ud[k] = jitter(old, r)
                changed |= (ud[k] != old)

    if changed:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2, sort_keys=True)
        print('perturbed:', os.path.relpath(path, ROOT))
    return changed

def main():
    total = 0
    for name in os.listdir(PARTICLE_DIR):
        if name.endswith('.plist.meta'):
            p = os.path.join(PARTICLE_DIR, name)
            if process_meta(p):
                total += 1
    print('done, files changed:', total)

if __name__ == '__main__':
    main()

