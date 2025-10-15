#!/usr/bin/env python3
"""
创建莫兰迪配色的功能区背景图片
用于替换原有的深色背景，使 ThemeManager 颜色设置可以生效
"""

from PIL import Image, ImageDraw
import os

# 莫兰迪浅色作为基底，后续可通过 ThemeManager 调色
base_color = (255, 255, 255, 255)  # 白色基底，方便后续乘法混合调色

# 创建图片（32×174，与源图尺寸相同）
width, height = 32, 174
img = Image.new('RGBA', (width, height), base_color)

draw = ImageDraw.Draw(img)

# 绘制圆角矩形（简单实现：四个角用圆弧）
corner_radius = 8

# 绘制主体矩形
draw.rectangle(
    [corner_radius, 0, width - corner_radius, height],
    fill=base_color
)
draw.rectangle(
    [0, corner_radius, width, height - corner_radius],
    fill=base_color
)

# 绘制四个圆角
draw.pieslice([0, 0, corner_radius*2, corner_radius*2], 180, 270, fill=base_color)  # 左上
draw.pieslice([width - corner_radius*2, 0, width, corner_radius*2], 270, 360, fill=base_color)  # 右上
draw.pieslice([0, height - corner_radius*2, corner_radius*2, height], 90, 180, fill=base_color)  # 左下
draw.pieslice([width - corner_radius*2, height - corner_radius*2, width, height], 0, 90, fill=base_color)  # 右下

# 保存到 morandi 目录
base_dir = os.path.dirname(os.path.dirname(__file__))
output_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'functionbg_light.png')

os.makedirs(os.path.dirname(output_path), exist_ok=True)
img.save(output_path, 'PNG')

print(f"✅ 已生成莫兰迪浅色背景: {output_path}")
print(f"   尺寸: {width}×{height}")
print(f"   颜色: 白色基底（用于 ThemeManager 调色）")
print(f"   圆角: {corner_radius}px")
