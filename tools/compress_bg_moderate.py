#!/usr/bin/env python3
"""
适度压缩 bg.png
目标：200-250KB，保持良好视觉效果
策略：使用70-80%缩放 + 96-128色量化
"""

from PIL import Image
import os

def compress_bg_moderate():
    # 原始文件路径
    bg_path = 'assets/res/ui/Sprite/acheck/bg.png'

    if not os.path.exists(bg_path):
        print(f"❌ 文件不存在: {bg_path}")
        return

    # 获取原始大小
    original_size = os.path.getsize(bg_path)
    print(f"📊 原始文件: {original_size / 1024:.1f}KB")

    # 打开图片
    img = Image.open(bg_path)
    w, h = img.size
    print(f"📐 原始尺寸: {w}x{h}")

    # 最佳配置：尝试不同的压缩参数组合
    best_result = None
    target_min = 200 * 1024  # 200KB
    target_max = 250 * 1024  # 250KB

    print("\n🔍 正在测试不同压缩参数...")

    # 测试配置：缩放比例 x 颜色数
    configs = [
        (0.80, 128),  # 最温和
        (0.80, 112),
        (0.75, 128),
        (0.75, 112),
        (0.70, 128),
        (0.70, 112),
        (0.70, 96),   # 较激进
    ]

    for scale, colors in configs:
        # 缩放
        new_w, new_h = int(w * scale), int(h * scale)
        resized = img.resize((new_w, new_h), Image.LANCZOS)

        # 量化颜色
        quantized = resized.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
        quantized_rgb = quantized.convert('RGB')

        # 保存到临时文件测试大小
        temp_path = 'tools/temp_bg_test.png'
        quantized_rgb.save(temp_path, format='PNG', optimize=True, compress_level=9)

        # 检查大小
        file_size = os.path.getsize(temp_path)

        print(f"  • 缩放{scale:.0%} + {colors}色 → {file_size / 1024:.1f}KB")

        # 找到在目标范围内的最佳结果（优先选择质量更高的）
        if target_min <= file_size <= target_max:
            if best_result is None or scale > best_result['scale']:
                best_result = {
                    'scale': scale,
                    'colors': colors,
                    'size': file_size,
                    'img': quantized_rgb.copy()
                }
        # 如果没有找到目标范围内的，选择最接近250KB的
        elif best_result is None or abs(file_size - target_max) < abs(best_result['size'] - target_max):
            best_result = {
                'scale': scale,
                'colors': colors,
                'size': file_size,
                'img': quantized_rgb.copy()
            }

    # 清理临时文件
    if os.path.exists('tools/temp_bg_test.png'):
        os.remove('tools/temp_bg_test.png')

    if best_result:
        # 保存最佳结果
        best_result['img'].save(bg_path, format='PNG', optimize=True, compress_level=9)

        final_size = os.path.getsize(bg_path)
        reduction = (1 - final_size / original_size) * 100

        print(f"\n✅ 压缩完成！")
        print(f"   配置: 缩放{best_result['scale']:.0%} + {best_result['colors']}色")
        print(f"   压缩前: {original_size / 1024:.1f}KB")
        print(f"   压缩后: {final_size / 1024:.1f}KB")
        print(f"   节省: {(original_size - final_size) / 1024:.1f}KB ({reduction:.1f}%)")
        print(f"   新尺寸: {int(w * best_result['scale'])}x{int(h * best_result['scale'])}")
    else:
        print("\n❌ 未找到合适的压缩配置")

if __name__ == '__main__':
    compress_bg_moderate()
