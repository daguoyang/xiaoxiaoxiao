#!/usr/bin/env python3
"""
检查 bg 节点在 mainMenu.prefab 中的实际位置
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

with open(prefab_path, 'r') as f:
    data = json.load(f)

print("=" * 60)
print("查找 bg 节点的路径")
print("=" * 60)

# 找到 root 节点 (通常是 ID 1)
root_node = data[1]
print(f"\nRoot 节点: {root_node.get('_name')} (ID: 1)")

# 递归打印节点树结构
def print_tree(node_id, depth=0, parent_path=""):
    if node_id >= len(data):
        return

    node = data[node_id]
    if not isinstance(node, dict):
        return

    name = node.get('_name', '???')
    indent = "  " * depth
    current_path = f"{parent_path}/{name}" if parent_path else name

    # 检查是否有 Sprite 组件
    has_sprite = False
    components = node.get('_components', [])
    for comp_ref in components:
        comp_id = comp_ref.get('__id__')
        if comp_id and comp_id < len(data):
            comp = data[comp_id]
            if comp.get('__type__') == 'cc.Sprite':
                has_sprite = True
                break

    sprite_mark = " [Sprite]" if has_sprite else ""

    # 高亮显示 bg 节点
    if name == 'bg':
        print(f"{indent}>>> {name} (ID: {node_id}){sprite_mark} <<< 路径: {current_path}")
    else:
        print(f"{indent}{name} (ID: {node_id}){sprite_mark}")

    # 递归子节点
    children = node.get('_children', [])
    for child_ref in children:
        child_id = child_ref.get('__id__')
        if child_id:
            print_tree(child_id, depth + 1, current_path)

print("\n节点树结构：")
print_tree(1)

print("\n" + "=" * 60)
