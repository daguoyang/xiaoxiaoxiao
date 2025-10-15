#!/usr/bin/env python3
"""
为 bg_morandi.png 创建 meta 文件，并替换 Scene 中的背景图
"""

import json
import uuid
import os

# 生成新的 UUID
new_uuid = str(uuid.uuid4())

base_dir = os.path.dirname(os.path.dirname(__file__))
png_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'bg_morandi.png')
meta_path = png_path + '.meta'
scene_path = os.path.join(base_dir, 'assets', 'scene', 'gameArena.scene')

# 创建 meta 内容
meta_content = {
    "ver": "1.0.27",
    "importer": "image",
    "imported": True,
    "uuid": new_uuid,
    "files": [".json", ".png"],
    "subMetas": {
        "6c48a": {
            "importer": "texture",
            "uuid": f"{new_uuid}@6c48a",
            "displayName": "bg_morandi",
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
                "imageUuidOrDatabaseUri": new_uuid,
                "visible": False
            },
            "ver": "1.0.22",
            "imported": True,
            "files": [".json"],
            "subMetas": {}
        },
        "f9941": {
            "importer": "sprite-frame",
            "uuid": f"{new_uuid}@f9941",
            "displayName": "bg_morandi",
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
                "width": 952,
                "height": 2036,
                "rawWidth": 952,
                "rawHeight": 2036,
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
                    "rawPosition": [-476, -1018, 0, 476, -1018, 0, -476, 1018, 0, 476, 1018, 0],
                    "indexes": [0, 1, 2, 2, 1, 3],
                    "uv": [0, 2036, 952, 2036, 0, 0, 952, 0],
                    "nuv": [0, 0, 1, 0, 0, 1, 1, 1],
                    "minPos": [-476, -1018, 0],
                    "maxPos": [476, 1018, 0]
                },
                "isUuid": True,
                "imageUuidOrDatabaseUri": f"{new_uuid}@6c48a",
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
        "redirect": f"{new_uuid}@6c48a"
    }
}

with open(meta_path, 'w') as f:
    json.dump(meta_content, f, indent=2)

print("=" * 60)
print("✅ 已创建 bg_morandi.png.meta")
print("=" * 60)
print(f"UUID: {new_uuid}")
print(f"SpriteFrame UUID: {new_uuid}@f9941")
print()

# 替换 Scene 中的 UUID
with open(scene_path, 'r') as f:
    scene_data = json.load(f)

# 旧 UUID
old_uuid = "7a253ae0-4fc0-4775-93fa-361da95e958e@f9941"
new_sprite_uuid = f"{new_uuid}@f9941"

# 查找并替换
replaced = False
for i, item in enumerate(scene_data):
    if isinstance(item, dict) and item.get('__type__') == 'cc.Sprite':
        sprite_frame = item.get('_spriteFrame', {})
        if sprite_frame.get('__uuid__') == old_uuid:
            item['_spriteFrame']['__uuid__'] = new_sprite_uuid
            # 同时把颜色改回白色，因为新图片本身就是莫兰迪色
            item['_color'] = {
                "__type__": "cc.Color",
                "r": 255,
                "g": 255,
                "b": 255,
                "a": 255
            }
            print(f"✅ 已替换 Scene 中的背景图 UUID")
            print(f"   旧 UUID: {old_uuid}")
            print(f"   新 UUID: {new_sprite_uuid}")
            print(f"   颜色重置为白色（因为图片本身已是莫兰迪色）")
            replaced = True
            break

if replaced:
    with open(scene_path, 'w') as f:
        json.dump(scene_data, f, ensure_ascii=False, indent=2)
    print(f"\n✅ gameArena.scene 已更新保存！")
else:
    print(f"\n⚠️  未找到需要替换的 Sprite")

print("=" * 60)
