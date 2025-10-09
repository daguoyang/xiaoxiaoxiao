#!/usr/bin/env python3
"""
Compress assets/res/ui/Sprite/acheck/bg.png to target size (~600KB) with minimal visual impact.
Strategy: palette quantization (256 -> 128 -> 96 -> 64 colors) with optimize, keep dimensions.
Backs up original to tools/backup_images/bg_original.png.
"""
import os
from PIL import Image

SRC = 'assets/res/ui/Sprite/acheck/bg.png'
BACKUP = 'tools/backup_images/bg_original.png'
# Target ~220KB; adjust as needed to get < 4MB main pack
TARGET_BYTES = 240 * 1024

def ensure_backup():
    os.makedirs(os.path.dirname(BACKUP), exist_ok=True)
    if not os.path.exists(BACKUP):
        from shutil import copy2
        copy2(SRC, BACKUP)

def size_of(path):
    return os.path.getsize(path)

def try_quantize(img, colors):
    # Use adaptive palette (MEDIANCUT). Disable dithering for cleaner UI gradients.
    pal = img.convert('P', palette=Image.ADAPTIVE, colors=colors, dither=Image.NONE)
    # Convert back to RGBA using the palette to preserve alpha, then save as PNG
    pal = pal.convert('RGBA')
    tmp = SRC  # overwrite in place
    pal.save(tmp, format='PNG', optimize=True, compress_level=9)
    return size_of(tmp)

def main():
    if not os.path.exists(SRC):
        print(f'❌ 未找到 {SRC}')
        return
    ensure_backup()
    if not os.path.exists(SRC):
        print('源文件不存在')
        return
    base = Image.open(SRC).convert('RGBA')
    # Multi-pass: try palette levels and optional downscale steps
    scales = [1.0, 0.9, 0.85, 0.8, 0.75]
    palettes = [256, 192, 160, 144, 128, 112, 96, 80, 64, 48, 40, 32]
    for s in scales:
        if s != 1.0:
            w, h = base.size
            img = base.resize((int(w*s), int(h*s)), Image.LANCZOS)
            print(f'  ⬇️ 缩放到 {int(w*s)}x{int(h*s)}')
        else:
            img = base
        for c in palettes:
            sz = try_quantize(img, c)
            print(f'  尝试 {c} 色 -> {sz/1024:.1f}KB')
            if sz <= TARGET_BYTES:
                print(f'✅ 成功：缩放 {s*100:.0f}% + {c} 色，文件大小 {sz/1024:.1f}KB')
                return
    print('⚠️ 未能达到目标大小，已使用最小设置保存。')

if __name__ == '__main__':
    main()
