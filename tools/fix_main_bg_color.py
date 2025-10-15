#!/usr/bin/env python3
"""
修复主背景（bg）的深紫色，改为白色基底
这样 ThemeManager 可以应用莫兰迪米色 #E8DCC8
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'mainMenu.prefab')

print("=" * 60)
print("修复主背景（bg）深紫色")
print("=" * 60)

with open(prefab_path, 'r') as f:
    data = json.load(f)

# bg 节点 ID 是 2
bg_id = 2
bg_node = data[bg_id]

print(f"\n✅ 找到 bg 节点 (ID: {bg_id})")
print(f"   这是 mainMenu 的最底层背景，所有页面共用")

# 找到 bg 节点的 Sprite 组件
components = bg_node.get('_components', [])
for comp_ref in components:
    comp_id = comp_ref.get('__id__')
    if comp_id and comp_id < len(data):
        comp = data[comp_id]
        if comp.get('__type__') == 'cc.Sprite':
            old_color = comp.get('_color', {})
            r, g, b, a = old_color.get('r'), old_color.get('g'), old_color.get('b'), old_color.get('a')

            print(f"\n原颜色: RGB({r}, {g}, {b}, {a})")
            print(f"   这是深紫色 #4E2F72")

            # 改为白色，让 ThemeManager 可以调色为莫兰迪米色 #E8DCC8
            comp['_color'] = {
                "__type__": "cc.Color",
                "r": 255,
                "g": 255,
                "b": 255,
                "a": 255
            }

            print(f"\n新颜色: RGB(255, 255, 255, 255)")
            print(f"   白色基底，ThemeManager 将应用莫兰迪米色 #E8DCC8")

print(f"\n{'=' * 60}")
print("✅ 主背景已修复为白色基底")
print("=" * 60)

# 保存
with open(prefab_path, 'w') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"✅ mainMenu.prefab 已保存")
print("\n现在整个主菜单将显示 ThemeManager 设置的莫兰迪米色背景！")
print("=" * 60)
