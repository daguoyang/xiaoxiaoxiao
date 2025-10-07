#!/usr/bin/env python3
"""
生成UUID映射表 - 为240个冲突UUID生成新的UUID映射
"""
import os
import json
import uuid
from typing import Dict
from datetime import datetime

class UUIDMappingGenerator:
    def __init__(self, current_project: str = "assets/", source_project: str = None):
        """current_project: 目标项目 assets 目录
        source_project: 基线工程 assets 目录（可传入绝对路径，或用 env BASE_SOURCE_ASSETS）
        """
        self.current_project = current_project
        if source_project:
            self.source_project = source_project
        else:
            self.source_project = os.environ.get('BASE_SOURCE_ASSETS', "糖果消消乐-经典三消3.8 5/assets/")

    def extract_uuid_from_meta(self, file_path: str) -> str:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def classify_file_type(self, file_path: str) -> str:
        """分类文件类型"""
        if '/script/' in file_path and file_path.endswith('.ts.meta'):
            return 'script'
        elif '/prefab/' in file_path and file_path.endswith('.prefab.meta'):
            return 'prefab'
        elif '/scene/' in file_path and file_path.endswith('.scene.meta'):
            return 'scene'
        elif any(pattern in file_path for pattern in ['/particles/', '.plist', '.ttf', '.anim']):
            return 'safe_resource'
        elif '/ui/' in file_path or 'Sprite' in file_path:
            return 'ui_resource'
        else:
            return 'other_resource'

    def get_all_conflicts(self):
        """获取所有240个冲突UUID"""
        print("🔍 获取所有冲突UUID...")

        # 收集当前项目UUID
        current_uuids = {}
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.current_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        current_uuids[relative_path] = {
                            'uuid': uuid_val,
                            'full_path': file_path
                        }

        # 收集源码项目UUID
        source_uuids = {}
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        source_uuids[relative_path] = uuid_val

        # 找出所有冲突
        conflicts = {}
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    old_uuid = current_uuids[relative_path]['uuid']
                    file_type = self.classify_file_type(relative_path)

                    conflicts[old_uuid] = {
                        'path': relative_path,
                        'type': file_type,
                        'full_path': current_uuids[relative_path]['full_path']
                    }

        print(f"✅ 找到 {len(conflicts)} 个冲突UUID")
        return conflicts

    def generate_uuid_mapping(self, conflicts: Dict) -> Dict[str, str]:
        """为所有冲突UUID生成新UUID"""
        print("🎲 生成UUID映射表...")

        mapping = {}
        for old_uuid in conflicts.keys():
            new_uuid = str(uuid.uuid4())
            mapping[old_uuid] = new_uuid

        print(f"✅ 生成 {len(mapping)} 个UUID映射")
        return mapping

    def save_mapping_files(self, mapping: Dict[str, str], conflicts: Dict):
        """保存映射文件和详细信息"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')

        # 1. 保存纯映射表（给工具使用）
        mapping_file = f"uuid_map_{timestamp}.json"
        with open(mapping_file, 'w', encoding='utf-8') as f:
            json.dump(mapping, f, indent=2, ensure_ascii=False)
        print(f"📁 映射表: {mapping_file}")

        # 2. 保存详细信息（给人类查看）
        detailed_info = {
            'timestamp': timestamp,
            'total_conflicts': len(mapping),
            'mapping': {}
        }

        for old_uuid, new_uuid in mapping.items():
            conflict_info = conflicts[old_uuid]
            detailed_info['mapping'][old_uuid] = {
                'new_uuid': new_uuid,
                'file_path': conflict_info['path'],
                'file_type': conflict_info['type']
            }

        detail_file = f"uuid_mapping_detail_{timestamp}.json"
        with open(detail_file, 'w', encoding='utf-8') as f:
            json.dump(detailed_info, f, indent=2, ensure_ascii=False)
        print(f"📋 详细信息: {detail_file}")

        # 3. 按类型统计
        type_stats = {}
        for conflict in conflicts.values():
            file_type = conflict['type']
            type_stats[file_type] = type_stats.get(file_type, 0) + 1

        stats_file = f"uuid_mapping_stats_{timestamp}.json"
        with open(stats_file, 'w', encoding='utf-8') as f:
            json.dump({
                'timestamp': timestamp,
                'total_conflicts': len(mapping),
                'by_type': type_stats,
                'files': {
                    'mapping_table': mapping_file,
                    'detailed_info': detail_file
                }
            }, f, indent=2, ensure_ascii=False)
        print(f"📊 统计信息: {stats_file}")

        return mapping_file, detail_file, stats_file

def main():
    import sys
    # 用法：python3 generate_uuid_mapping.py [<source_assets_abs_path>]
    source_arg = sys.argv[1] if len(sys.argv) >= 2 else None
    generator = UUIDMappingGenerator(source_project=source_arg)

    print("🎯 UUID映射表生成器")
    print("=" * 60)
    print("为240个冲突UUID生成新的UUID映射")

    # 获取所有冲突
    conflicts = generator.get_all_conflicts()

    # 生成映射
    mapping = generator.generate_uuid_mapping(conflicts)

    # 保存文件
    mapping_file, detail_file, stats_file = generator.save_mapping_files(mapping, conflicts)

    print(f"\n📊 生成统计:")
    print(f"  冲突UUID数量: {len(mapping)}")

    # 按类型统计
    type_stats = {}
    for conflict in conflicts.values():
        file_type = conflict['type']
        type_stats[file_type] = type_stats.get(file_type, 0) + 1

    for file_type, count in type_stats.items():
        print(f"  {file_type}: {count} 个")

    print(f"\n🚀 下一步:")
    print(f"1. 使用 {mapping_file} 进行构建后替换")
    print(f"2. 使用 {mapping_file} 进行源码分批替换")
    print(f"3. 查看 {detail_file} 了解详细信息")

if __name__ == "__main__":
    main()
