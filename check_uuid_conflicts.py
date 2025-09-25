#!/usr/bin/env python3
import os
import json
import re

def extract_uuid_from_meta(file_path):
    """从meta文件中提取UUID"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data.get('uuid', None)
    except:
        return None

def get_relative_path(full_path, base_path):
    """获取相对路径"""
    return os.path.relpath(full_path, base_path)

def main():
    current_project = "assets/"
    source_project = "糖果消消乐-经典三消3.8 5/assets/"

    # 收集当前项目的UUID
    current_uuids = {}
    for root, dirs, files in os.walk(current_project):
        for file in files:
            if file.endswith('.meta'):
                file_path = os.path.join(root, file)
                relative_path = get_relative_path(file_path, current_project)
                uuid = extract_uuid_from_meta(file_path)
                if uuid:
                    current_uuids[relative_path] = uuid

    # 收集源码项目的UUID
    source_uuids = {}
    for root, dirs, files in os.walk(source_project):
        for file in files:
            if file.endswith('.meta'):
                file_path = os.path.join(root, file)
                relative_path = get_relative_path(file_path, source_project)
                uuid = extract_uuid_from_meta(file_path)
                if uuid:
                    source_uuids[relative_path] = uuid

    # 检查冲突
    conflicts = []
    for relative_path in source_uuids:
        if relative_path in current_uuids:
            if current_uuids[relative_path] == source_uuids[relative_path]:
                conflicts.append(relative_path)

    print(f"🔍 UUID冲突检查结果")
    print(f"=" * 50)
    print(f"当前项目 meta 文件数: {len(current_uuids)}")
    print(f"源码项目 meta 文件数: {len(source_uuids)}")
    print(f"发现冲突数量: {len(conflicts)}")
    print(f"冲突率: {len(conflicts)/len(source_uuids)*100:.1f}%")
    print()

    if conflicts:
        print("🔴 存在UUID冲突的文件:")
        print("-" * 30)
        for conflict in sorted(conflicts)[:20]:  # 显示前20个
            print(f"  {conflict}")

        if len(conflicts) > 20:
            print(f"  ... 还有 {len(conflicts) - 20} 个冲突文件")

    # 按类型统计冲突
    conflict_types = {
        'script': 0,
        'prefab': 0,
        'scene': 0,
        'resource': 0,
        'other': 0
    }

    for conflict in conflicts:
        if '/script/' in conflict:
            conflict_types['script'] += 1
        elif '/prefab/' in conflict:
            conflict_types['prefab'] += 1
        elif '/scene/' in conflict:
            conflict_types['scene'] += 1
        elif '/resources/' in conflict:
            conflict_types['resource'] += 1
        else:
            conflict_types['other'] += 1

    print()
    print("📊 冲突类型统计:")
    print("-" * 20)
    for type_name, count in conflict_types.items():
        if count > 0:
            print(f"  {type_name}: {count}")

if __name__ == "__main__":
    main()