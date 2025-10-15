#!/usr/bin/env python3
"""
将主菜单中的四个功能区背景图片替换为浅色版本
这样 ThemeManager 的颜色设置才能生效
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

print("=" * 60)
print("替换主菜单功能区背景为浅色版本")
print("=" * 60)

with open(prefab_path, 'r') as f:
    data = json.load(f)

# 新的白色基底图片 UUID
new_uuid = '296ce0a5-eec4-4937-a0d5-256b3ce13bf7'

# 要替换的节点名称
target_nodes = [
    'functionbg-001',  # 商店页背景
    'functionbg-002',  # 排行榜背景
    'functionbg-003',  # 分享页背景
    'functionbg-004'   # 设置页背景
]

replaced_count = 0

# 遍历所有节点
for i, item in enumerate(data):
    if not isinstance(item, dict):
        continue

    # 检查是否是目标节点
    if item.get('_name') in target_nodes:
        node_name = item.get('_name')
        print(f"\n✅ 找到节点: {node_name} (ID: {i})")

        # 找到这个节点的 Sprite 组件
        components = item.get('_components', [])
        for comp_ref in components:
            comp_id = comp_ref.get('__id__')
            if comp_id is not None and comp_id < len(data):
                comp = data[comp_id]
                if comp.get('__type__') == 'cc.Sprite':
                    old_sprite = comp.get('_spriteFrame', {})
                    old_uuid = old_sprite.get('__uuid__', '').split('@')[0]

                    print(f"   旧 UUID: {old_uuid}")
                    print(f"   新 UUID: {new_uuid}")

                    # 替换 SpriteFrame UUID
                    comp['_spriteFrame'] = {
                        "__uuid__": f"{new_uuid}@f9941",
                        "__expectedType__": "cc.SpriteFrame"
                    }

                    replaced_count += 1
                    print(f"   ✅ 已替换 Sprite 组件")

print(f"\n{'=' * 60}")
print(f"✅ 共替换了 {replaced_count} 个背景图片")
print(f"{'=' * 60}")

# 保存
with open(prefab_path, 'w') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"✅ mainMenu.prefab 已保存")
print("\n现在 ThemeManager 的莫兰迪颜色设置将正确显示！")
print("=" * 60)
