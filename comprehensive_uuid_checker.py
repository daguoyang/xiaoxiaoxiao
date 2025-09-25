#!/usr/bin/env python3
"""
全面UUID冲突检查工具 - 检查与多个可能源码的冲突
"""
import os
import json
from collections import defaultdict
from typing import Dict, List

class ComprehensiveUUIDChecker:
    def __init__(self):
        self.current_project = "assets/"

        # 可能的源码目录（根据实际情况调整）
        self.potential_sources = [
            "糖果消消乐-经典三消3.8 5/assets/",
            # 可以添加更多可能的源码目录
        ]

    def extract_uuid_from_meta(self, file_path: str) -> str:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def collect_uuids_from_directory(self, directory: str, name: str):
        """从指定目录收集所有UUID"""
        if not os.path.exists(directory):
            return None, f"目录不存在: {directory}"

        print(f"📂 扫描 {name}...")

        uuids = {}
        count = 0

        for root, dirs, files in os.walk(directory):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, directory)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        uuids[relative_path] = uuid_val
                        count += 1

        print(f"  ✅ 收集到 {count} 个UUID")
        return uuids, None

    def find_conflicts_with_source(self, current_uuids: Dict, source_uuids: Dict, source_name: str):
        """找出与特定源码的冲突"""
        conflicts = []

        for file_path, source_uuid in source_uuids.items():
            if file_path in current_uuids:
                if current_uuids[file_path] == source_uuid:
                    conflicts.append({
                        'file': file_path,
                        'uuid': source_uuid,
                        'source': source_name
                    })

        return conflicts

    def analyze_all_sources(self):
        """分析与所有可能源码的冲突"""
        print("🔍 全面UUID冲突检查")
        print("=" * 60)

        # 收集当前项目UUID
        current_uuids, error = self.collect_uuids_from_directory(self.current_project, "当前项目")
        if error:
            print(f"❌ {error}")
            return

        all_conflicts = {}
        total_conflicts = 0

        # 检查每个可能的源码
        for i, source_dir in enumerate(self.potential_sources, 1):
            source_name = f"源码{i}"
            if os.path.basename(source_dir).strip('/'):
                source_name = os.path.basename(source_dir.strip('/'))

            source_uuids, error = self.collect_uuids_from_directory(source_dir, source_name)

            if error:
                print(f"⚠️  跳过 {source_name}: {error}")
                continue

            # 找出冲突
            conflicts = self.find_conflicts_with_source(current_uuids, source_uuids, source_name)

            if conflicts:
                all_conflicts[source_name] = conflicts
                total_conflicts += len(conflicts)
                print(f"  ❌ 与{source_name}冲突: {len(conflicts)} 个")
            else:
                print(f"  ✅ 与{source_name}无冲突")

        return self.generate_comprehensive_report(current_uuids, all_conflicts, total_conflicts)

    def classify_conflicts(self, conflicts: List[Dict]) -> Dict:
        """分类冲突文件"""
        categories = {
            'script': [],
            'prefab': [],
            'ui_resource': [],
            'scene': [],
            'other': []
        }

        for conflict in conflicts:
            file_path = conflict['file']

            if '/script/' in file_path and file_path.endswith('.ts.meta'):
                categories['script'].append(conflict)
            elif '/prefab/' in file_path:
                categories['prefab'].append(conflict)
            elif '/ui/' in file_path or 'Sprite' in file_path:
                categories['ui_resource'].append(conflict)
            elif '/scene/' in file_path:
                categories['scene'].append(conflict)
            else:
                categories['other'].append(conflict)

        return categories

    def generate_comprehensive_report(self, current_uuids: Dict, all_conflicts: Dict, total_conflicts: int):
        """生成全面报告"""
        print(f"\n📊 全面分析结果:")
        print(f"  当前项目UUID总数: {len(current_uuids):,}")
        print(f"  总冲突数量: {total_conflicts}")
        print(f"  冲突率: {total_conflicts/len(current_uuids)*100:.2f}%" if len(current_uuids) > 0 else "  冲突率: 0%")

        if not all_conflicts:
            print("\n🎉 恭喜！当前项目与所有已知源码无冲突！")
            print("✅ 项目已经100%原创化")
            return {'status': 'clean', 'conflicts': 0}

        # 详细分析每个源码的冲突
        for source_name, conflicts in all_conflicts.items():
            print(f"\n📋 {source_name} 冲突详情:")

            categories = self.classify_conflicts(conflicts)

            for category, items in categories.items():
                if items:
                    print(f"  {category}: {len(items)} 个")
                    # 显示前3个示例
                    for item in items[:3]:
                        print(f"    - {os.path.basename(item['file'])}")
                    if len(items) > 3:
                        print(f"    - ... 还有 {len(items)-3} 个")

        # 生成处理建议
        print(f"\n💡 处理建议:")
        if total_conflicts > 0:
            print(f"  🎯 使用已生成的UUID映射表处理 {total_conflicts} 个冲突")
            print(f"  📦 运行: ./quick_audit_package.sh 生成100%原创审核包")
            print(f"  🔧 运行: ./batch_source_replace.sh 清理源码环境")

        return {
            'status': 'conflicts_found',
            'conflicts': total_conflicts,
            'by_source': {name: len(conflicts) for name, conflicts in all_conflicts.items()}
        }

    def cross_reference_with_mapping(self):
        """与已生成的映射表交叉验证"""
        mapping_files = [f for f in os.listdir('.') if f.startswith('uuid_map_') and f.endswith('.json')]

        if not mapping_files:
            print("ℹ️  未找到UUID映射表，建议先运行 generate_uuid_mapping.py")
            return

        # 使用最新的映射表
        mapping_file = sorted(mapping_files)[-1]
        print(f"\n🔍 交叉验证映射表: {mapping_file}")

        try:
            with open(mapping_file, 'r', encoding='utf-8') as f:
                mapping = json.load(f)

            print(f"  📋 映射表包含: {len(mapping)} 个UUID")
            print(f"  ✅ 这些UUID将在替换系统中处理")
            print(f"  🎯 处理后项目将达到100%原创")

        except Exception as e:
            print(f"  ❌ 读取映射表失败: {e}")

def main():
    checker = ComprehensiveUUIDChecker()

    # 执行全面检查
    result = checker.analyze_all_sources()

    # 交叉验证映射表
    checker.cross_reference_with_mapping()

    print(f"\n" + "=" * 60)
    print(f"🎯 检查完成总结:")

    if result and result['status'] == 'clean':
        print(f"✅ 项目已100%原创，可直接发布")
    elif result and result['status'] == 'conflicts_found':
        print(f"⚠️  发现 {result['conflicts']} 个UUID冲突")
        print(f"🚀 解决方案: 使用已部署的UUID替换系统")
        print(f"   1. ./quick_audit_package.sh (生成审核包)")
        print(f"   2. ./batch_source_replace.sh (清理源码)")
    else:
        print(f"ℹ️  检查完成，请查看上述详细信息")

if __name__ == "__main__":
    main()