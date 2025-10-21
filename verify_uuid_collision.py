#!/usr/bin/env python3
"""
精确验证 UUID 碰撞
只提取 .meta 文件的顶层 uuid（资源自身的 UUID），不包括引用的 uuid
"""

from pathlib import Path
import json
import os

BASE_DIR = Path("/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5")
TARGET_DIR = Path("/Users/jiawanzi/Downloads/糖果消消乐-认真修改版")

def collect_meta_uuids(root_dir):
    """
    只提取 .meta 文件的顶层 uuid
    这才是资源自身的唯一标识符
    """
    uuid_map = {}  # uuid -> file path

    for meta_file in root_dir.rglob("*.meta"):
        try:
            with open(meta_file, 'r', encoding='utf-8') as f:
                data = json.load(f)

            # 只取顶层的 uuid 字段
            if 'uuid' in data:
                uuid = data['uuid']
                rel_path = str(meta_file.relative_to(root_dir))
                uuid_map[uuid] = rel_path

        except Exception as e:
            print(f"⚠️  读取失败: {meta_file.name} - {e}")
            continue

    return uuid_map

print("="*70)
print("UUID 碰撞精确验证")
print("="*70)

print(f"\n源码路径: {BASE_DIR}")
print(f"当前路径: {TARGET_DIR}")

print("\n正在收集源码 UUID...")
base_uuid_map = collect_meta_uuids(BASE_DIR)
print(f"✓ 源码 .meta 文件数量: {len(base_uuid_map)}")

print("\n正在收集当前项目 UUID...")
target_uuid_map = collect_meta_uuids(TARGET_DIR)
print(f"✓ 当前项目 .meta 文件数量: {len(target_uuid_map)}")

# 计算交集
base_uuids = set(base_uuid_map.keys())
target_uuids = set(target_uuid_map.keys())
collision_uuids = base_uuids & target_uuids

print("\n" + "="*70)
print("统计结果")
print("="*70)
print(f"BASE UUID 总数: {len(base_uuids)}")
print(f"TARGET UUID 总数: {len(target_uuids)}")
print(f"交集（碰撞）: {len(collision_uuids)}")

if len(collision_uuids) > 0:
    print(f"\n⚠️  发现 {len(collision_uuids)} 个 UUID 碰撞")

    # 创建输出目录
    output_dir = TARGET_DIR / "analysis"
    output_dir.mkdir(exist_ok=True)

    # 保存详细信息
    with open(output_dir / "base_uuids.txt", 'w') as f:
        for uuid in sorted(base_uuids):
            f.write(f"{uuid} -> {base_uuid_map[uuid]}\n")

    with open(output_dir / "target_uuids.txt", 'w') as f:
        for uuid in sorted(target_uuids):
            f.write(f"{uuid} -> {target_uuid_map[uuid]}\n")

    with open(output_dir / "uuid_intersection.txt", 'w') as f:
        f.write(f"UUID 碰撞数量: {len(collision_uuids)}\n\n")
        for uuid in sorted(collision_uuids):
            f.write(f"\nUUID: {uuid}\n")
            f.write(f"  源码: {base_uuid_map[uuid]}\n")
            f.write(f"  当前: {target_uuid_map[uuid]}\n")

    print(f"\n详细信息已保存到:")
    print(f"  {output_dir / 'base_uuids.txt'}")
    print(f"  {output_dir / 'target_uuids.txt'}")
    print(f"  {output_dir / 'uuid_intersection.txt'}")

    # 显示前 10 个碰撞
    print(f"\n碰撞样本 (前10个):")
    for uuid in sorted(list(collision_uuids))[:10]:
        print(f"\n  UUID: {uuid}")
        print(f"    源码文件: {base_uuid_map[uuid]}")
        print(f"    当前文件: {target_uuid_map[uuid]}")
else:
    print("\n✅ 没有 UUID 碰撞")

    # 仍然保存文件供查证
    output_dir = TARGET_DIR / "analysis"
    output_dir.mkdir(exist_ok=True)

    with open(output_dir / "base_uuids.txt", 'w') as f:
        for uuid in sorted(base_uuids):
            f.write(f"{uuid} -> {base_uuid_map[uuid]}\n")

    with open(output_dir / "target_uuids.txt", 'w') as f:
        for uuid in sorted(target_uuids):
            f.write(f"{uuid} -> {target_uuid_map[uuid]}\n")

    with open(output_dir / "uuid_intersection.txt", 'w') as f:
        f.write("UUID 碰撞数量: 0\n")
        f.write("没有发现 UUID 碰撞。\n")

    print(f"\n验证文件已保存到:")
    print(f"  {output_dir / 'base_uuids.txt'}")
    print(f"  {output_dir / 'target_uuids.txt'}")
    print(f"  {output_dir / 'uuid_intersection.txt'}")

print("\n" + "="*70)
print("结论")
print("="*70)

if len(collision_uuids) == 0:
    print("✅ 所有 .meta 文件的 UUID 都是唯一的，没有与源码碰撞")
else:
    collision_rate = (len(collision_uuids) / len(base_uuids)) * 100
    print(f"🔴 发现 UUID 碰撞: {len(collision_uuids)} 个")
    print(f"   碰撞率: {collision_rate:.1f}%")
    print(f"   这些 UUID 与源码完全相同，需要重新生成")
