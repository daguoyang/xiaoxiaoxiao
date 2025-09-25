#!/usr/bin/env python3
"""
精确UUID冲突分析工具 - 只分析真正需要修改的UUID
"""
import os
import json
from typing import Dict, List, Set
from datetime import datetime

class PreciseConflictAnalyzer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

    def extract_uuid_from_meta(self, file_path: str) -> str:
        """从meta文件中提取UUID"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def get_precise_conflicts(self):
        """获取精确的UUID冲突列表"""
        print("🔍 精确分析UUID冲突...")

        # 收集当前项目的所有UUID
        print("📊 收集当前项目UUID...")
        current_uuids = {}
        current_count = 0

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
                        current_count += 1

        print(f"  当前项目UUID总数: {current_count:,}")

        # 收集源码项目的UUID
        print("📊 收集源码项目UUID...")
        source_uuids = {}
        source_count = 0

        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        source_uuids[relative_path] = uuid_val
                        source_count += 1

        print(f"  源码项目UUID总数: {source_count:,}")

        # 找出真正的冲突
        print("🔍 分析冲突...")
        actual_conflicts = []

        for relative_path in source_uuids:
            if relative_path in current_uuids:
                current_uuid = current_uuids[relative_path]['uuid']
                source_uuid = source_uuids[relative_path]

                if current_uuid == source_uuid:
                    actual_conflicts.append({
                        'path': relative_path,
                        'full_path': current_uuids[relative_path]['full_path'],
                        'uuid': current_uuid,
                        'file_type': self.classify_file_type(relative_path)
                    })

        return {
            'total_current': current_count,
            'total_source': source_count,
            'actual_conflicts': actual_conflicts,
            'conflict_count': len(actual_conflicts),
            'conflict_rate': len(actual_conflicts) / source_count * 100 if source_count > 0 else 0,
            'non_conflict_count': current_count - len(actual_conflicts)
        }

    def classify_file_type(self, file_path: str) -> str:
        """分类文件类型"""
        if '/script/' in file_path and file_path.endswith('.ts.meta'):
            if any(keyword in file_path for keyword in ['loading', 'home', 'game', 'main', 'app']):
                return 'critical_script'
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

    def analyze_conflicts_by_category(self, conflicts: List[Dict]):
        """按类别分析冲突"""
        categories = {}

        for conflict in conflicts:
            file_type = conflict['file_type']
            if file_type not in categories:
                categories[file_type] = []
            categories[file_type].append(conflict)

        return categories

    def estimate_risks_and_benefits(self, analysis_result: Dict):
        """评估风险和收益"""
        conflict_count = analysis_result['conflict_count']
        non_conflict_count = analysis_result['non_conflict_count']

        print(f"\n⚖️  风险收益分析:")
        print(f"  需要修改的UUID: {conflict_count:,} 个")
        print(f"  不需要修改的UUID: {non_conflict_count:,} 个")
        print(f"  当前冲突率: {analysis_result['conflict_rate']:.1f}%")

        # 收益分析
        if conflict_count > 0:
            new_conflict_rate = 0  # 修改后冲突率为0
            print(f"  修改后冲突率: {new_conflict_rate:.1f}%")
            print(f"  版权风险降低: {analysis_result['conflict_rate']:.1f}% → {new_conflict_rate:.1f}%")

        # 风险分析
        risks = []
        if conflict_count > 5000:
            risks.append(f"大量文件修改 ({conflict_count:,} 个)")
        if conflict_count > non_conflict_count:
            risks.append("修改文件数量超过非冲突文件数量")

        # 基于我们的经验
        ui_conflicts = sum(1 for c in analysis_result['actual_conflicts'] if c['file_type'] in ['ui_resource', 'prefab'])
        if ui_conflicts > 50:
            risks.append(f"大量UI相关文件 ({ui_conflicts} 个) - 基于经验容易出问题")

        print(f"\n🚨 风险评估:")
        if risks:
            for risk in risks:
                print(f"  ⚠️  {risk}")
        else:
            print(f"  ✅ 风险可控")

        return len(risks) == 0

    def run_analysis(self):
        """运行完整分析"""
        print("🎯 精确UUID冲突分析")
        print("=" * 80)

        # 获取精确冲突数据
        analysis_result = self.get_precise_conflicts()

        # 按类别分析
        categories = self.analyze_conflicts_by_category(analysis_result['actual_conflicts'])

        print(f"\n📊 冲突分类统计:")
        total_shown = 0
        for category, conflicts in sorted(categories.items()):
            count = len(conflicts)
            print(f"  {category}: {count} 个")
            total_shown += count

            # 显示几个示例
            if count > 0:
                print(f"    示例: {conflicts[0]['path']}")

        print(f"  总计: {total_shown} 个")

        # 风险收益分析
        is_safe = self.estimate_risks_and_benefits(analysis_result)

        # 给出建议
        print(f"\n💡 修改建议:")
        if analysis_result['conflict_count'] == 0:
            print(f"  🎉 无UUID冲突，当前已经100%原创！")
        elif analysis_result['conflict_count'] < 100:
            print(f"  ✅ 冲突较少，建议使用渐进式策略继续修改")
            print(f"  📋 优先修改 safe_resource 类型，避免修改 ui_resource")
        elif is_safe:
            print(f"  ⚖️  冲突适中，可考虑批量修改")
            print(f"  🎯 建议分类处理：先安全资源，再UI资源，最后脚本")
        else:
            print(f"  ⚠️  冲突较多，建议谨慎处理")
            print(f"  🔄 可考虑分批次渐进式修改")

        return analysis_result, categories

def main():
    analyzer = PreciseConflictAnalyzer()
    analysis_result, categories = analyzer.run_analysis()

    print(f"\n" + "=" * 80)
    print(f"🎯 关键问题回答:")
    print(f"Q: 是否需要修改全部 8,902 个UUID？")
    print(f"A: 不需要！只需修改 {analysis_result['conflict_count']} 个有冲突的UUID")
    print(f"Q: 修改越多风险越大吗？")
    print(f"A: 是的！基于我们的经验，只修改必要的冲突UUID更安全")

    if analysis_result['conflict_count'] > 0:
        print(f"\n🚀 推荐策略:")
        print(f"1. 继续使用我们验证过的渐进式策略")
        print(f"2. 优先修改 'safe_resource' 类型")
        print(f"3. 谨慎处理 'ui_resource' 和 'prefab' 类型")
        print(f"4. 每次修改小批量，及时测试")

if __name__ == "__main__":
    main()