#!/usr/bin/env python3
"""
UUID重生预览工具 - 不执行修改，只分析和预览
"""
import os
import json
import re
from typing import Dict, Set, List
from datetime import datetime

class UUIDRegenerationPreview:
    def __init__(self):
        self.project_root = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本"
        self.assets_dir = "assets"

    def analyze_project_structure(self):
        """分析项目结构"""
        print("🔍 分析项目结构...")

        assets_path = os.path.join(self.project_root, self.assets_dir)

        # 统计各类文件
        file_stats = {
            'meta_files': 0,
            'prefab_files': 0,
            'scene_files': 0,
            'json_files': 0,
            'anim_files': 0,
            'script_files': 0,
            'other_files': 0
        }

        uuids_found = set()

        for root, dirs, files in os.walk(assets_path):
            for file in files:
                file_path = os.path.join(root, file)
                file_ext = os.path.splitext(file)[1].lower()

                if file.endswith('.meta'):
                    file_stats['meta_files'] += 1
                    # 提取UUID
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            data = json.load(f)
                            uuid_val = data.get('uuid')
                            if uuid_val:
                                uuids_found.add(uuid_val)
                    except:
                        pass

                elif file_ext == '.prefab':
                    file_stats['prefab_files'] += 1
                elif file_ext == '.scene':
                    file_stats['scene_files'] += 1
                elif file_ext == '.json':
                    file_stats['json_files'] += 1
                elif file_ext == '.anim':
                    file_stats['anim_files'] += 1
                elif file_ext == '.ts' or file_ext == '.js':
                    file_stats['script_files'] += 1
                else:
                    file_stats['other_files'] += 1

        return file_stats, len(uuids_found)

    def analyze_uuid_references(self):
        """分析UUID引用情况"""
        print("🔗 分析UUID引用...")

        assets_path = os.path.join(self.project_root, self.assets_dir)

        # 收集所有UUID
        all_uuids = set()
        for root, dirs, files in os.walk(assets_path):
            for file in files:
                if file.endswith('.meta'):
                    try:
                        file_path = os.path.join(root, file)
                        with open(file_path, 'r', encoding='utf-8') as f:
                            data = json.load(f)
                            uuid_val = data.get('uuid')
                            if uuid_val:
                                all_uuids.add(uuid_val)
                    except:
                        continue

        # 在引用文件中查找这些UUID
        reference_extensions = {'.prefab', '.scene', '.json', '.anim'}
        reference_stats = {
            'files_with_references': 0,
            'total_references': 0,
            'most_referenced_uuid': None,
            'max_reference_count': 0
        }

        uuid_reference_count = {}

        for root, dirs, files in os.walk(assets_path):
            for file in files:
                file_ext = os.path.splitext(file)[1]
                if file_ext in reference_extensions:
                    file_path = os.path.join(root, file)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()

                        file_references = 0
                        for uuid_val in all_uuids:
                            count = content.count(uuid_val)
                            if count > 0:
                                file_references += count
                                uuid_reference_count[uuid_val] = uuid_reference_count.get(uuid_val, 0) + count

                        if file_references > 0:
                            reference_stats['files_with_references'] += 1
                            reference_stats['total_references'] += file_references

                    except:
                        continue

        # 找出引用最多的UUID
        if uuid_reference_count:
            most_referenced = max(uuid_reference_count.items(), key=lambda x: x[1])
            reference_stats['most_referenced_uuid'] = most_referenced[0][:8] + "..."
            reference_stats['max_reference_count'] = most_referenced[1]

        return reference_stats

    def estimate_processing_time(self, file_stats: Dict):
        """估算处理时间"""
        print("⏱️  估算处理时间...")

        # 基于经验的处理速度估算
        meta_files_per_second = 50
        reference_files_per_second = 20

        total_reference_files = (
            file_stats['prefab_files'] +
            file_stats['scene_files'] +
            file_stats['json_files'] +
            file_stats['anim_files']
        )

        estimated_meta_time = file_stats['meta_files'] / meta_files_per_second
        estimated_ref_time = total_reference_files / reference_files_per_second

        total_estimated_time = estimated_meta_time + estimated_ref_time + 30  # +30秒用于备份和清理

        return total_estimated_time, total_reference_files

    def preview_regeneration(self):
        """预览UUID重生过程"""
        print("🔍 UUID重生预览分析")
        print("=" * 80)

        # 1. 分析项目结构
        file_stats, uuid_count = self.analyze_project_structure()

        print(f"📊 项目文件统计:")
        print(f"  .meta 文件: {file_stats['meta_files']:,}")
        print(f"  .prefab 文件: {file_stats['prefab_files']:,}")
        print(f"  .scene 文件: {file_stats['scene_files']:,}")
        print(f"  .json 文件: {file_stats['json_files']:,}")
        print(f"  .anim 文件: {file_stats['anim_files']:,}")
        print(f"  脚本文件: {file_stats['script_files']:,}")
        print(f"  其他文件: {file_stats['other_files']:,}")
        print(f"  发现的UUID数量: {uuid_count:,}")

        # 2. 分析引用情况
        reference_stats = self.analyze_uuid_references()

        print(f"\n🔗 UUID引用分析:")
        print(f"  包含引用的文件: {reference_stats['files_with_references']:,}")
        print(f"  总引用次数: {reference_stats['total_references']:,}")
        if reference_stats['most_referenced_uuid']:
            print(f"  引用最多的UUID: {reference_stats['most_referenced_uuid']} ({reference_stats['max_reference_count']} 次)")

        # 3. 估算处理时间
        estimated_time, total_ref_files = self.estimate_processing_time(file_stats)

        print(f"\n⏱️  处理时间估算:")
        print(f"  需处理引用文件: {total_ref_files:,}")
        print(f"  预估处理时间: {estimated_time:.1f} 秒 (~{estimated_time/60:.1f} 分钟)")

        # 4. 风险评估
        print(f"\n⚠️  风险评估:")
        risks = []
        if uuid_count > 5000:
            risks.append(f"大量UUID ({uuid_count:,}) 需要处理，建议分批执行")
        if reference_stats['total_references'] > 10000:
            risks.append(f"大量引用 ({reference_stats['total_references']:,}) 需要更新")
        if file_stats['prefab_files'] > 100:
            risks.append(f"大量prefab文件 ({file_stats['prefab_files']}) 可能影响UI")

        if risks:
            for risk in risks:
                print(f"  - {risk}")
        else:
            print(f"  ✅ 风险评估通过，可以安全执行")

        # 5. 建议
        print(f"\n💡 执行建议:")
        print(f"  1. 确保有足够的磁盘空间用于备份")
        print(f"  2. 关闭Cocos Creator等相关程序")
        print(f"  3. 在非工作时间执行，避免中断")
        print(f"  4. 执行后需要重新打开项目并测试")

        return {
            'safe_to_execute': uuid_count < 10000 and reference_stats['total_references'] < 20000,
            'estimated_time': estimated_time,
            'uuid_count': uuid_count,
            'reference_count': reference_stats['total_references']
        }

def main():
    preview = UUIDRegenerationPreview()
    analysis_result = preview.preview_regeneration()

    print("\n" + "=" * 80)
    if analysis_result['safe_to_execute']:
        print("✅ 预览分析完成，可以安全执行UUID重生")
    else:
        print("⚠️  预览分析完成，建议谨慎执行或分批处理")

    print(f"是否继续执行完整UUID重生？")
    print(f"(将影响 {analysis_result['uuid_count']} 个UUID 和 {analysis_result['reference_count']} 个引用)")

if __name__ == "__main__":
    main()