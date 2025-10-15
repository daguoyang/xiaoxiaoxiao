#!/usr/bin/env python3
"""
添加头像框到 gameplayHud_v2
"""

from PIL import Image
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("添加头像框")
print("="*60)

# === 1. 处理头像框图片 ===
print("\n1. 处理图片...")

src_img = os.path.join(base_dir, 'IMG_9001.PNG')
img = Image.open(src_img)
original_w, original_h = img.size
print(f"   原始尺寸: {original_w} × {original_h}")

# 调整到 256×256（头像框不需要太大）
target_size = 256
if original_w > original_h:
    new_w = target_size
    new_h = int(original_h * target_size / original_w)
else:
    new_h = target_size
    new_w = int(original_w * target_size / original_h)

img_resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
print(f"   调整后尺寸: {new_w} × {new_h}")

# 保存
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'v2_hud', 'avatar_frame_v2.png')
img_resized.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: avatar_frame_v2.png")

# === 2. 创建 meta 文件 ===
print("\n2. 创建 meta 文件...")

avatar_uuid = str(uuid.uuid4())
print(f"   UUID: {avatar_uuid}")

meta = {
    "ver": "1.0.27",
    "importer": "image",
    "imported": True,
    "uuid": avatar_uuid,
    "files": [".json", ".png"],
    "subMetas": {
        "6c48a": {
            "importer": "texture",
            "uuid": f"{avatar_uuid}@6c48a",
            "displayName": "avatar_frame_v2",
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
                "imageUuidOrDatabaseUri": avatar_uuid,
                "visible": False
            },
            "ver": "1.0.22",
            "imported": True,
            "files": [".json"],
            "subMetas": {}
        },
        "f9941": {
            "importer": "sprite-frame",
            "uuid": f"{avatar_uuid}@f9941",
            "displayName": "avatar_frame_v2",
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
                "imageUuidOrDatabaseUri": f"{avatar_uuid}@6c48a",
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
        "redirect": f"{avatar_uuid}@6c48a"
    }
}

meta_path = f"{dst_path}.meta"
with open(meta_path, 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False, indent=2)

print(f"   ✅ meta 文件已创建")

# === 3. 在 prefab 中添加头像框节点 ===
print("\n3. 添加头像框节点到 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 查找 head6（头像）节点的位置
head6_node = prefab[17]
head6_pos = head6_node.get('_lpos', {})
print(f"   头像位置: ({head6_pos.get('x', 0)}, {head6_pos.get('y', 0)})")

# 找到父节点（通常是 top 或 content）
parent_id = head6_node.get('_parent', {}).get('__id__', 10)
print(f"   父节点 ID: {parent_id}")

# 创建头像框节点
avatar_frame_id = len(prefab)

# 头像框节点
prefab.append({
    "__type__": "cc.Node",
    "_name": "AvatarFrame_v2",
    "_objFlags": 0,
    "_parent": {"__id__": parent_id},
    "_children": [],
    "_active": True,
    "_components": [
        {"__id__": avatar_frame_id + 1},
        {"__id__": avatar_frame_id + 2}
    ],
    "_prefab": None,
    "_lpos": {
        "__type__": "cc.Vec3",
        "x": head6_pos.get('x', 0),
        "y": head6_pos.get('y', 0),
        "z": 0
    },
    "_lrot": {
        "__type__": "cc.Quat",
        "x": 0, "y": 0, "z": 0, "w": 1
    },
    "_lscale": {
        "__type__": "cc.Vec3",
        "x": 1.7, "y": 1.7, "z": 1  # 和头像一样的缩放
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
    "node": {"__id__": avatar_frame_id},
    "_enabled": True,
    "_contentSize": {
        "__type__": "cc.Size",
        "width": 120,
        "height": 120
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
    "node": {"__id__": avatar_frame_id},
    "_enabled": True,
    "_customMaterial": None,
    "_srcBlendFactor": 2,
    "_dstBlendFactor": 4,
    "_color": {
        "__type__": "cc.Color",
        "r": 255, "g": 255, "b": 255, "a": 255
    },
    "_spriteFrame": {
        "__uuid__": f"{avatar_uuid}@f9941",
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

print(f"   ✅ AvatarFrame_v2 节点已创建（节点 {avatar_frame_id}）")

# 添加到父节点的 children 列表
parent_node = prefab[parent_id]
if '_children' not in parent_node:
    parent_node['_children'] = []
parent_node['_children'].append({"__id__": avatar_frame_id})

# 保存
with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 头像框添加完成！")
print("="*60)
print(f"\n配置:")
print(f"  • 节点名称: AvatarFrame_v2")
print(f"  • 节点 ID: {avatar_frame_id}")
print(f"  • 图片尺寸: {new_w}×{new_h}")
print(f"  • 显示大小: 120×120")
print(f"  • 缩放: 1.7 倍（与头像一致）")
print(f"  • 位置: 与头像重叠")
print(f"\n特点:")
print(f"  • 粉色猫咪造型")
print(f"  • 莫兰迪粉色")
print(f"  • 可爱温柔")
print(f"\n请在 Cocos Creator 中查看效果！")
