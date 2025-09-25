#!/usr/bin/env python3
"""
UUID重复检查工具 - 检查项目内部是否有重复UUID
"""
import os
import json
from collections import defaultdict
from typing import Dict, List

class UUIDDuplicateChecker:
    def __init__(self):
        self.project_assets = "assets/"

    def extract_uuid_from_meta(self, file_path: str) -> str:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def check_internal_duplicates(self):
        """检查项目内部UUID重复"""
        print("🔍 检查项目内部UUID重复...")

        uuid_to_files = defaultdict(list)
        total_files = 0

        for root, dirs, files in os.walk(self.project_assets):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.project_assets)

                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        uuid_to_files[uuid_val].append({
                            'path': relative_path,
                            'full_path': file_path
                        })
                        total_files += 1

        # 找出重复的UUID
        duplicates = {}
        for uuid_val, files in uuid_to_files.items():
            if len(files) > 1:
                duplicates[uuid_val] = files

        print(f"📊 扫描统计:")
        print(f"  总.meta文件: {total_files}")
        print(f"  唯一UUID: {len(uuid_to_files)}")
        print(f"  重复UUID: {len(duplicates)}")

        return duplicates, uuid_to_files

    def check_empty_or_invalid_uuids(self, all_uuids: Dict):
        """检查空或无效的UUID"""
        print("\n🔍 检查空或无效UUID...")

        invalid_uuids = []

        for uuid_val, files in all_uuids.items():
            if not uuid_val or len(uuid_val) != 36:  # UUID标准长度36
                invalid_uuids.extend(files)

        # 检查是否有meta文件没有UUID
        missing_uuid_files = []
        for root, dirs, files in os.walk(self.project_assets):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if not uuid_val:
                        relative_path = os.path.relpath(file_path, self.project_assets)
                        missing_uuid_files.append(relative_path)

        print(f"📊 检查结果:")
        print(f"  无效UUID文件: {len(invalid_uuids)}")
        print(f"  缺少UUID文件: {len(missing_uuid_files)}")

        return invalid_uuids, missing_uuid_files

    def analyze_uuid_patterns(self, all_uuids: Dict):
        """分析UUID模式"""
        print("\n🔍 分析UUID模式...")

        patterns = {
            'cocos_default': 0,  # Cocos默认UUID模式
            'custom': 0,         # 自定义UUID
            'suspicious': []     # 可疑的UUID（太相似）
        }

        uuid_list = list(all_uuids.keys())

        for uuid_val in uuid_list:
            # 检查是否是Cocos默认模式
            if uuid_val.startswith('00000000-') or uuid_val.count('0') > 20:
                patterns['cocos_default'] += 1
            else:
                patterns['custom'] += 1

        # 检查相似的UUID（前缀相同）
        prefix_groups = defaultdict(list)
        for uuid_val in uuid_list:
            prefix = uuid_val[:8]  # 取前8位作为前缀
            prefix_groups[prefix].append(uuid_val)

        for prefix, uuids in prefix_groups.items():
            if len(uuids) > 5:  # 如果同一前缀超过5个，可能有问题
                patterns['suspicious'].append({
                    'prefix': prefix,
                    'count': len(uuids),
                    'uuids': uuids[:5]  # 只显示前5个
                })

        print(f"📊 UUID模式分析:")
        print(f"  Cocos默认模式: {patterns['cocos_default']}")
        print(f"  自定义UUID: {patterns['custom']}")
        print(f"  可疑模式组: {len(patterns['suspicious'])}")

        return patterns

    def generate_cleanup_suggestions(self, duplicates: Dict, invalid_files: List, missing_files: List):
        """生成清理建议"""
        suggestions = []

        if duplicates:
            suggestions.append({
                'type': 'critical',
                'issue': f'{len(duplicates)}个重复UUID',
                'action': '必须重新生成UUID避免冲突',
                'details': list(duplicates.keys())[:5]
            })

        if invalid_files:
            suggestions.append({
                'type': 'warning',
                'issue': f'{len(invalid_files)}个无效UUID',
                'action': '重新生成有效的UUID',
                'details': [f['path'] for f in invalid_files[:5]]
            })

        if missing_files:
            suggestions.append({
                'type': 'info',
                'issue': f'{len(missing_files)}个文件缺少UUID',
                'action': '为这些文件生成UUID',
                'details': missing_files[:5]
            })

        return suggestions

def main():
    checker = UUIDDuplicateChecker()

    print("🔍 UUID重复和完整性检查")
    print("=" * 60)

    # 1. 检查内部重复
    duplicates, all_uuids = checker.check_internal_duplicates()

    # 2. 检查无效UUID
    invalid_files, missing_files = checker.check_empty_or_invalid_uuids(all_uuids)

    # 3. 分析UUID模式
    patterns = checker.analyze_uuid_patterns(all_uuids)

    # 4. 生成建议
    suggestions = checker.generate_cleanup_suggestions(duplicates, invalid_files, missing_files)

    # 输出详细结果
    if duplicates:
        print(f"\n❌ 发现重复UUID:")
        for uuid_val, files in list(duplicates.items())[:5]:  # 只显示前5个
            print(f"  {uuid_val}:")
            for file_info in files:
                print(f"    - {file_info['path']}")

    if patterns['suspicious']:
        print(f"\n⚠️  可疑UUID模式:")
        for pattern in patterns['suspicious'][:3]:  # 只显示前3个
            print(f"  前缀 {pattern['prefix']}: {pattern['count']} 个相似UUID")

    # 输出建议
    print(f"\n💡 清理建议:")
    if not suggestions:
        print("  ✅ UUID结构良好，无需额外清理")
    else:
        for suggestion in suggestions:
            emoji = "🚨" if suggestion['type'] == 'critical' else "⚠️" if suggestion['type'] == 'warning' else "ℹ️"
            print(f"  {emoji} {suggestion['issue']}")
            print(f"     建议: {suggestion['action']}")
            if suggestion['details']:
                print(f"     示例: {suggestion['details'][0]}")

    # 总结
    print(f"\n📋 检查总结:")
    print(f"  内部重复: {'❌ 有问题' if duplicates else '✅ 无重复'}")
    print(f"  无效UUID: {'⚠️ 需处理' if invalid_files else '✅ 格式正确'}")
    print(f"  缺失UUID: {'ℹ️ 需补充' if missing_files else '✅ 完整'}")

    if duplicates or invalid_files:
        print(f"\n🔧 建议使用 UUID替换系统 处理发现的问题")

if __name__ == "__main__":
    main()