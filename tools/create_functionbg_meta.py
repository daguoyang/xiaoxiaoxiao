#!/usr/bin/env python3
"""
为 functionbg_light.png 创建 meta 文件
"""

import json
import uuid
import os

# 生成新的 UUID
new_uuid = str(uuid.uuid4())

base_dir = os.path.dirname(os.path.dirname(__file__))
png_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'functionbg_light.png')
meta_path = png_path + '.meta'

# 创建 meta 内容（参考 functionbg.png.meta 的结构）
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
            "displayName": "functionbg_light",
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
            "displayName": "functionbg_light",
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
                "width": 32,
                "height": 174,
                "rawWidth": 32,
                "rawHeight": 174,
                "borderTop": 0,
                "borderBottom": 0,
                "borderLeft": 15,
                "borderRight": 17,
                "packable": True,
                "pixelsToUnit": 100,
                "pivotX": 0.5,
                "pivotY": 0.5,
                "meshType": 0,
                "vertices": {
                    "rawPosition": [-16, -87, 0, 16, -87, 0, -16, 87, 0, 16, 87, 0],
                    "indexes": [0, 1, 2, 2, 1, 3],
                    "uv": [0, 174, 32, 174, 0, 0, 32, 0],
                    "nuv": [0, 0, 1, 0, 0, 1, 1, 1],
                    "minPos": [-16, -87, 0],
                    "maxPos": [16, 87, 0]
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
print("✅ 已创建 functionbg_light.png.meta")
print("=" * 60)
print(f"UUID: {new_uuid}")
print(f"SpriteFrame UUID: {new_uuid}@f9941")
print(f"尺寸: 32×174")
print(f"9-slice 边框: left=15, right=17 (与原图相同)")
print("=" * 60)
