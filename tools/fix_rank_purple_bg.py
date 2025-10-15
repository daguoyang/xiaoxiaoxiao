#!/usr/bin/env python3
"""
修复排行榜紫色背景 - 将 rank 节点的 Sprite 颜色改为白色
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

print("=" * 60)
print("修复排行榜紫色背景")
print("=" * 60)

with open(prefab_path, 'r') as f:
    data = json.load(f)

# rank 节点 ID 是 431
rank_id = 431
rank_node = data[rank_id]

print(f"\n✅ 找到 rank 节点 (ID: {rank_id})")
print(f"   节点名称: {rank_node.get('_name')}")

# 找到 rank 节点的 Sprite 组件
components = rank_node.get('_components', [])
for comp_ref in components:
    comp_id = comp_ref.get('__id__')
    if comp_id and comp_id < len(data):
        comp = data[comp_id]
        if comp.get('__type__') == 'cc.Sprite':
            old_color = comp.get('_color', {})
            print(f"\n原颜色: RGB({old_color.get('r')}, {old_color.get('g')}, {old_color.get('b')}, {old_color.get('a')})")
            print(f"   这是深紫色 #4E2F72")

            # 改为白色，让 ThemeManager 可以调色
            comp['_color'] = {
                "__type__": "cc.Color",
                "r": 255,
                "g": 255,
                "b": 255,
                "a": 255
            }

            print(f"\n新颜色: RGB(255, 255, 255, 255)")
            print(f"   白色基底，ThemeManager 将应用莫兰迪淡蓝色 #B8D4E6")

# 同样修复其他三个页面（buy、setting、share）
pages_to_fix = [
    ('buy', 13),      # 商店页
    ('setting', 864), # 设置页
    ('share', 734)    # 分享页
]

for page_name, page_id in pages_to_fix:
    page_node = data[page_id]
    print(f"\n✅ 检查 {page_name} 节点 (ID: {page_id})")

    components = page_node.get('_components', [])
    for comp_ref in components:
        comp_id = comp_ref.get('__id__')
        if comp_id and comp_id < len(data):
            comp = data[comp_id]
            if comp.get('__type__') == 'cc.Sprite':
                old_color = comp.get('_color', {})
                r, g, b = old_color.get('r', 255), old_color.get('g', 255), old_color.get('b', 255)

                if r != 255 or g != 255 or b != 255:
                    print(f"   原颜色: RGB({r}, {g}, {b}) - 修复为白色")
                    comp['_color'] = {
                        "__type__": "cc.Color",
                        "r": 255,
                        "g": 255,
                        "b": 255,
                        "a": 255
                    }
                else:
                    print(f"   已是白色，无需修改")

print(f"\n{'=' * 60}")
print("✅ 所有页面背景节点已修复为白色基底")
print("=" * 60)

# 保存
with open(prefab_path, 'w') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"✅ mainMenu.prefab 已保存")
print("\n现在排行榜等页面将正确显示 ThemeManager 设置的莫兰迪颜色！")
print("=" * 60)
