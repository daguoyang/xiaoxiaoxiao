#!/usr/bin/env python3
"""
创建可拼接的半圆角矩形背景
左边：左侧圆角，右侧直角
右边：右侧圆角，左侧直角
"""

from PIL import Image, ImageDraw
import os
import json
import uuid

base_dir = os.path.dirname(os.path.dirname(__file__))

print("="*60)
print("创建可拼接的半圆角矩形背景")
print("="*60)

# 总尺寸 350×264，分成左右两块
total_width = 350
height = 264
left_width = 175  # 左边一半
right_width = 175  # 右边一半
corner_radius = 30

# === 1. 创建左侧面板（左边圆角，右边直角） ===
print("\n1. 创建左侧面板（左侧圆角，右侧直角）...")

left_img = Image.new('RGBA', (left_width, height), (0, 0, 0, 0))
left_draw = ImageDraw.Draw(left_img)

# 绘制左侧圆角矩形：只有左上和左下圆角
# 方法：先画完整矩形，然后在左侧画圆角
left_draw.rectangle([(0, 0), (left_width-1, height-1)], fill=(255, 255, 255, 255))

# 用椭圆遮罩创建圆角
# 左上角圆角
left_draw.ellipse([(0, 0), (corner_radius*2, corner_radius*2)], fill=(255, 255, 255, 255))
left_draw.rectangle([(0, 0), (corner_radius, corner_radius)], fill=(0, 0, 0, 0))
left_draw.pieslice([(0, 0), (corner_radius*2, corner_radius*2)], 180, 270, fill=(255, 255, 255, 255))

# 左下角圆角
left_draw.ellipse([(0, height-corner_radius*2), (corner_radius*2, height)], fill=(255, 255, 255, 255))
left_draw.rectangle([(0, height-corner_radius), (corner_radius, height)], fill=(0, 0, 0, 0))
left_draw.pieslice([(0, height-corner_radius*2), (corner_radius*2, height)], 90, 180, fill=(255, 255, 255, 255))

# 使用更简单的方法：PIL 的 rounded_rectangle
left_img = Image.new('RGBA', (left_width, height), (0, 0, 0, 0))
left_draw = ImageDraw.Draw(left_img)

# 先画一个完整的左侧圆角矩形（扩展到右侧，这样右边是直角）
left_draw.rounded_rectangle(
    [(0, 0), (left_width + corner_radius, height-1)],
    radius=corner_radius,
    fill=(255, 255, 255, 255)
)

# 裁剪到实际宽度
left_img = left_img.crop((0, 0, left_width, height))

left_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_left.png')
left_img.save(left_path, 'PNG', optimize=True)
print(f"   ✅ panel_left.png ({left_width}×{height})")

# === 2. 创建右侧面板（右边圆角，左边直角） ===
print("\n2. 创建右侧面板（右侧圆角，左侧直角）...")

right_img = Image.new('RGBA', (right_width + corner_radius, height), (0, 0, 0, 0))
right_draw = ImageDraw.Draw(right_img)

# 画一个完整的右侧圆角矩形（扩展到左侧）
right_draw.rounded_rectangle(
    [(0, 0), (right_width + corner_radius - 1, height-1)],
    radius=corner_radius,
    fill=(255, 255, 255, 255)
)

# 裁剪掉左边多余部分，保留右侧圆角
right_img = right_img.crop((corner_radius, 0, right_width + corner_radius, height))

right_path = os.path.join(base_dir, 'assets', 'res', 'ui', 'Sprite', 'morandi', 'panel_right.png')
right_img.save(right_path, 'PNG', optimize=True)
print(f"   ✅ panel_right.png ({right_width}×{height})")

# === 3. 创建 meta 文件 ===
print("\n3. 创建 meta 文件...")

def create_meta(img_path, img_width, img_height, display_name):
    img_uuid = str(uuid.uuid4())

    meta = {
        "ver": "1.0.27",
        "importer": "image",
        "imported": True,
        "uuid": img_uuid,
        "files": [".json", ".png"],
        "subMetas": {
            "6c48a": {
                "importer": "texture",
                "uuid": f"{img_uuid}@6c48a",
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
                    "imageUuidOrDatabaseUri": img_uuid,
                    "visible": False
                },
                "ver": "1.0.22",
                "imported": True,
                "files": [".json"],
                "subMetas": {}
            },
            "f9941": {
                "importer": "sprite-frame",
                "uuid": f"{img_uuid}@f9941",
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
                    "width": img_width,
                    "height": img_height,
                    "rawWidth": img_width,
                    "rawHeight": img_height,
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
                        "rawPosition": [-img_width/2, -img_height/2, 0, img_width/2, -img_height/2, 0, -img_width/2, img_height/2, 0, img_width/2, img_height/2, 0],
                        "indexes": [0, 1, 2, 2, 1, 3],
                        "uv": [0, img_height, img_width, img_height, 0, 0, img_width, 0],
                        "nuv": [0, 0, 1, 0, 0, 1, 1, 1],
                        "minPos": [-img_width/2, -img_height/2, 0],
                        "maxPos": [img_width/2, img_height/2, 0]
                    },
                    "isUuid": True,
                    "imageUuidOrDatabaseUri": f"{img_uuid}@6c48a",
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
            "redirect": f"{img_uuid}@6c48a"
        }
    }

    with open(f"{img_path}.meta", 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    return img_uuid

left_uuid = create_meta(left_path, left_width, height, 'panel_left')
right_uuid = create_meta(right_path, right_width, height, 'panel_right')

print(f"   ✅ panel_left UUID: {left_uuid}")
print(f"   ✅ panel_right UUID: {right_uuid}")

# === 4. 更新 prefab ===
print("\n4. 更新 prefab...")

prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'ui', 'gameplayHud_v2.prefab')

with open(prefab_path, 'r', encoding='utf-8') as f:
    prefab = json.load(f)

morandi_color = {
    '__type__': 'cc.Color',
    'r': 234,
    'g': 213,
    'b': 220,
    'a': 255
}

# content (23) 用左侧面板
content_node = prefab[23]
content_node['_lpos']['x'] = -left_width / 2  # 左移
for comp_ref in content_node.get('_components', []):
    if comp_ref and isinstance(comp_ref, dict):
        comp = prefab[comp_ref['__id__']]
        if comp.get('__type__') == 'cc.UITransform':
            comp['_contentSize'] = {'__type__': 'cc.Size', 'width': left_width, 'height': height}
        if comp.get('__type__') == 'cc.Sprite':
            comp['_spriteFrame'] = {'__uuid__': f'{left_uuid}@f9941', '__expectedType__': 'cc.SpriteFrame'}
            comp['_color'] = morandi_color
            comp['_sizeMode'] = 0
            comp['_type'] = 0

print(f"   ✅ content: 左侧面板，位置 ({-left_width/2}, -216.8)")

# bg_otherbox-001 (24) 用右侧面板
bg_node = prefab[24]
bg_node['_lpos']['x'] = right_width / 2  # 右移
for comp_ref in bg_node.get('_components', []):
    if comp_ref and isinstance(comp_ref, dict):
        comp = prefab[comp_ref['__id__']]
        if comp.get('__type__') == 'cc.UITransform':
            comp['_contentSize'] = {'__type__': 'cc.Size', 'width': right_width, 'height': height}
        if comp.get('__type__') == 'cc.Sprite':
            comp['_spriteFrame'] = {'__uuid__': f'{right_uuid}@f9941', '__expectedType__': 'cc.SpriteFrame'}
            comp['_color'] = morandi_color
            comp['_sizeMode'] = 0
            comp['_type'] = 0

print(f"   ✅ bg_otherbox-001: 右侧面板，位置 ({right_width/2}, -216.8)")

with open(prefab_path, 'w', encoding='utf-8') as f:
    json.dump(prefab, f, ensure_ascii=False, indent=2)

print("\n" + "="*60)
print("✅ 拼接式圆角矩形创建完成！")
print("="*60)
print(f"\n设计:")
print(f"  • 左侧: {left_width}×{height} - 左边圆角，右边直角")
print(f"  • 右侧: {right_width}×{height} - 右边圆角，左边直角")
print(f"  • 拼接: 中间直角完美贴合")
print(f"  • 整体: 完整的圆角矩形，无凸起")
print(f"\n请在 Cocos Creator 中查看效果！")
