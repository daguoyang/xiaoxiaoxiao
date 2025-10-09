#!/usr/bin/env python3
"""
压缩splash screen背景图
"""
import os
from PIL import Image

SOURCE = 'settings/bg.png'
TARGET_KB = 100  # 目标100KB

def get_size_kb(path):
    return os.path.getsize(path) / 1024

def main():
    if not os.path.exists(SOURCE):
        print(f"❌ 文件不存在: {SOURCE}")
        return

    original_size = get_size_kb(SOURCE)
    print(f"\n📦 压缩splash背景图")
    print(f"   原大小: {original_size:.1f}KB")
    print(f"   目标: {TARGET_KB}KB")

    img = Image.open(SOURCE).convert('RGBA')

    for colors in [256, 192, 160, 128, 96, 80, 64]:
        quantized = img.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
        quantized = quantized.convert('RGBA')

        temp = SOURCE + '.tmp.png'
        quantized.save(temp, format='PNG', optimize=True, compress_level=9)

        new_size = get_size_kb(temp)
        reduction = (1 - new_size / original_size) * 100

        print(f"   尝试 {colors} 色 -> {new_size:.1f}KB ({reduction:.1f}% 减少)")

        if new_size <= TARGET_KB or colors == 64:
            os.replace(temp, SOURCE)
            print(f"   ✅ 完成: {original_size:.1f}KB -> {new_size:.1f}KB")
            return
        else:
            os.remove(temp)

if __name__ == '__main__':
    main()
