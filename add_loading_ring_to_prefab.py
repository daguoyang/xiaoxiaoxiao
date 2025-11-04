#!/usr/bin/env python3
"""
自动向 startLoading.prefab 添加 loadingRing 节点
"""

import json
import sys

def add_loading_ring_nodes(prefab_data):
    """
    添加 loadingRing 节点及其子节点到 prefab
    """

    # 获取当前最大的 __id__
    max_id = max(obj.get("__id__", -1) if isinstance(obj, dict) else -1 for obj in prefab_data)
    next_id = max_id + 1

    print(f"当前最大 ID: {max_id}, 新节点起始 ID: {next_id}")

    # 找到根节点 (startLoading)
    root_node = prefab_data[1]
    if root_node.get("_name") != "startLoading":
        print("错误：找不到 startLoading 根节点")
        return False

    # LoadingRing 组件的 UUID (从 LoadingRing.ts.meta 读取)
    loading_ring_uuid = "3acc579f-89bc-4de6-b12f-8fa9c74d1e8a"

    # === 创建 loadingRing 主节点 ===
    loading_ring_node_id = next_id
    loading_ring_node = {
        "__type__": "cc.Node",
        "_name": "loadingRing",
        "_objFlags": 0,
        "__editorExtras__": {},
        "_parent": {"__id__": 1},
        "_children": [
            {"__id__": next_id + 7},  # ringBg
            {"__id__": next_id + 13}  # ringFg
        ],
        "_active": True,
        "_components": [
            {"__id__": next_id + 1},  # UITransform
            {"__id__": next_id + 3}   # LoadingRing 组件
        ],
        "_prefab": {"__id__": next_id + 5},
        "_lpos": {
            "__type__": "cc.Vec3",
            "x": 0,
            "y": 150,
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
        },
        "_id": ""
    }

    # UITransform for loadingRing
    loading_ring_uitransform = {
        "__type__": "cc.UITransform",
        "_name": "",
        "_objFlags": 0,
        "__editorExtras__": {},
        "node": {"__id__": next_id},
        "_enabled": True,
        "__prefab": {"__id__": next_id + 2},
        "_contentSize": {
            "__type__": "cc.Size",
            "width": 300,
            "height": 300
        },
        "_anchorPoint": {
            "__type__": "cc.Vec2",
            "x": 0.5,
            "y": 0.5
        },
        "_id": ""
    }

    uitransform_prefab_info = {
        "__type__": "cc.CompPrefabInfo",
        "fileId": "uitransform001"
    }

    # LoadingRing 组件
    loading_ring_component = {
        "__type__": loading_ring_uuid,
        "_name": "",
        "_objFlags": 0,
        "__editorExtras__": {},
        "node": {"__id__": next_id},
        "_enabled": True,
        "__prefab": {"__id__": next_id + 4},
        "ringBg": {"__id__": next_id + 9},  # ringBg 的 Graphics 组件
        "ringFg": {"__id__": next_id + 15}, # ringFg 的 Graphics 组件
        "radius": 100,
        "thickness": 15,
        "segments": 60,
        "dotRadius": 6,
        "colorProgress": {
            "__type__": "cc.Color",
            "r": 0,
            "g": 224,
            "b": 184,
            "a": 255
        },
        "colorBg": {
            "__type__": "cc.Color",
            "r": 201,
            "g": 212,
            "b": 224,
            "a": 200
        },
        "_id": ""
    }

    loading_ring_comp_prefab_info = {
        "__type__": "cc.CompPrefabInfo",
        "fileId": "loadingring001"
    }

    loading_ring_prefab_info = {
        "__type__": "cc.PrefabInfo",
        "root": {"__id__": 1},
        "asset": {"__id__": 0},
        "fileId": "loadingringnode001",
        "instance": None,
        "targetOverrides": None,
        "nestedPrefabInstanceRoots": None
    }

    # === 创建 ringBg 子节点 ===
    ring_bg_node = {
        "__type__": "cc.Node",
        "_name": "ringBg",
        "_objFlags": 0,
        "__editorExtras__": {},
        "_parent": {"__id__": next_id},
        "_children": [],
        "_active": True,
        "_components": [
            {"__id__": next_id + 8},  # UITransform
            {"__id__": next_id + 10}  # Graphics
        ],
        "_prefab": {"__id__": next_id + 11},
        "_lpos": {
            "__type__": "cc.Vec3",
            "x": 0, "y": 0, "z": 0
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
        },
        "_id": ""
    }

    ring_bg_uitransform = {
        "__type__": "cc.UITransform",
        "_name": "",
        "_objFlags": 0,
        "__editorExtras__": {},
        "node": {"__id__": next_id + 7},
        "_enabled": True,
        "__prefab": {"__id__": next_id + 9},
        "_contentSize": {
            "__type__": "cc.Size",
            "width": 300,
            "height": 300
        },
        "_anchorPoint": {
            "__type__": "cc.Vec2",
            "x": 0.5,
            "y": 0.5
        },
        "_id": ""
    }

    ring_bg_uitransform_prefab = {
        "__type__": "cc.CompPrefabInfo",
        "fileId": "ringbguit001"
    }

    ring_bg_graphics = {
        "__type__": "cc.Graphics",
        "_name": "",
        "_objFlags": 0,
        "__editorExtras__": {},
        "node": {"__id__": next_id + 7},
        "_enabled": True,
        "__prefab": {"__id__": next_id + 10},
        "_customMaterial": None,
        "_srcBlendFactor": 2,
        "_dstBlendFactor": 4,
        "_color": {
            "__type__": "cc.Color",
            "r": 255, "g": 255, "b": 255, "a": 255
        },
        "_lineWidth": 1,
        "_strokeColor": {
            "__type__": "cc.Color",
            "r": 0, "g": 0, "b": 0, "a": 255
        },
        "_lineJoin": 2,
        "_lineCap": 0,
        "_fillColor": {
            "__type__": "cc.Color",
            "r": 255, "g": 255, "b": 255, "a": 255
        },
        "_miterLimit": 10,
        "_id": ""
    }

    ring_bg_graphics_prefab = {
        "__type__": "cc.CompPrefabInfo",
        "fileId": "ringbggfx001"
    }

    ring_bg_prefab_info = {
        "__type__": "cc.PrefabInfo",
        "root": {"__id__": 1},
        "asset": {"__id__": 0},
        "fileId": "ringbgnode001",
        "instance": None,
        "targetOverrides": None,
        "nestedPrefabInstanceRoots": None
    }

    # === 创建 ringFg 子节点 ===
    ring_fg_node = {
        "__type__": "cc.Node",
        "_name": "ringFg",
        "_objFlags": 0,
        "__editorExtras__": {},
        "_parent": {"__id__": next_id},
        "_children": [],
        "_active": True,
        "_components": [
            {"__id__": next_id + 14},  # UITransform
            {"__id__": next_id + 16}   # Graphics
        ],
        "_prefab": {"__id__": next_id + 17},
        "_lpos": {
            "__type__": "cc.Vec3",
            "x": 0, "y": 0, "z": 0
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
        },
        "_id": ""
    }

    ring_fg_uitransform = {
        "__type__": "cc.UITransform",
        "_name": "",
        "_objFlags": 0,
        "__editorExtras__": {},
        "node": {"__id__": next_id + 13},
        "_enabled": True,
        "__prefab": {"__id__": next_id + 15},
        "_contentSize": {
            "__type__": "cc.Size",
            "width": 300,
            "height": 300
        },
        "_anchorPoint": {
            "__type__": "cc.Vec2",
            "x": 0.5,
            "y": 0.5
        },
        "_id": ""
    }

    ring_fg_uitransform_prefab = {
        "__type__": "cc.CompPrefabInfo",
        "fileId": "ringfguit001"
    }

    ring_fg_graphics = {
        "__type__": "cc.Graphics",
        "_name": "",
        "_objFlags": 0,
        "__editorExtras__": {},
        "node": {"__id__": next_id + 13},
        "_enabled": True,
        "__prefab": {"__id__": next_id + 16},
        "_customMaterial": None,
        "_srcBlendFactor": 2,
        "_dstBlendFactor": 4,
        "_color": {
            "__type__": "cc.Color",
            "r": 255, "g": 255, "b": 255, "a": 255
        },
        "_lineWidth": 1,
        "_strokeColor": {
            "__type__": "cc.Color",
            "r": 0, "g": 0, "b": 0, "a": 255
        },
        "_lineJoin": 2,
        "_lineCap": 0,
        "_fillColor": {
            "__type__": "cc.Color",
            "r": 255, "g": 255, "b": 255, "a": 255
        },
        "_miterLimit": 10,
        "_id": ""
    }

    ring_fg_graphics_prefab = {
        "__type__": "cc.CompPrefabInfo",
        "fileId": "ringfggfx001"
    }

    ring_fg_prefab_info = {
        "__type__": "cc.PrefabInfo",
        "root": {"__id__": 1},
        "asset": {"__id__": 0},
        "fileId": "ringfgnode001",
        "instance": None,
        "targetOverrides": None,
        "nestedPrefabInstanceRoots": None
    }

    # 添加所有节点到 prefab_data
    prefab_data.extend([
        loading_ring_node,          # next_id
        loading_ring_uitransform,   # next_id + 1
        uitransform_prefab_info,    # next_id + 2
        loading_ring_component,     # next_id + 3
        loading_ring_comp_prefab_info, # next_id + 4
        loading_ring_prefab_info,   # next_id + 5
        None,                       # next_id + 6 (占位)
        ring_bg_node,               # next_id + 7
        ring_bg_uitransform,        # next_id + 8
        ring_bg_uitransform_prefab, # next_id + 9
        ring_bg_graphics,           # next_id + 10
        ring_bg_graphics_prefab,    # next_id + 11
        ring_bg_prefab_info,        # next_id + 12
        ring_fg_node,               # next_id + 13
        ring_fg_uitransform,        # next_id + 14
        ring_fg_uitransform_prefab, # next_id + 15
        ring_fg_graphics,           # next_id + 16
        ring_fg_graphics_prefab,    # next_id + 17
        ring_fg_prefab_info         # next_id + 18
    ])

    # 将 loadingRing 添加到根节点的 children 列表
    root_node["_children"].append({"__id__": next_id})

    print(f"✅ 成功添加 loadingRing 节点 (ID: {next_id})")
    print(f"   ├── ringBg (ID: {next_id + 7})")
    print(f"   └── ringFg (ID: {next_id + 13})")

    return True

def main():
    prefab_path = "assets/resources/prefab/ui2/startLoading.prefab"
    backup_path = "assets/resources/prefab/ui2/startLoading.prefab.backup"

    print(f"📖 读取 prefab: {prefab_path}")

    try:
        with open(prefab_path, 'r', encoding='utf-8') as f:
            prefab_data = json.load(f)
    except Exception as e:
        print(f"❌ 读取失败: {e}")
        return 1

    # 备份原文件
    print(f"💾 备份原文件到: {backup_path}")
    try:
        with open(backup_path, 'w', encoding='utf-8') as f:
            json.dump(prefab_data, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"❌ 备份失败: {e}")
        return 1

    # 添加圆环节点
    if not add_loading_ring_nodes(prefab_data):
        print("❌ 添加节点失败")
        return 1

    # 保存修改后的 prefab
    print(f"💾 保存修改后的 prefab")
    try:
        with open(prefab_path, 'w', encoding='utf-8') as f:
            json.dump(prefab_data, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"❌ 保存失败: {e}")
        return 1

    print("\n🎉 完成！loadingRing 节点已添加到 prefab")
    print("\n下一步:")
    print("1. 在 Cocos Creator 中刷新资源")
    print("2. 打开 startLoading.prefab")
    print("3. 应该能看到 loadingRing 节点")
    print("4. 调整参数 (位置、颜色、大小)")
    print("5. 保存并运行测试")

    return 0

if __name__ == "__main__":
    sys.exit(main())
