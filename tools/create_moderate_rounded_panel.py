#!/usr/bin/env python3
"""
创建适中圆角的背景（参考源码，不要太圆）
"""

from PIL import Image, ImageDraw
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("创建适中圆角背景（参考源码风格）")
print("="*60)

# === 1. 创建适中圆角矩形 ===
print("\n1. 创建适中圆角背景...")

# 尺寸：700×264
width = 700
height = 264
# 适中的圆角半径：50-60px 左右（不是高度的一半，而是适度圆润）
corner_radius = 55  # 源码看起来大概是这个范围

# 创建透明背景
img = Image.new('RGBA', (width, height), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# 绘制圆角矩形
draw.rounded_rectangle(
    [(0, 0), (width-1, height-1)],
    radius=corner_radius,
    fill=(255, 255, 255, 255)  # 白色填充
)

print(f"   尺寸: {width}×{height}")
print(f"   圆角半径: {corner_radius}px")
print(f"   效果: 适中圆润，不会太夸张")

# 保存
dst_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_rounded.png')
os.makedirs(os.path.dirname(dst_path), exist_ok=True)
img.save(dst_path, 'PNG', optimize=True)
print(f"   ✅ 已保存: panel_rounded.png")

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
            "displayName": "panel_rounded",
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
            "displayName": "panel_rounded",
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

# === 3. 创建带颜色的预览版本 ===
print("\n3. 创建带颜色的预览版本...")

img_colored = Image.new('RGBA', (width, height), (0, 0, 0, 0))
draw_colored = ImageDraw.Draw(img_colored)

# 绘制带莫兰迪粉色的版本
draw_colored.rounded_rectangle(
    [(0, 0), (width-1, height-1)],
    radius=corner_radius,
    fill=(234, 213, 220, 255)  # 莫兰迪淡粉色
)

# 添加边框
draw_colored.rounded_rectangle(
    [(2, 2), (width-3, height-3)],
    radius=corner_radius-2,
    outline=(180, 150, 170, 255),
    width=3
)

preview_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_rounded_preview.png')
img_colored.save(preview_path, 'PNG', optimize=True)
print(f"   ✅ 预览版本已保存: panel_rounded_preview.png")

# === 4. 更新 prefab ===
print("\n4. 更新 prefab...")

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

# 找到 content 节点
def find_node_by_name(data, name):
    for i, item in enumerate(data):
        if isinstance(item, dict) and item.get('_name') == name:
            return i, item
    return None, None

content_id, content_node = find_node_by_name(prefab, 'content')

if content_id:
    components = content_node.get('_components', [])

    for comp_ref in components:
        if isinstance(comp_ref, dict):
            comp_id = comp_ref.get('__id__')
            comp = prefab[comp_id]
            comp_type = comp.get('__type__')

            if comp_type == 'cc.UITransform':
                comp['_contentSize'] = {
                    '__type__': 'cc.Size',
                    'width': width,
                    'height': height
                }
                print(f"   ✅ UITransform: 设置为 {width}×{height}")

            elif comp_type == 'cc.Sprite':
                comp['_spriteFrame'] = {
                    '__uuid__': f'{panel_uuid}@f9941',
                    '__expectedType__': 'cc.SpriteFrame'
                }
                comp['_color'] = morandi_color
                comp['_sizeMode'] = 0
                comp['_type'] = 0
                comp['_isTrimmedMode'] = False
                print(f"   ✅ Sprite: 使用 panel_rounded + 莫兰迪粉色")

    with open(prefab_path, 'w', encoding='utf-8') as f:
        json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 适中圆角背景创建完成！")
print("="*60)
print(f"\n特点:")
print(f"  • 适中圆角（{corner_radius}px，不是高度的一半）")
print(f"  • 参考源码风格，既圆润又不夸张")
print(f"  • 尺寸: {width}×{height}")
print(f"  • 颜色: 莫兰迪淡粉 #EAD5DC")
print(f"\n如果还是太圆或太直，可以调整 corner_radius：")
print(f"  • 当前: {corner_radius}px")
print(f"  • 更圆润: 增加到 65-70")
print(f"  • 更方正: 减少到 40-45")
print(f"\n请在 Cocos Creator 中查看效果！")
