#!/usr/bin/env python3
"""
替换步数框为新的圆形框
"""

from PIL import Image
import os
import json
import uuid
from shutil import copy2

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("替换步数框")
print("="*60)

# === 1. 调整新图片尺寸 ===
print("\n1. 调整图片尺寸...")

src_img = os.path.join(base_dir, 'IMG_9026.PNG')
img = Image.open(src_img)
original_w, original_h = img.size
print(f"   原始尺寸: {original_w} × {original_h}")

# 调整到 512×512（保持高品质，但减小文件大小）
target_size = 512
# 保持宽高比，取较大边为512
if original_w > original_h:
    new_w = target_size
    new_h = int(original_h * target_size / original_w)
else:
    new_h = target_size
    new_w = int(original_w * target_size / original_h)

img_resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
print(f"   调整后尺寸: {new_w} × {new_h}")

# === 2. 保存到资源目录 ===
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'v2_hud', 'steps_frame_new.png')
img_resized.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: steps_frame_new.png")

# === 3. 创建 meta 文件 ===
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
            "displayName": "steps_frame_new",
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
            "displayName": "steps_frame_new",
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
                "width": new_w,
                "height": new_h,
                "rawWidth": new_w,
                "rawHeight": new_h,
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
                    "rawPosition": [-new_w/2, -new_h/2, 0, new_w/2, -new_h/2, 0, -new_w/2, new_h/2, 0, new_w/2, new_h/2, 0],
                    "indexes": [0, 1, 2, 2, 1, 3],
                    "uv": [0, new_h, new_w, new_h, 0, 0, new_w, 0],
                    "nuv": [0, 0, 1, 0, 0, 1, 1, 1],
                    "minPos": [-new_w/2, -new_h/2, 0],
                    "maxPos": [new_w/2, new_h/2, 0]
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

print(f"   ✅ 已创建 meta 文件")

# === 4. 更新 prefab ===
print("\n3. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 找到 StepsFrame_v2 节点（429）
steps_node = prefab[429]

for comp_ref in steps_node.get('_components', []):
    if comp_ref and isinstance(comp_ref, dict):
        comp = prefab[comp_ref['__id__']]

        if comp.get('__type__') == 'cc.Sprite':
            # 更新 SpriteFrame 引用
            comp['_spriteFrame'] = {
                '__uuid__': f'{steps_uuid}@f9941',
                '__expectedType__': 'cc.SpriteFrame'
            }
            # 重置颜色为白色
            comp['_color'] = {
                '__type__': 'cc.Color',
                'r': 255,
                'g': 255,
                'b': 255,
                'a': 255
            }
            print(f"   ✅ StepsFrame_v2 已更新为新图片")

# 保存
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 步数框替换完成！")
print("="*60)
print(f"\n配置:")
print(f"  • 图片尺寸: {new_w}×{new_h}")
print(f"  • 显示大小: 180×180")
print(f"  • 位置: (207.5, -221.3)")
print(f"\n请在 Cocos Creator 中查看效果！")
