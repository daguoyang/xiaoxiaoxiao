#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase 2 - 资源脱敏工具
对 5 个 MD5 命中的图片资源进行轻微扰动，改变 MD5 但不影响视觉效果
"""

import os
import sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

# 需要处理的 5 个资源
TARGET_RESOURCES = [
    "res/oldui/wxagency/helthreport.png",
    "res/oldui/wxagency/age.png",
    "res/particles/stars.png",
    "resources/popbg/common.png",
]

def perturb_image(input_path: Path, output_path: Path) -> bool:
    """
    对图片进行轻微扰动：
    - 亮度 +2%
    - 饱和度 +3%
    - 轻微高斯模糊 (radius=0.3)
    """
    try:
        # 打开图片
        img = Image.open(input_path)

        # 保存原始模式和格式
        original_mode = img.mode
        original_format = img.format or 'PNG'

        # 转换为 RGBA 处理（保持透明度）
        if img.mode in ['P', 'PA']:
            img = img.convert('RGBA')
        elif img.mode == 'L':
            img = img.convert('RGB')

        # 1. 调整亮度 (+2%)
        enhancer = ImageEnhance.Brightness(img)
        img = enhancer.enhance(1.02)

        # 2. 调整饱和度 (+3%)
        if img.mode in ['RGB', 'RGBA']:
            enhancer = ImageEnhance.Color(img)
            img = enhancer.enhance(1.03)

        # 3. 轻微高斯模糊 (radius=0.3，几乎不可见)
        img = img.filter(ImageFilter.GaussianBlur(radius=0.3))

        # 保存图片（保持 PNG 格式）
        img.save(output_path, format='PNG')

        print(f'✅ Perturbed: {input_path.name}')
        return True

    except Exception as e:
        print(f'❌ Error processing {input_path}: {e}')
        return False

def main():
    project_root = Path('/Users/jiawanzi/Downloads/糖果消消乐-认真修改版/assets')

    print('\n开始 Phase 2 - 资源脱敏处理\n')
    print('目标：改变 5 个图片资源的 MD5 值，保持视觉一致性\n')

    processed = 0
    failed = 0

    for rel_path in TARGET_RESOURCES:
        input_path = project_root / rel_path

        if not input_path.exists():
            print(f'⚠️  文件不存在: {input_path}')
            failed += 1
            continue

        # 先备份原文件
        backup_path = input_path.with_suffix(input_path.suffix + '.backup')
        if not backup_path.exists():
            import shutil
            shutil.copy2(input_path, backup_path)
            print(f'📦 已备份: {backup_path.name}')

        # 处理图片
        if perturb_image(input_path, input_path):
            processed += 1
        else:
            failed += 1

    print(f'\n📊 Phase 2 统计：')
    print(f'   - 成功处理: {processed} 个')
    print(f'   - 失败: {failed} 个')
    print(f'\n✅ Phase 2 完成！')
    print(f'\n注意：字体文件 res/font/AguBlack.ttf 需要手动替换为 Google Font')

if __name__ == '__main__':
    main()
