#!/usr/bin/env python3
"""
调整步数框边框颜色，将深棕色变浅
"""

from PIL import Image
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("调整步数框边框颜色")
print("="*60)

# === 1. 处理图片 - 调整深色边框 ===
print("\n1. 调整边框颜色...")

src_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'v2_hud', 'steps_frame_soft.png')
img = Image.open(src_path).convert('RGBA')
w, h = img.size
print(f"   图片尺寸: {w} × {h}")

pixels = img.load()

# 遍历每个像素，将深棕色变浅
modified_count = 0
for y in range(h):
    for x in range(w):
        r, g, b, a = pixels[x, y]

        # 如果是深棕色（RGB 值都比较低且接近）
        # 原始深棕色大约是 RGB(80-100, 40-60, 30-50)
        if a > 0:  # 有内容的像素
            # 计算亮度
            brightness = (r + g + b) / 3

            # 如果是暗色（亮度 < 120），并且偏棕色（r > b）
            if brightness < 120 and r >= b:
                # 提亮棕色：增加亮度，但保持棕色色调
                # 将深棕色 RGB(90, 50, 40) 变成浅棕色 RGB(150, 110, 90)
                lift = 60  # 提亮幅度
                new_r = min(255, r + lift)
                new_g = min(255, g + lift)
                new_b = min(255, b + lift)

                pixels[x, y] = (new_r, new_g, new_b, a)
                modified_count += 1

print(f"   ✅ 已调整 {modified_count} 个像素")
print(f"   深棕色边框已变浅")

# 保存
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'v2_hud', 'steps_frame_light.png')
img.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: steps_frame_light.png")

# === 2. 创建 meta 文件 ===
print("\n2. 创建 meta 文件...")

steps_uuid = str(uuid.uuid4())
print(f"   UUID: {steps_uuid}")

meta = {
    "ver": "1.0.27",
    "importer": "image",
    "imported": True,
    "uuid": steps_uuid,
    "files": [".json", ".png"],
    "subMetas": {
        "6c48a": {
            "importer": "texture",
            "uuid": f"{steps_uuid}@6c48a",
            "displayName": "steps_frame_light",
            "id": "6c48a",
            "name": "texture",
            "userData": {
                "wrapModeS": "clamp-to-edge",
                "wrapModeT": "clamp-to-edge",
                "minfilter": "linear",
                "magfilter": "linear",
                "mipfilter": "none",
                "anisotropy": 0,
                "isUuid": True,
                "imageUuidOrDatabaseUri": steps_uuid,
                "visible": False
            },
            "ver": "1.0.22",
            "imported": True,
            "files": [".json"],
            "subMetas": {}
        },
        "f9941": {
            "importer": "sprite-frame",
            "uuid": f"{steps_uuid}@f9941",
            "displayName": "steps_frame_light",
            "id": "f9941",
            "name": "spriteFrame",
            "userData": {
                "trimType": "auto",
                "trimThreshold": 1,
                "rotated": False,
                "offsetX": 0,
                "offsetY": 0,
                "trimX": 0,
                "trimY": 0,
                "width": w,
                "height": h,
                "rawWidth": w,
                "rawHeight": h,
                "borderTop": 0,
                "borderBottom": 0,
                "borderLeft": 0,
                "borderRight": 0,
                "packable": True,
                "pixelsToUnit": 100,
                "pivotX": 0.5,
                "pivotY": 0.5,
                "meshType": 0,
                "vertices": {
                    "rawPosition": [-w/2, -h/2, 0, w/2, -h/2, 0, -w/2, h/2, 0, w/2, h/2, 0],
                    "indexes": [0, 1, 2, 2, 1, 3],
                    "uv": [0, h, w, h, 0, 0, w, 0],
                    "nuv": [0, 0, 1, 0, 0, 1, 1, 1],
                    "minPos": [-w/2, -h/2, 0],
                    "maxPos": [w/2, h/2, 0]
                },
                "isUuid": True,
                "imageUuidOrDatabaseUri": f"{steps_uuid}@6c48a",
                "atlasUuid": ""
            },
            "ver": "1.0.12",
            "imported": True,
            "files": [".json"],
            "subMetas": {}
        }
    },
    "userData": {
        "hasAlpha": True,
        "type": "sprite-frame",
        "fixAlphaTransparencyArtifacts": False,
        "redirect": f"{steps_uuid}@6c48a"
    }
}

meta_path = f"{dst_path}.meta"
with open(meta_path, 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False, indent=2)

print(f"   ✅ meta 文件已创建")

# === 3. 更新 prefab ===
print("\n3. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

steps_node = prefab[429]

white_color = {
    '__type__': 'cc.Color',
    'r': 255,
    'g': 255,
    'b': 255,
    'a': 255
}

for comp_ref in steps_node.get('_components', []):
    if comp_ref and isinstance(comp_ref, dict):
        comp = prefab[comp_ref['__id__']]

        if comp.get('__type__') == 'cc.Sprite':
            comp['_spriteFrame'] = {
                '__uuid__': f'{steps_uuid}@f9941',
                '__expectedType__': 'cc.SpriteFrame'
            }
            comp['_color'] = white_color
            print(f"   ✅ StepsFrame_v2 已更新")

with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 边框颜色已调浅！")
print("="*60)
print(f"\n改进:")
print(f"  • 深棕色边框提亮 60 个色阶")
print(f"  • 从深棕色变成浅棕色")
print(f"  • 不再显得太黑、太重")
print(f"  • 整体更加轻盈、柔和")
print(f"\n请在 Cocos Creator 中查看效果！")
