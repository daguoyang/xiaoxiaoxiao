#!/usr/bin/env python3
"""
创建胶囊形圆润背景（左右两边更圆润的弧形）
"""

from PIL import Image, ImageDraw
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("创建胶囊形圆润背景")
print("="*60)

# === 1. 创建胶囊形图片 ===
print("\n1. 创建胶囊形圆润背景...")

# 尺寸：700×264（更宽一些以容纳圆润的两边）
width = 700
height = 264
# 使用更大的圆角半径让左右两边更圆润（接近半圆）
corner_radius = height // 2  # 132，这样左右两边就是半圆形

# 创建透明背景
img = Image.new('RGBA', (width, height), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# 绘制胶囊形（圆角矩形，但圆角半径等于高度的一半）
# 这样左右两边就会变成完美的半圆
draw.rounded_rectangle(
    [(0, 0), (width-1, height-1)],
    radius=corner_radius,
    fill=(255, 255, 255, 255)  # 白色填充
)

print(f"   尺寸: {width}×{height}")
print(f"   圆角半径: {corner_radius} (等于高度的一半，形成胶囊形)")
print(f"   效果: 左右两边是完美的半圆，非常圆润")

# 保存
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_capsule.png')
os.makedirs(os.path.dirname(dst_path), exist_ok=True)
img.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: panel_capsule.png")

# === 2. 创建 meta 文件 ===
print("\n2. 创建 meta 文件...")

panel_uuid = str(uuid.uuid4())
print(f"   UUID: {panel_uuid}")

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
            "displayName": "panel_capsule",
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
            "displayName": "panel_capsule",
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
                "width": width,
                "height": height,
                "rawWidth": width,
                "rawHeight": height,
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
                    "rawPosition": [-width/2, -height/2, 0, width/2, -height/2, 0, -width/2, height/2, 0, width/2, height/2, 0],
                    "indexes": [0, 1, 2, 2, 1, 3],
                    "uv": [0, height, width, height, 0, 0, width, 0],
                    "nuv": [0, 0, 1, 0, 0, 1, 1, 1],
                    "minPos": [-width/2, -height/2, 0],
                    "maxPos": [width/2, height/2, 0]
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

meta_path = f"{dst_path}.meta"
with open(meta_path, 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False, indent=2)

print(f"   ✅ meta 文件已创建")

# === 3. 更新 prefab ===
print("\n3. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

# 莫兰迪淡粉色
morandi_color = {
    '__type__': 'cc.Color',
    'r': 234,
    'g': 213,
    'b': 220,
    'a': 255
}

# 更新 content 节点 (23)
content_node = prefab[23]
content_node['_lpos']['x'] = 0  # 居中

# 更新 content 的 UITransform (68)
content_transform = prefab[68]
content_transform['_contentSize'] = {
    '__type__': 'cc.Size',
    'width': width,
    'height': height
}
print(f"   ✅ content: UITransform 设置为 {width}×{height}")

# 更新 content 的 Sprite (70)
content_sprite = prefab[70]
content_sprite['_spriteFrame'] = {
    '__uuid__': f'{panel_uuid}@f9941',
    '__expectedType__': 'cc.SpriteFrame'
}
content_sprite['_color'] = morandi_color
content_sprite['_sizeMode'] = 0  # CUSTOM
content_sprite['_type'] = 0  # SIMPLE
print(f"   ✅ content: 使用 panel_capsule + 莫兰迪粉色")

# 确保 bg_otherbox-001 (24) 被禁用
bg_node = prefab[24]
bg_node['_active'] = False
print(f"   ✅ bg_otherbox-001: 已禁用")

with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 胶囊形圆润背景创建完成！")
print("="*60)
print(f"\n特点:")
print(f"  • 胶囊形状（左右两边是完美半圆）")
print(f"  • 圆角半径: {corner_radius}px (等于高度的一半)")
print(f"  • 尺寸: {width}×{height}")
print(f"  • 颜色: 莫兰迪淡粉 #EAD5DC")
print(f"\n效果:")
print(f"  • 左右两边非常圆润，像源码一样")
print(f"  • 整体流畅自然，无尖锐边角")
print(f"  • 与源码风格一致")
print(f"\n请在 Cocos Creator 中查看效果！")
