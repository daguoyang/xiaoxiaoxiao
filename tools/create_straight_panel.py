#!/usr/bin/env python3
"""
创建平直的圆角矩形背景（无圆形洞）
"""

from PIL import Image, ImageDraw
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("创建平直圆角矩形背景")
print("="*60)

# === 1. 创建圆角矩形图片 ===
print("\n1. 创建圆角矩形...")

# 尺寸：350×264（和 content 一样）
width = 350
height = 264
corner_radius = 30  # 圆角半径

# 创建透明背景
img = Image.new('RGBA', (width, height), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# 绘制圆角矩形
# PIL 的 rounded_rectangle 方法
draw.rounded_rectangle(
    [(0, 0), (width, height)],
    radius=corner_radius,
    fill=(255, 255, 255, 255)  # 白色填充
)

print(f"   尺寸: {width}×{height}")
print(f"   圆角半径: {corner_radius}")

# 保存
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_straight.png')
os.makedirs(os.path.dirname(dst_path), exist_ok=True)
img.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: panel_straight.png")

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
            "displayName": "panel_straight",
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
            "displayName": "panel_straight",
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

nodes_to_update = {
    23: 'content',
    24: 'bg_otherbox-001'
}

for node_id, name in nodes_to_update.items():
    node = prefab[node_id]

    for comp_ref in node.get('_components', []):
        if comp_ref and isinstance(comp_ref, dict):
            comp = prefab[comp_ref['__id__']]

            if comp.get('__type__') == 'cc.UITransform':
                # 调整大小为图片实际尺寸
                comp['_contentSize'] = {
                    '__type__': 'cc.Size',
                    'width': width,
                    'height': height
                }
                print(f"   ✅ {name}: UITransform 设置为 {width}×{height}")

            if comp.get('__type__') == 'cc.Sprite':
                # 使用新的平直圆角矩形
                comp['_spriteFrame'] = {
                    '__uuid__': f'{panel_uuid}@f9941',
                    '__expectedType__': 'cc.SpriteFrame'
                }
                comp['_color'] = morandi_color
                comp['_sizeMode'] = 0  # CUSTOM
                comp['_type'] = 0  # SIMPLE
                print(f"   ✅ {name}: 使用 panel_straight + 莫兰迪粉色")

with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 平直圆角矩形背景创建完成！")
print("="*60)
print(f"\n特点:")
print(f"  • 纯圆角矩形（无圆形洞）")
print(f"  • 上下边缘平直")
print(f"  • 尺寸: {width}×{height}")
print(f"  • 圆角半径: {corner_radius}px")
print(f"  • 颜色: 莫兰迪淡粉 #EAD5DC")
print(f"\n效果:")
print(f"  • 去掉了头像上下的弧形凹陷")
print(f"  • 整体更简洁、现代")
print(f"  • 与源码明显不同")
print(f"\n请在 Cocos Creator 中查看效果！")
