#!/usr/bin/env python3
"""
创建莫兰迪配色的背景图片
"""

from PIL import Image, ImageDraw
import os

base_dir = os.path.dirname(os.path.dirname(__file__))

# 莫兰迪配色
COLORS = {
    'morandi_pink': (228, 183, 178),      # #E4B7B2 主色
    'light_pink': (234, 213, 220),        # #EAD5DC 淡莫兰迪粉
    'latte_gray': (233, 200, 192),        # #E9C8C0 中性色
}

print("="*60)
print("创建莫兰迪配色背景图片")
print("="*60)

# === 1. 读取原始 panel.png 并创建莫兰迪版本 ===
print("\n1. 创建顶部背景面板 (淡莫兰迪粉)...")

panel_src = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'acheck', 'panel.png')
panel_img = Image.open(panel_src).convert('RGBA')
w, h = panel_img.size

# 创建新图片，用莫兰迪粉色填充（不保留原始图案）
# 我们要创建一个纯色的圆角矩形背景，不要中间的圆形洞
new_panel = Image.new('RGBA', (w, h), (0, 0, 0, 0))
pixels_src = panel_img.load()
pixels_new = new_panel.load()

# 目标颜色：淡莫兰迪粉
target_color = COLORS['light_pink']

for y in range(h):
    for x in range(w):
        r, g, b, a = pixels_src[x, y]

        # 如果像素有内容（alpha > 0），替换为统一的淡莫兰迪粉色
        if a > 0:
            # 不管原始颜色是什么，统一设置为淡莫兰迪粉色
            # 保持原始的 alpha 通道（用于边缘抗锯齿）
            pixels_new[x, y] = (target_color[0], target_color[1], target_color[2], a)

# 保存
panel_dst = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_morandi.png')
os.makedirs(os.path.dirname(panel_dst), exist_ok=True)
new_panel.save(panel_dst)
print(f"  ✅ panel_morandi.png ({w}×{h}) - 淡莫兰迪粉 #EAD5DC")

# === 2. 创建道具背景 (莫兰迪粉) ===
print("\n2. 创建道具背景 (莫兰迪粉)...")

probg_src = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'acheck', 'ProgressBarBG.png')
probg_img = Image.open(probg_src).convert('RGBA')
w2, h2 = probg_img.size

# 创建新图片
new_probg = Image.new('RGBA', (w2, h2), (0, 0, 0, 0))
pixels_src2 = probg_img.load()
pixels_new2 = new_probg.load()

# 目标颜色：莫兰迪粉
target_color2 = COLORS['morandi_pink']

for y in range(h2):
    for x in range(w2):
        r, g, b, a = pixels_src2[x, y]

        if a > 0:
            # 统一设置为莫兰迪粉色，保持 alpha
            pixels_new2[x, y] = (target_color2[0], target_color2[1], target_color2[2], a)

# 保存
probg_dst = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'probg_morandi.png')
new_probg.save(probg_dst)
print(f"  ✅ probg_morandi.png ({w2}×{h2}) - 莫兰迪粉 #E4B7B2")

print("\n" + "="*60)
print("✅ 莫兰迪背景图片创建完成！")
print("="*60)
print("\n生成的图片:")
print(f"  • {panel_dst}")
print(f"  • {probg_dst}")
print("\n下一步：运行 update_prefab_sprites.py 来更新 prefab 中的图片引用")
