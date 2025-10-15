#!/usr/bin/env python3
"""
降低步数框的饱和度，使其与目标框风格一致
"""

from PIL import Image, ImageEnhance
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("降低步数框饱和度")
print("="*60)

# === 1. 处理图片 - 降低饱和度 ===
print("\n1. 降低饱和度...")

src_img = os.path.join(base_dir, 'IMG_9026.PNG')
img = Image.open(src_img).convert('RGBA')
original_w, original_h = img.size
print(f"   原始尺寸: {original_w} × {original_h}")

# 降低饱和度到 60%（让橙色变得柔和）
enhancer = ImageEnhance.Color(img)
img_desaturated = enhancer.enhance(0.6)  # 0.6 = 60% 饱和度
print(f"   ✅ 饱和度降低到 60%")

# 调整大小到 512
target_size = 512
if original_w > original_h:
    new_w = target_size
    new_h = int(original_h * target_size / original_w)
else:
    new_h = target_size
    new_w = int(original_w * target_size / original_h)

img_resized = img_desaturated.resize((new_w, new_h), Image.Resampling.LANCZOS)
print(f"   调整后尺寸: {new_w} × {new_h}")

# 保存
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'v2_hud', 'steps_frame_soft.png')
img_resized.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: steps_frame_soft.png")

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
            "displayName": "steps_frame_soft",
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
            "displayName": "steps_frame_soft",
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

print(f"   ✅ meta 文件已创建")

# === 3. 更新 prefab ===
print("\n3. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 更新 StepsFrame_v2
steps_node = prefab[429]

# 使用白色（不额外tint，让图片本身的柔和色彩显示出来）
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
            print(f"      图片: steps_frame_soft.png（低饱和度版本）")
            print(f"      颜色: 白色（无 tint，保持原图柔和色彩）")

with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 步数框已更新为低饱和度版本！")
print("="*60)
print(f"\n改进:")
print(f"  • 饱和度降低 40%（从 100% 到 60%）")
print(f"  • 橙色变得柔和，不再刺眼")
print(f"  • 与目标框风格一致")
print(f"  • 整体更加温柔、奶雾感")
print(f"\n请在 Cocos Creator 中查看效果！")
