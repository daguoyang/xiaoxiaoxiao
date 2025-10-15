#!/usr/bin/env python3
"""
创建纯色莫兰迪背景图
"""

from PIL import Image
import os

# 莫兰迪米色
morandi_color = (212, 196, 168, 255)  # #D4C4A8

# 创建图片（与原背景尺寸一致：952×2036）
width, height = 952, 2036
img = Image.new('RGBA', (width, height), morandi_color)

# 保存到 morandi 目录
base_dir = os.path.dirname(os.path.dirname(__file__))
output_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'bg_morandi.png')

os.makedirs(os.path.dirname(output_path), exist_ok=True)
img.save(output_path, 'PNG')

print(f"✅ 已生成莫兰迪背景: {output_path}")
print(f"   尺寸: {width}×{height}")
print(f"   颜色: 莫兰迪米色 RGB{morandi_color[:3]}")
