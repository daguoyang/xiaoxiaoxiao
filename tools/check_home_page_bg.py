#!/usr/bin/env python3
"""
检查主页（home）的背景颜色设置
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

with open(prefab_path, 'r') as f:
    data = json.load(f)

print("=" * 60)
print("主页（home）背景颜色检查")
print("=" * 60)

# 查找 home 节点及其所有父节点的背景
nodes_to_check = [
    'bg',           # 最底层背景
    'page',         # page 容器
    'view',         # view 容器
    'content',      # content 容器
    'home',         # home 页面节点
]

for i, item in enumerate(data):
    if not isinstance(item, dict):
        continue

    node_name = item.get('_name')
    if node_name in nodes_to_check:
        print(f"\n节点: {node_name} (ID: {i})")

        # 检查 Sprite 组件
        components = item.get('_components', [])
        has_sprite = False
        for comp_ref in components:
            comp_id = comp_ref.get('__id__')
            if comp_id and comp_id < len(data):
                comp = data[comp_id]
                if comp.get('__type__') == 'cc.Sprite':
                    has_sprite = True
                    sprite_frame = comp.get('_spriteFrame', {})
                    uuid = sprite_frame.get('__uuid__', 'None')
                    color = comp.get('_color', {})
                    r, g, b, a = color.get('r', 255), color.get('g', 255), color.get('b', 255), color.get('a', 255)

                    print(f"  ✅ 有 Sprite 组件")
                    print(f"     UUID: {uuid}")
                    print(f"     颜色: RGB({r}, {g}, {b}, {a})")

                    # 判断颜色
                    if r == 78 and g == 47 and b == 114:
                        print(f"     ⚠️  这是深紫色！")
                    elif r == 255 and g == 255 and b == 255:
                        print(f"     ✓ 白色基底")

        if not has_sprite:
            print(f"  ○ 无 Sprite 组件")

print("\n" + "=" * 60)
