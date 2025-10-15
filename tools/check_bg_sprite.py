#!/usr/bin/env python3
"""
检查 bg 节点的 Sprite 图片 UUID
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

with open(prefab_path, 'r') as f:
    data = json.load(f)

print("=" * 60)
print("检查 bg 节点的 Sprite 组件")
print("=" * 60)

bg_node = data[2]  # ID 2 是 bg 节点
print(f"节点名称: {bg_node.get('_name')}")

# 找到 Sprite 组件
components = bg_node.get('_components', [])
for comp_ref in components:
    comp_id = comp_ref.get('__id__')
    if comp_id and comp_id < len(data):
        comp = data[comp_id]
        if comp.get('__type__') == 'cc.Sprite':
            print(f"\n找到 Sprite 组件 (ID: {comp_id})")

            color = comp.get('_color', {})
            print(f"当前颜色: RGB({color.get('r')}, {color.get('g')}, {color.get('b')}, {color.get('a')})")

            sprite_frame = comp.get('_spriteFrame', {})
            uuid = sprite_frame.get('__uuid__', 'None')
            print(f"图片 UUID: {uuid}")

            # 查找这个 UUID 对应的文件
            if uuid != 'None':
                uuid_short = uuid.split('@')[0]
                print(f"\n正在查找 UUID: {uuid_short}")

print("\n" + "=" * 60)
