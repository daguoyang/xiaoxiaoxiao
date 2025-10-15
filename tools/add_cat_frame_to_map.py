#!/usr/bin/env python3
"""
在地图页的 local 头像节点上添加猫咪头像框
"""

import json
import os

base_dir = os.path.dirname(os.path.dirname(__file__))
prefab_path = os.path.join(base_dir, 'assets', 'resources', 'prefab', 'pieces', 'map.prefab')

print("="*60)
print("在地图页添加猫咪头像框")
print("="*60)

with open(prefab_path, 'r') as f:
    data = json.load(f)

# avatar_frame_cat 的 UUID（从 gameplayHud_v2.prefab 中获取）
frame_uuid = 'a5464f7b-8520-45c6-acb5-741bb6913d09'

# 查找 local 节点
def find_node_by_name(data, name):
    for i, item in enumerate(data):
        if isinstance(item, dict) and item.get('_name') == name:
            return i, item
    return None, None

local_id, local_node = find_node_by_name(data, 'local')

if not local_id:
    print("❌ 未找到 local 节点")
    exit(1)

print(f"\n✅ 找到 local 节点 (ID: {local_id})")
print(f"   当前子节点: {local_node.get('_children', [])}")

# 创建猫咪头像框节点
new_frame_id = len(data)

frame_node = {
    "__type__": "cc.Node",
    "_name": "cat_frame",
    "_objFlags": 0,
    "__editorExtras__": {},
    "_parent": {"__id__": local_id},
    "_children": [],
    "_active": True,
    "_components": [
        {"__id__": new_frame_id + 1},
        {"__id__": new_frame_id + 3}
    ],
    "_prefab": {"__id__": new_frame_id + 5},
    "_lpos": {"__type__": "cc.Vec3", "x": 0, "y": 0, "z": 0},
    "_lrot": {"__type__": "cc.Quat", "x": 0, "y": 0, "z": 0, "w": 1},
    "_lscale": {"__type__": "cc.Vec3", "x": 0.12, "y": 0.12, "z": 1},  # 缩小以适配地图头像
    "_mobility": 0,
    "_layer": 33554432,
    "_euler": {"__type__": "cc.Vec3", "x": 0, "y": 0, "z": 0},
    "_id": ""
}

ui_transform = {
    "__type__": "cc.UITransform",
    "_name": "",
    "_objFlags": 0,
    "__editorExtras__": {},
    "node": {"__id__": new_frame_id},
    "_enabled": True,
    "__prefab": {"__id__": new_frame_id + 2},
    "_contentSize": {"__type__": "cc.Size", "width": 2048, "height": 1788},
    "_anchorPoint": {"__type__": "cc.Vec2", "x": 0.5, "y": 0.5},
    "_id": ""
}

ui_transform_prefab = {
    "__type__": "cc.CompPrefabInfo",
    "fileId": "map_catframe_transform"
}

sprite = {
    "__type__": "cc.Sprite",
    "_name": "",
    "_objFlags": 0,
    "__editorExtras__": {},
    "node": {"__id__": new_frame_id},
    "_enabled": True,
    "__prefab": {"__id__": new_frame_id + 4},
    "_customMaterial": None,
    "_srcBlendFactor": 2,
    "_dstBlendFactor": 4,
    "_color": {"__type__": "cc.Color", "r": 255, "g": 255, "b": 255, "a": 255},
    "_spriteFrame": {"__uuid__": f"{frame_uuid}@f9941", "__expectedType__": "cc.SpriteFrame"},
    "_type": 0,
    "_fillType": 0,
    "_sizeMode": 1,  # TRIMMED - 使用原始大小
    "_fillCenter": {"__type__": "cc.Vec2", "x": 0, "y": 0},
    "_fillStart": 0,
    "_fillRange": 0,
    "_isTrimmedMode": True,
    "_useGrayscale": False,
    "_atlas": None,
    "_id": ""
}

sprite_prefab = {
    "__type__": "cc.CompPrefabInfo",
    "fileId": "map_catframe_sprite"
}

node_prefab = {
    "__type__": "cc.PrefabInfo",
    "root": {"__id__": 1},
    "asset": {"__id__": 0},
    "fileId": "map_catframe_node",
    "instance": None,
    "targetOverrides": None,
    "nestedPrefabInstanceRoots": None
}

# 添加到 prefab
data.append(frame_node)
data.append(ui_transform)
data.append(ui_transform_prefab)
data.append(sprite)
data.append(sprite_prefab)
data.append(node_prefab)

# 将猫咪框添加到 local 的子节点列表的开头（在头像图片之前，这样会显示在上方）
if '_children' not in local_node:
    local_node['_children'] = []

# 插入到开头 - 这样层级会在后面添加的头像图片之上
local_node['_children'].insert(0, {"__id__": new_frame_id})

print(f"\n✅ 已创建猫咪头像框节点 (ID: {new_frame_id})")
print(f"   位置: (0, 0) 相对于 local")
print(f"   缩放: 0.12 (适配地图小头像)")
print(f"   层级: 在 local 的第一个子节点（会显示在头像图片上方）")

# 保存
with open(prefab_path, 'w') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"\n✅ map.prefab 已更新保存！")
print("="*60)
print("完成！地图上的当前关卡头像现在会显示猫咪框装饰")
print("="*60)
