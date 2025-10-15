#!/usr/bin/env python3
"""
检查 background 节点（ID: 649）的详细信息
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

with open(prefab_path, 'r') as f:
    data = json.load(f)

print("=" * 60)
print("检查 background 节点")
print("=" * 60)

# 查看 ID 649
bg_node = data[649]
print(f"\n节点名称: {bg_node.get('_name')}")
print(f"节点 ID: 649")
print(f"active: {bg_node.get('_active')}")
print(f"位置: {bg_node.get('_lpos')}")
print(f"缩放: {bg_node.get('_lscale')}")

# 检查组件
components = bg_node.get('_components', [])
print(f"\n组件数量: {len(components)}")

for comp_ref in components:
    comp_id = comp_ref.get('__id__')
    if comp_id and comp_id < len(data):
        comp = data[comp_id]
        comp_type = comp.get('__type__')
        print(f"\n组件类型: {comp_type}")

        if comp_type == 'cc.Sprite':
            color = comp.get('_color', {})
            sprite_frame = comp.get('_spriteFrame', {})
            print(f"  颜色: RGB({color.get('r')}, {color.get('g')}, {color.get('b')}, {color.get('a')})")
            print(f"  图片 UUID: {sprite_frame.get('__uuid__', 'None')}")

# 查找父节点路径
def find_parent_path(data, target_id):
    path = []
    current_id = target_id

    while current_id:
        node = data[current_id]
        name = node.get('_name', '???')
        path.insert(0, name)

        # 查找父节点
        parent_ref = node.get('_parent')
        if parent_ref:
            parent_id = parent_ref.get('__id__')
            if parent_id and parent_id > 0:
                current_id = parent_id
            else:
                break
        else:
            break

    return '/'.join(path)

path = find_parent_path(data, 649)
print(f"\n完整路径: {path}")

print("\n" + "=" * 60)
