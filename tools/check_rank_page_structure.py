#!/usr/bin/env python3
"""
检查排行榜页面的完整节点结构，找出所有可能显示紫色的元素
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

with open(prefab_path, 'r') as f:
    data = json.load(f)

print("=" * 60)
print("排行榜页面节点结构分析")
print("=" * 60)

# 找到 rank 节点
def find_node_by_path(data, path_parts):
    """递归查找节点"""
    if not path_parts:
        return None, None

    target_name = path_parts[0]
    for i, item in enumerate(data):
        if isinstance(item, dict) and item.get('_name') == target_name:
            if len(path_parts) == 1:
                return i, item
            # 继续查找子节点
            children = item.get('_children', [])
            for child_ref in children:
                child_id = child_ref.get('__id__')
                if child_id and child_id < len(data):
                    result = find_in_children(data, child_id, path_parts[1:])
                    if result[0] is not None:
                        return result
    return None, None

def find_in_children(data, node_id, path_parts):
    """在子节点中查找"""
    node = data[node_id]
    if node.get('_name') == path_parts[0]:
        if len(path_parts) == 1:
            return node_id, node
        children = node.get('_children', [])
        for child_ref in children:
            child_id = child_ref.get('__id__')
            if child_id and child_id < len(data):
                result = find_in_children(data, child_id, path_parts[1:])
                if result[0] is not None:
                    return result
    return None, None

# 找到 rank 节点
rank_id, rank_node = find_node_by_path(data, ['page', 'view', 'content', 'rank'])

if not rank_id:
    print("❌ 未找到 rank 节点")
    exit(1)

print(f"\n✅ 找到 rank 节点 (ID: {rank_id})")

def print_node_tree(data, node_id, indent=0):
    """递归打印节点树"""
    node = data[node_id]
    name = node.get('_name', '???')
    prefix = "  " * indent

    # 检查是否有 Sprite 组件
    components = node.get('_components', [])
    sprite_info = ""
    for comp_ref in components:
        comp_id = comp_ref.get('__id__')
        if comp_id and comp_id < len(data):
            comp = data[comp_id]
            if comp.get('__type__') == 'cc.Sprite':
                sprite_frame = comp.get('_spriteFrame', {})
                uuid = sprite_frame.get('__uuid__', 'None')
                color = comp.get('_color', {})
                sprite_info = f" [Sprite: UUID={uuid[:8]}..., Color=({color.get('r')},{color.get('g')},{color.get('b')},{color.get('a')})]"

    print(f"{prefix}├─ {name} (ID: {node_id}){sprite_info}")

    # 递归打印子节点
    children = node.get('_children', [])
    for child_ref in children:
        child_id = child_ref.get('__id__')
        if child_id and child_id < len(data):
            print_node_tree(data, child_id, indent + 1)

print("\n节点树结构：")
print_node_tree(data, rank_id)

print("\n" + "=" * 60)
