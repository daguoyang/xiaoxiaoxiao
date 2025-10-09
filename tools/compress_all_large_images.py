#!/usr/bin/env python3
"""
压缩所有大图片文件以减小包体积
目标：functionbg_3btn.png, logo1.png, bg.png 等
"""
import os
import sys
from PIL import Image
from pathlib import Path

# 需要压缩的图片列表（相对于项目根目录）
TARGET_IMAGES = [
    'assets/res/ui/Sprite/acheck/functionbg_3btn.png',
    'assets/resources/ui/Sprite/acheck/functionbg_3btn.png',
    'assets/res/ui/Sprite/acheck/logo1.png',
    'assets/res/ui/Sprite/acheck/normal.png',
    'assets/res/ui/Sprite/acheck/bg.png',
]

def get_file_size(path):
    """获取文件大小（KB）"""
    return os.path.getsize(path) / 1024

def compress_png(image_path, target_kb=None, quality_step=0.85):
    """
    压缩PNG图片
    - 使用调色板量化
    - 目标大小：原大小的50-70%
    """
    if not os.path.exists(image_path):
        print(f"⚠️  跳过（不存在）: {image_path}")
        return False

    original_size = get_file_size(image_path)
    if original_size < 100:  # 小于100KB的不压缩
        print(f"⚠️  跳过（已很小）: {image_path} ({original_size:.1f}KB)")
        return False

    # 如果没有指定目标大小，设为原大小的60%
    if target_kb is None:
        target_kb = original_size * 0.6

    print(f"\n📦 压缩: {os.path.basename(image_path)}")
    print(f"   原大小: {original_size:.1f}KB")
    print(f"   目标: {target_kb:.1f}KB")

    try:
        # 打开图片
        img = Image.open(image_path).convert('RGBA')

        # 尝试不同的调色板大小
        palettes = [256, 192, 160, 128, 96, 80, 64]

        for colors in palettes:
            # 使用调色板量化（RGBA需要使用FASTOCTREE方法）
            quantized = img.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
            quantized = quantized.convert('RGBA')

            # 保存到临时文件
            temp_path = image_path + '.tmp.png'
            quantized.save(temp_path, format='PNG', optimize=True, compress_level=9)

            new_size = get_file_size(temp_path)
            reduction = (1 - new_size / original_size) * 100

            print(f"   尝试 {colors} 色 -> {new_size:.1f}KB ({reduction:.1f}% 减少)")

            if new_size <= target_kb or colors == palettes[-1]:
                # 达到目标或已是最后尝试
                os.replace(temp_path, image_path)
                print(f"   ✅ 完成: {original_size:.1f}KB -> {new_size:.1f}KB (减少 {reduction:.1f}%)")
                return True
            else:
                # 继续尝试更小的调色板
                os.remove(temp_path)

        return True

    except Exception as e:
        print(f"   ❌ 失败: {e}")
        return False

def main():
    project_root = Path(__file__).parent.parent
    os.chdir(project_root)

    print("🖼️  开始压缩大图片...")
    print("=" * 60)

    total = 0
    success = 0
    total_saved = 0

    for img_path in TARGET_IMAGES:
        total += 1
        if os.path.exists(img_path):
            original_size = get_file_size(img_path)
            if compress_png(img_path):
                new_size = get_file_size(img_path)
                saved = original_size - new_size
                total_saved += saved
                success += 1
        else:
            print(f"\n⚠️  文件不存在: {img_path}")

    print("\n" + "=" * 60)
    print(f"📊 压缩完成:")
    print(f"   处理文件: {success}/{total}")
    print(f"   总节省: {total_saved:.1f}KB ({total_saved/1024:.2f}MB)")

if __name__ == '__main__':
    main()
