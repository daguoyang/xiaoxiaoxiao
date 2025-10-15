#!/usr/bin/env python3
"""
应用莫兰迪色系配色方案到游戏 HUD

配色方案：
- 主色（莫兰迪粉）：#E4B7B2 = RGB(228, 183, 178)
- 辅色（莫兰迪紫灰）：#C5B9C9 = RGB(197, 185, 201)
- 中性色（奶咖灰）：#E9C8C0 = RGB(233, 200, 192)
- 点缀色（暖米白）：#F6F3F0 = RGB(246, 243, 240)
- 字体主色（深石墨灰）：#5C5752 = RGB(92, 87, 82)
- 字体次色（奶茶灰）：#8E7E76 = RGB(142, 126, 118)
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

# 莫兰迪配色
COLORS = {
    'morandi_pink': {'r': 228, 'g': 183, 'b': 178},      # #E4B7B2 主色
    'morandi_purple': {'r': 197, 'g': 185, 'b': 201},    # #C5B9C9 辅色
    'latte_gray': {'r': 233, 'g': 200, 'b': 192},        # #E9C8C0 中性色
    'warm_white': {'r': 246, 'g': 243, 'b': 240},        # #F6F3F0 点缀色
    'dark_gray': {'r': 92, 'g': 87, 'b': 82},            # #5C5752 字体主色
    'milk_tea_gray': {'r': 142, 'g': 126, 'b': 118},     # #8E7E76 字体次色
    'light_pink': {'r': 234, 'g': 213, 'b': 220},        # #EAD5DC 淡莫兰迪粉
    'gradient_bottom': {'r': 217, 'g': 183, 'b': 183}    # #D9B7B7 渐变底部
}

def hex_to_rgb(hex_color):
    """将 HEX 颜色转换为 RGB"""
    hex_color = hex_color.lstrip('#')
    return {
        'r': int(hex_color[0:2], 16),
        'g': int(hex_color[2:4], 16),
        'b': int(hex_color[4:6], 16)
    }

def create_color_object(color_dict):
    """创建 Cocos 颜色对象"""
    return {
        '__type__': 'cc.Color',
        'r': color_dict['r'],
        'g': color_dict['g'],
        'b': color_dict['b'],
        'a': 255
    }

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

print("="*60)
print("应用莫兰迪色系配色 - 游戏主界面（棋盘页）")
print("="*60)

modified_nodes = []

# === 1. 顶部状态栏底板 → #EAD5DC（淡莫兰迪粉）===
print("\n1. 顶部状态栏底板...")
for i, obj in enumerate(prefab):
    if isinstance(obj, dict) and obj.get('__type__') == 'cc.Node':
        name = obj.get('_name', '')

        # content 和 bg_otherbox-001 改为淡莫兰迪粉
        if name in ['content', 'bg_otherbox-001']:
            for comp_ref in obj.get('_components', []):
                if comp_ref and isinstance(comp_ref, dict):
                    comp = prefab[comp_ref['__id__']]
                    if comp.get('__type__') == 'cc.Sprite':
                        comp['_color'] = create_color_object(COLORS['light_pink'])
                        modified_nodes.append(f"{name} → 淡莫兰迪粉 #EAD5DC")
                        print(f"  ✅ {name} → #EAD5DC")

# === 2. 目标框/步数框 → 莫兰迪粉 #E4B7B2 ===
print("\n2. 目标框和步数框...")
for i, obj in enumerate(prefab):
    if isinstance(obj, dict) and obj.get('__type__') == 'cc.Node':
        name = obj.get('_name', '')

        # 我们的新边框改为莫兰迪粉
        if name in ['TargetFrame_v2', 'StepsFrame_v2']:
            for comp_ref in obj.get('_components', []):
                if comp_ref and isinstance(comp_ref, dict):
                    comp = prefab[comp_ref['__id__']]
                    if comp.get('__type__') == 'cc.Sprite':
                        comp['_color'] = create_color_object(COLORS['morandi_pink'])
                        modified_nodes.append(f"{name} → 莫兰迪粉 #E4B7B2")
                        print(f"  ✅ {name} → #E4B7B2")

# === 3. 数字颜色 → 深石墨灰 #5C5752 ===
print("\n3. 数字文字颜色...")
for i, obj in enumerate(prefab):
    if isinstance(obj, dict) and obj.get('__type__') == 'cc.Node':
        name = obj.get('_name', '')

        # 步数文字 lbStep
        if name == 'lbStep':
            for comp_ref in obj.get('_components', []):
                if comp_ref and isinstance(comp_ref, dict):
                    comp = prefab[comp_ref['__id__']]
                    if comp.get('__type__') == 'cc.Label':
                        comp['_color'] = create_color_object(COLORS['dark_gray'])
                        modified_nodes.append(f"lbStep → 深石墨灰 #5C5752")
                        print(f"  ✅ lbStep → #5C5752")

# === 4. 底部道具按钮背景 → 莫兰迪粉 #E4B7B2 ===
print("\n4. 底部道具按钮...")
for i, obj in enumerate(prefab):
    if isinstance(obj, dict) and obj.get('__type__') == 'cc.Node':
        name = obj.get('_name', '')

        # probg 道具背景
        if name == 'probg':
            for comp_ref in obj.get('_components', []):
                if comp_ref and isinstance(comp_ref, dict):
                    comp = prefab[comp_ref['__id__']]
                    if comp.get('__type__') == 'cc.Sprite':
                        comp['_color'] = create_color_object(COLORS['morandi_pink'])
                        modified_nodes.append(f"probg → 莫兰迪粉 #E4B7B2")
                        print(f"  ✅ probg → #E4B7B2")

# 保存
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 游戏主界面莫兰迪配色应用完成！")
print("="*60)
print(f"\n共修改 {len(modified_nodes)} 个元素:")
for item in modified_nodes:
    print(f"  • {item}")

print("\n配色方案:")
print("  主色板: #EAD5DC (淡莫兰迪粉)")
print("  边框: #E4B7B2 (莫兰迪粉)")
print("  文字: #5C5752 (深石墨灰)")
print("\n✨ 视觉效果: 轻柔、温暖、奶雾感")
