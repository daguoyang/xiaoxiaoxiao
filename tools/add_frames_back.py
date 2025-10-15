#!/usr/bin/env python3
"""
重新添加边框到 gameplayHud_v2.prefab
"""

import json
import os
import uuid
from shutil import copy2
from PIL import Image

base_dir = os.path.dirname(os.path.dirname(__file__))

# 生成 UUID
target_uuid = str(uuid.uuid4())
steps_uuid = str(uuid.uuid4())

print("="*60)
print("重新添加边框")
print("="*60)

print(f"\n生成 UUID:")
print(f"  target: {target_uuid}")
print(f"  steps: {steps_uuid}")

# === 1. 复制图片到资源目录 ===
print(f"\n1. 复制图片...")

hud_dir = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'v2_hud')
os.makedirs(hud_dir, exist_ok=True)

target_src = os.path.join(base_dir, 'IMG_8995.PNG')
target_dst = os.path.join(hud_dir, 'target_frame.png')

steps_src = os.path.join(base_dir, 'IMG_9020.PNG')
steps_dst = os.path.join(hud_dir, 'steps_frame.png')

copy2(target_src, target_dst)
copy2(steps_src, steps_dst)

print(f"  ✅ target_frame.png")
print(f"  ✅ steps_frame.png")

# === 2. 创建 meta 文件 ===
print(f"\n2. 创建 meta 文件...")

def create_meta(image_path, uuid_val, display_name):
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

    return w, h

target_w, target_h = create_meta(target_dst, target_uuid, 'target_frame')
steps_w, steps_h = create_meta(steps_dst, steps_uuid, 'steps_frame')

print(f"  ✅ target_frame.png.meta ({target_w}×{target_h})")
print(f"  ✅ steps_frame.png.meta ({steps_w}×{steps_h})")

# === 3. 在 prefab 中添加边框节点 ===
print(f"\n3. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 找到合适的父节点（通常是 Canvas 的子节点）
# 查找节点 10 作为父节点
parent_node_id = 10

# 创建 TargetFrame 节点
target_frame_id = len(prefab)
prefab.append({
    "__type__": "cc.Node",
    "_name": "TargetFrame_v2",
    "_objFlags": 0,
    "_parent": {"__id__": parent_node_id},
    "_children": [],
    "_active": True,
    "_components": [
        {"__id__": target_frame_id + 1},
        {"__id__": target_frame_id + 2}
    ],
    "_prefab": None,
    "_lpos": {
        "__type__": "cc.Vec3",
        "x": -180,
        "y": -200,
        "z": 0
    },
    "_lrot": {
        "__type__": "cc.Quat",
        "x": 0, "y": 0, "z": 0, "w": 1
    },
    "_lscale": {
        "__type__": "cc.Vec3",
        "x": 1, "y": 1, "z": 1
    },
    "_mobility": 0,
    "_layer": 33554432,
    "_euler": {
        "__type__": "cc.Vec3",
        "x": 0, "y": 0, "z": 0
    }
})

# UITransform
prefab.append({
    "__type__": "cc.UITransform",
    "_name": "",
    "_objFlags": 0,
    "node": {"__id__": target_frame_id},
    "_enabled": True,
    "_contentSize": {
        "__type__": "cc.Size",
        "width": 180,
        "height": 137
    },
    "_anchorPoint": {
        "__type__": "cc.Vec2",
        "x": 0.5,
        "y": 0.5
    }
})

# Sprite
prefab.append({
    "__type__": "cc.Sprite",
    "_name": "",
    "_objFlags": 0,
    "node": {"__id__": target_frame_id},
    "_enabled": True,
    "_customMaterial": None,
    "_srcBlendFactor": 2,
    "_dstBlendFactor": 4,
    "_color": {
        "__type__": "cc.Color",
        "r": 255, "g": 255, "b": 255, "a": 255
    },
    "_spriteFrame": {
        "__uuid__": f"{target_uuid}@f9941",
        "__expectedType__": "cc.SpriteFrame"
    },
    "_type": 0,
    "_fillType": 0,
    "_sizeMode": 1,
    "_fillCenter": {"__type__": "cc.Vec2", "x": 0, "y": 0},
    "_fillStart": 0,
    "_fillRange": 0,
    "_isTrimmedMode": True,
    "_useGrayscale": False,
    "_atlas": None
})

print(f"  ✅ TargetFrame_v2 (节点 {target_frame_id})")

# 创建 StepsFrame 节点
steps_frame_id = len(prefab)
prefab.append({
    "__type__": "cc.Node",
    "_name": "StepsFrame_v2",
    "_objFlags": 0,
    "_parent": {"__id__": parent_node_id},
    "_children": [],
    "_active": True,
    "_components": [
        {"__id__": steps_frame_id + 1},
        {"__id__": steps_frame_id + 2}
    ],
    "_prefab": None,
    "_lpos": {
        "__type__": "cc.Vec3",
        "x": 210,
        "y": -200,
        "z": 0
    },
    "_lrot": {
        "__type__": "cc.Quat",
        "x": 0, "y": 0, "z": 0, "w": 1
    },
    "_lscale": {
        "__type__": "cc.Vec3",
        "x": 1, "y": 1, "z": 1
    },
    "_mobility": 0,
    "_layer": 33554432,
    "_euler": {
        "__type__": "cc.Vec3",
        "x": 0, "y": 0, "z": 0
    }
})

# UITransform
prefab.append({
    "__type__": "cc.UITransform",
    "_name": "",
    "_objFlags": 0,
    "node": {"__id__": steps_frame_id},
    "_enabled": True,
    "_contentSize": {
        "__type__": "cc.Size",
        "width": 180,
        "height": 180
    },
    "_anchorPoint": {
        "__type__": "cc.Vec2",
        "x": 0.5,
        "y": 0.5
    }
})

# Sprite
prefab.append({
    "__type__": "cc.Sprite",
    "_name": "",
    "_objFlags": 0,
    "node": {"__id__": steps_frame_id},
    "_enabled": True,
    "_customMaterial": None,
    "_srcBlendFactor": 2,
    "_dstBlendFactor": 4,
    "_color": {
        "__type__": "cc.Color",
        "r": 255, "g": 255, "b": 255, "a": 255
    },
    "_spriteFrame": {
        "__uuid__": f"{steps_uuid}@f9941",
        "__expectedType__": "cc.SpriteFrame"
    },
    "_type": 0,
    "_fillType": 0,
    "_sizeMode": 1,
    "_fillCenter": {"__type__": "cc.Vec2", "x": 0, "y": 0},
    "_fillStart": 0,
    "_fillRange": 0,
    "_isTrimmedMode": True,
    "_useGrayscale": False,
    "_atlas": None
})

print(f"  ✅ StepsFrame_v2 (节点 {steps_frame_id})")

# 添加到父节点的 children 列表
parent_node = prefab[parent_node_id]
if '_children' not in parent_node:
    parent_node['_children'] = []
parent_node['_children'].append({"__id__": target_frame_id})
parent_node['_children'].append({"__id__": steps_frame_id})

# 保存
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 边框已重新添加！")
print("="*60)
print("\n配置:")
print(f"  • TargetFrame_v2: (-180, -200), 180×137")
print(f"  • StepsFrame_v2: (210, -200), 180×180")
print(f"  • 使用完整原图，SIMPLE 模式")
print("\n图片位置:")
print(f"  • assets/res/ui/Sprite/v2_hud/target_frame.png")
print(f"  • assets/res/ui/Sprite/v2_hud/steps_frame.png")
