#!/usr/bin/env python3
"""
为莫兰迪图片创建 meta 文件并更新 prefab 引用
"""

import json
import os
import uuid
from PIL import Image

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("更新 prefab 使用莫兰迪背景图片")
print("="*60)

# === 1. 为新图片创建 meta 文件 ===
print("\n1. 创建 meta 文件...")

def create_meta(image_path, uuid_val, display_name):
    """创建图片的 meta 文件"""
    img = Image.open(image_path)
    w, h = img.size

    meta = {
        "ver": "1.0.27",
        "importer": "image",
        "imported": True,
        "uuid": uuid_val,
        "files": [".json", ".png"],
        "subMetas": {
            "6c48a": {
                "importer": "texture",
                "uuid": f"{uuid_val}@6c48a",
                "displayName": display_name,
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
                    "imageUuidOrDatabaseUri": uuid_val,
                    "visible": False
                },
                "ver": "1.0.22",
                "imported": True,
                "files": [".json"],
                "subMetas": {}
            },
            "f9941": {
                "importer": "sprite-frame",
                "uuid": f"{uuid_val}@f9941",
                "displayName": display_name,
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
                    "imageUuidOrDatabaseUri": f"{uuid_val}@6c48a",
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
            "redirect": f"{uuid_val}@6c48a"
        }
    }

    meta_path = f"{image_path}.meta"
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    return w, h, uuid_val

# 生成新的 UUID
panel_uuid = str(uuid.uuid4())
probg_uuid = str(uuid.uuid4())

print(f"  panel_morandi UUID: {panel_uuid}")
print(f"  probg_morandi UUID: {probg_uuid}")

# 创建 meta 文件
panel_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_morandi.png')
probg_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'probg_morandi.png')

panel_w, panel_h, _ = create_meta(panel_path, panel_uuid, 'panel_morandi')
probg_w, probg_h, _ = create_meta(probg_path, probg_uuid, 'probg_morandi')

print(f"  ✅ panel_morandi.png.meta ({panel_w}×{panel_h})")
print(f"  ✅ probg_morandi.png.meta ({probg_w}×{probg_h})")

# === 2. 更新 prefab 中的引用 ===
print("\n2. 更新 prefab 引用...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 替换节点的 SpriteFrame 引用
replacements = {
    23: ('content', f'{panel_uuid}@f9941'),         # content 使用 panel_morandi
    24: ('bg_otherbox-001', f'{panel_uuid}@f9941'), # bg_otherbox-001 使用 panel_morandi
    75: ('probg', f'{probg_uuid}@f9941')            # probg 使用 probg_morandi
}

updated_nodes = []

for node_id, (node_name, new_uuid) in replacements.items():
    node = prefab[node_id]

    for comp_ref in node.get('_components', []):
        if comp_ref and isinstance(comp_ref, dict):
            comp = prefab[comp_ref['__id__']]
            if comp.get('__type__') == 'cc.Sprite':
                # 更新 SpriteFrame 引用
                comp['_spriteFrame'] = {
                    '__uuid__': new_uuid,
                    '__expectedType__': 'cc.SpriteFrame'
                }
                # 重置颜色为白色（因为现在图片本身就是莫兰迪色）
                comp['_color'] = {
                    '__type__': 'cc.Color',
                    'r': 255,
                    'g': 255,
                    'b': 255,
                    'a': 255
                }
                updated_nodes.append(node_name)
                print(f"  ✅ {node_name} → panel_morandi.png")

# 保存 prefab
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ prefab 已更新为莫兰迪配色！")
print("="*60)
print(f"\n共更新 {len(updated_nodes)} 个节点:")
for name in updated_nodes:
    print(f"  • {name}")
print("\n配色效果:")
print("  • 顶部背景面板: 淡莫兰迪粉 #EAD5DC")
print("  • 道具背景: 莫兰迪粉 #E4B7B2")
print("  • 边框: 保持现有猫咪边框")
print("\n✨ 请在 Cocos Creator 中查看效果")
