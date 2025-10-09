#!/usr/bin/env python3
"""
通过缩小尺寸来压缩splash背景
"""
import os
from PIL import Image

SOURCE = 'settings/bg.png'
TARGET_KB = 150

def get_size_kb(path):
    return os.path.getsize(path) / 1024

def main():
    if not os.path.exists(SOURCE):
        print(f"❌ 文件不存在: {SOURCE}")
        return

    # 先恢复.tmp.png如果存在
    tmp = SOURCE + '.tmp.png'
    if os.path.exists(tmp):
        os.remove(tmp)

    original_size = get_size_kb(SOURCE)
    img = Image.open(SOURCE)

    print(f"\n📦 通过缩小尺寸压缩splash背景")
    print(f"   原大小: {original_size:.1f}KB")
    print(f"   原尺寸: {img.size}")
    print(f"   目标: {TARGET_KB}KB")

    # 尝试不同的缩放比例
    for scale in [0.9, 0.8, 0.75, 0.7, 0.65, 0.6]:
        w, h = img.size
        new_w, new_h = int(w * scale), int(h * scale)

        resized = img.resize((new_w, new_h), Image.LANCZOS)

        temp = SOURCE + '.tmp.png'
        resized.save(temp, format='PNG', optimize=True, compress_level=9)

        new_size = get_size_kb(temp)
        reduction = (1 - new_size / original_size) * 100

        print(f"   尝试 {int(scale*100)}% ({new_w}x{new_h}) -> {new_size:.1f}KB ({reduction:.1f}% 减少)")

        if new_size <= TARGET_KB:
            os.replace(temp, SOURCE)
            print(f"   ✅ 完成: {original_size:.1f}KB -> {new_size:.1f}KB")
            return
        else:
            os.remove(temp)

    # 如果都没达到，使用最小的
    scale = 0.6
    w, h = img.size
    new_w, new_h = int(w * scale), int(h * scale)
    resized = img.resize((new_w, new_h), Image.LANCZOS)
    resized.save(SOURCE, format='PNG', optimize=True, compress_level=9)

    final_size = get_size_kb(SOURCE)
    print(f"   ⚠️  使用最小尺寸: {final_size:.1f}KB")

if __name__ == '__main__':
    main()
