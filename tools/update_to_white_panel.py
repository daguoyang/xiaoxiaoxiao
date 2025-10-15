#!/usr/bin/env python3
"""
为白色 panel 创建 meta 文件并更新 prefab
"""

import json
import os
import uuid
from PIL import Image

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("更新 prefab 使用白色 panel + 莫兰迪色 tint")
print("="*60)

# === 1. 创建 meta 文件 ===
print("\n1. 创建 meta 文件...")

panel_uuid = str(uuid.uuid4())
print(f"   UUID: {panel_uuid}")

panel_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_white.png')
img = Image.open(panel_path)
w, h = img.size

meta = {
    "ver": "1.0.27",
    "importer": "image",
    "imported": True,
    "uuid": panel_uuid,
    "files": [".json", ".png"],
    "subMetas": {
        "6c48a": {
            "importer": "texture",
            "uuid": f"{panel_uuid}@6c48a",
            "displayName": "panel_white",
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
                "imageUuidOrDatabaseUri": panel_uuid,
                "visible": False
            },
            "ver": "1.0.22",
            "imported": True,
            "files": [".json"],
            "subMetas": {}
        },
        "f9941": {
            "importer": "sprite-frame",
            "uuid": f"{panel_uuid}@f9941",
            "displayName": "panel_white",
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
                "imageUuidOrDatabaseUri": f"{panel_uuid}@6c48a",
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
        "redirect": f"{panel_uuid}@6c48a"
    }
}

meta_path = f"{panel_path}.meta"
with open(meta_path, 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False, indent=2)

print(f"   ✅ panel_white.png.meta ({w}×{h})")

# === 2. 更新 prefab ===
print("\n2. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 莫兰迪配色
morandi_color = {'__type__': 'cc.Color', 'r': 234, 'g': 213, 'b': 220, 'a': 255}  # 淡莫兰迪粉

nodes_to_update = {
    23: 'content',
    24: 'bg_otherbox-001'
}

for node_id, name in nodes_to_update.items():
    node = prefab[node_id]
    for comp_ref in node.get('_components', []):
        if comp_ref and isinstance(comp_ref, dict):
            comp = prefab[comp_ref['__id__']]
            if comp.get('__type__') == 'cc.Sprite':
                comp['_spriteFrame'] = {
                    '__uuid__': f'{panel_uuid}@f9941',
                    '__expectedType__': 'cc.SpriteFrame'
                }
                comp['_color'] = morandi_color
                print(f"   ✅ {name}: panel_white + 莫兰迪粉色 tint")

# 保存
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 更新完成！")
print("="*60)
print("\n效果:")
print("  • 白色底图 + 莫兰迪粉色 tint = 准确的莫兰迪色")
print("  • 保持圆形头像框")
print("  • 头像正常显示")
print("\n配色: 淡莫兰迪粉 #EAD5DC (234, 213, 220)")
