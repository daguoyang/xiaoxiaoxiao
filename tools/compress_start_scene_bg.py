#!/usr/bin/env python3
"""
压缩启动场景背景图
目标：将312KB的启动背景压缩到150KB以下
"""
import os
from PIL import Image

SOURCE_IMAGE = 'assets/start-scene/native/7a/7a253ae0-4fc0-4775-93fa-361da95e958e.png'
TARGET_KB = 150

def get_file_size_kb(path):
    return os.path.getsize(path) / 1024

def compress_image(img_path, target_kb):
    if not os.path.exists(img_path):
        print(f"❌ 文件不存在: {img_path}")
        return False

    original_size = get_file_size_kb(img_path)
    print(f"\n📦 压缩启动场景背景图")
    print(f"   原大小: {original_size:.1f}KB")
    print(f"   目标: {target_kb}KB")

    try:
        img = Image.open(img_path).convert('RGBA')

        # 尝试不同的压缩级别
        palettes = [256, 192, 160, 128, 96, 80, 64, 48, 32]

        for colors in palettes:
            quantized = img.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
            quantized = quantized.convert('RGBA')

            temp_path = img_path + '.tmp.png'
            quantized.save(temp_path, format='PNG', optimize=True, compress_level=9)

            new_size = get_file_size_kb(temp_path)
            reduction = (1 - new_size / original_size) * 100

            print(f"   尝试 {colors} 色 -> {new_size:.1f}KB ({reduction:.1f}% 减少)")

            if new_size <= target_kb or colors == palettes[-1]:
                os.replace(temp_path, img_path)
                print(f"   ✅ 完成: {original_size:.1f}KB -> {new_size:.1f}KB (减少 {reduction:.1f}%)")
                return True
            else:
                os.remove(temp_path)

        return True

    except Exception as e:
        print(f"   ❌ 失败: {e}")
        return False

def main():
    print("🖼️  压缩启动场景背景图...")
    print("=" * 60)

    if compress_image(SOURCE_IMAGE, TARGET_KB):
        print("\n✅ 压缩成功！")
        saved = get_file_size_kb(SOURCE_IMAGE)
        print(f"   当前大小: {saved:.1f}KB")
    else:
        print("\n❌ 压缩失败")

if __name__ == '__main__':
    main()
