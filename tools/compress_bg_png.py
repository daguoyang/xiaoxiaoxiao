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
TARGET_BYTES = 600 * 1024  # 600KB

def ensure_backup():
    os.makedirs(os.path.dirname(BACKUP), exist_ok=True)
    if not os.path.exists(BACKUP):
        from shutil import copy2
        copy2(SRC, BACKUP)

def size_of(path):
    return os.path.getsize(path)

def try_quantize(colors):
    img = Image.open(SRC).convert('RGBA')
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
    # Try decreasing palette sizes until under target
    for c in [256, 192, 160, 128, 96, 64]:
        sz = try_quantize(c)
        print(f'  尝试 {c} 色 -> {sz/1024:.1f}KB')
        if sz <= TARGET_BYTES:
            print(f'✅ 成功：使用 {c} 色，文件大小 {sz/1024:.1f}KB')
            return
    print('⚠️ 未能达到目标大小，已使用最小调色板保存（64色）。')

if __name__ == '__main__':
    main()

