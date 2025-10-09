#!/usr/bin/env python3
"""
激进压缩主场景背景图到50KB以下
"""
import os
from PIL import Image

SOURCE = 'assets/res/ui/Sprite/acheck/bg.png'
TARGET_KB = 50

def get_size_kb(path):
    return os.path.getsize(path) / 1024

def main():
    original_size = get_size_kb(SOURCE)
    print(f"\n📦 激进压缩主场景背景 bg.png")
    print(f"   原大小: {original_size:.1f}KB")
    print(f"   目标: {TARGET_KB}KB")

    img = Image.open(SOURCE).convert('RGBA')
    w, h = img.size
    print(f"   原尺寸: {w}x{h}")

    # 先缩小到60%，再压缩颜色
    scales = [0.6, 0.5, 0.45, 0.4]
    palettes = [64, 48, 32, 24, 16]

    for scale in scales:
        new_w, new_h = int(w * scale), int(h * scale)
        resized = img.resize((new_w, new_h), Image.LANCZOS)

        for colors in palettes:
            quantized = resized.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
            quantized = quantized.convert('RGBA')

            temp = SOURCE + '.tmp.png'
            quantized.save(temp, format='PNG', optimize=True, compress_level=9)

            new_size = get_size_kb(temp)
            reduction = (1 - new_size / original_size) * 100

            print(f"   尝试 {int(scale*100)}% + {colors}色 -> {new_size:.1f}KB ({reduction:.1f}% 减少)")

            if new_size <= TARGET_KB:
                os.replace(temp, SOURCE)
                print(f"   ✅ 完成: {original_size:.1f}KB -> {new_size:.1f}KB")
                return
            else:
                os.remove(temp)

    # 使用最激进的设置
    new_w, new_h = int(w * 0.4), int(h * 0.4)
    resized = img.resize((new_w, new_h), Image.LANCZOS)
    quantized = resized.quantize(colors=16, method=Image.FASTOCTREE, dither=Image.NONE)
    quantized = quantized.convert('RGBA')
    quantized.save(SOURCE, format='PNG', optimize=True, compress_level=9)

    final_size = get_size_kb(SOURCE)
    print(f"   ⚠️  使用最激进设置: {final_size:.1f}KB")

if __name__ == '__main__':
    main()
