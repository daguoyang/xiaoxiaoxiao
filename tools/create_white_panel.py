#!/usr/bin/env python3
"""
创建白色版本的 panel 背景，用于颜色 tint
"""

from PIL import Image
import os

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("创建白色 panel 背景")
print("="*60)

# 读取原始 panel.png
panel_src = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'acheck', 'panel.png')
panel_img = Image.open(panel_src).convert('RGBA')
w, h = panel_img.size

print(f"\n原始图片大小: {w}×{h}")

# 创建白色版本
white_panel = Image.new('RGBA', (w, h), (0, 0, 0, 0))
pixels_src = panel_img.load()
pixels_new = white_panel.load()

for y in range(h):
    for x in range(w):
        r, g, b, a = pixels_src[x, y]

        # 如果像素有内容（alpha > 0），设置为白色，保持 alpha
        if a > 0:
            pixels_new[x, y] = (255, 255, 255, a)

# 保存
panel_dst = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_white.png')
os.makedirs(os.path.dirname(panel_dst), exist_ok=True)
white_panel.save(panel_dst)

print(f"\n✅ 创建成功: panel_white.png")
print(f"   路径: {panel_dst}")
print(f"\n说明: 保持原始形状和圆形洞，颜色改为白色")
print("     配合颜色 tint 可以得到准确的莫兰迪色")
