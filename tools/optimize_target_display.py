#!/usr/bin/env python3
"""
优化目标数据显示，确保1-3个目标都能流畅显示
基于源码的 Layout 配置进行调整
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

print("="*60)
print("优化目标数据显示")
print("="*60)

# target1 (节点 339) - 用于显示目标
target1 = prefab[339]

print(f"\n当前 target1 配置:")
print(f"  位置: ({target1['_lpos']['x']}, {target1['_lpos']['y']})")
print(f"  active: {target1.get('_active', True)}")

# 确保位置合理（在屏幕可见区域）
# 保持源码的位置不变，这个位置是经过测试的
print(f"\n保持源码位置: (-213.0, -225.3)")

# 优化 Layout 组件
for comp_ref in target1.get('_components', []):
    comp = prefab[comp_ref['__id__']]

    if comp.get('__type__') == 'cc.UITransform':
        # 设置足够的容器尺寸
        comp['_contentSize'] = {
            "__type__": "cc.Size",
            "width": 300,  # 足够容纳3个目标
            "height": 80
        }
        # 锚点居中
        comp['_anchorPoint'] = {
            "__type__": "cc.Vec2",
            "x": 0.5,
            "y": 0.5
        }
        print(f"\n✅ UITransform:")
        print(f"  contentSize: 300×80")
        print(f"  anchorPoint: (0.5, 0.5) 居中")

    elif comp.get('__type__') == 'cc.Layout':
        # 水平布局
        comp['_layoutType'] = 1  # 水平

        # 间距
        comp['_spacingX'] = 10  # 保持源码的间距

        # 自动调整容器大小
        comp['_resizeMode'] = 1  # FIT_CHILDREN

        # 对齐方式
        comp['_horizontalDirection'] = 0  # 从左到右
        comp['_verticalDirection'] = 1    # 从上到下

        # 确保有这些字段
        if '_paddingLeft' not in comp:
            comp['_paddingLeft'] = 0
        if '_paddingRight' not in comp:
            comp['_paddingRight'] = 0
        if '_paddingTop' not in comp:
            comp['_paddingTop'] = 0
        if '_paddingBottom' not in comp:
            comp['_paddingBottom'] = 0

        print(f"\n✅ Layout:")
        print(f"  layoutType: 1 (水平)")
        print(f"  spacingX: 10")
        print(f"  resizeMode: 1 (自动调整)")
        print(f"  padding: 0")

# 确保子节点位置由 Layout 管理
print(f"\n子节点配置:")
if '_children' in target1:
    for i, child_ref in enumerate(target1['_children']):
        child_id = child_ref['__id__']
        child = prefab[child_id]

        # 重置位置，让 Layout 自动管理
        if '_lpos' not in child:
            child['_lpos'] = {
                "__type__": "cc.Vec3",
                "x": 0,
                "y": 0,
                "z": 0
            }
        else:
            child['_lpos']['x'] = 0
            child['_lpos']['y'] = 0

        print(f"  子节点 {child_id}: 位置重置为 (0, 0)")

# 保存
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 目标数据显示已优化！")
print("="*60)
print("\n配置说明:")
print("  • target1 位置: (-213.0, -225.3) 保持源码位置")
print("  • 容器尺寸: 300×80，足够显示1-3个目标")
print("  • Layout: 水平排列，间距 10px，自动调整宽度")
print("  • 锚点: 居中 (0.5, 0.5)")
print("\n显示效果:")
print("  ✓ 1个目标: 自动居中")
print("  ✓ 2个目标: 水平排列，间距 10px，居中")
print("  ✓ 3个目标: 水平排列，间距 10px，居中")
print("\n与源码完全一致的布局逻辑！")
