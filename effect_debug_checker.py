#!/usr/bin/env python3
"""
特效问题调试工具 - 检查特效资源和引用问题
"""
import os
import json
import re
from typing import Dict, List

class EffectDebugChecker:
    def __init__(self):
        self.assets_dir = "assets/"

    def find_effect_related_files(self):
        """查找特效相关的文件"""
        print("🔍 查找特效相关文件...")

        effect_files = {
            'particles': [],
            'animations': [],
            'prefabs': [],
            'scripts': [],
            'textures': []
        }

        # 搜索特效相关的关键词
        effect_keywords = ['effect', 'particle', 'anim', 'tween', 'action', '特效', '动画', '粒子']

        for root, dirs, files in os.walk(self.assets_dir):
            for file in files:
                file_path = os.path.join(root, file)
                relative_path = os.path.relpath(file_path, self.assets_dir)
                file_lower = file.lower()

                # 分类特效文件
                if any(keyword in file_lower for keyword in effect_keywords):
                    if file.endswith('.plist'):
                        effect_files['particles'].append(relative_path)
                    elif file.endswith('.anim'):
                        effect_files['animations'].append(relative_path)
                    elif file.endswith('.prefab'):
                        effect_files['prefabs'].append(relative_path)
                    elif file.endswith(('.ts', '.js')):
                        effect_files['scripts'].append(relative_path)
                    elif file.endswith(('.png', '.jpg')):
                        effect_files['textures'].append(relative_path)

        # 输出统计
        for category, files in effect_files.items():
            if files:
                print(f"  📂 {category}: {len(files)} 个文件")
                for f in files[:3]:  # 显示前3个
                    print(f"    - {f}")
                if len(files) > 3:
                    print(f"    - ... 还有 {len(files)-3} 个")

        return effect_files

    def check_recent_uuid_changes(self):
        """检查最近的UUID修改记录"""
        print("\n🔍 检查最近的UUID修改...")

        # 查找备份目录
        backup_dirs = []
        for item in os.listdir('.'):
            if item.startswith('uuid_backup_') and os.path.isdir(item):
                backup_dirs.append(item)

        backup_dirs.sort()

        if not backup_dirs:
            print("  ⚠️  未找到UUID修改备份")
            return None

        latest_backup = backup_dirs[-1]
        print(f"  📦 最新备份: {latest_backup}")

        # 检查备份中的特效文件
        backup_assets = os.path.join(latest_backup, 'assets')
        if os.path.exists(backup_assets):
            return backup_assets

        return None

    def compare_effect_files_with_backup(self, backup_path: str):
        """比较当前特效文件与备份"""
        if not backup_path:
            print("  ⚠️  无法进行备份比较")
            return

        print("🔍 比较特效文件与备份...")

        # 重点检查的特效文件模式
        critical_patterns = [
            'effect',
            'particle',
            'anim',
            'tween'
        ]

        differences = []

        for root, dirs, files in os.walk(self.assets_dir):
            for file in files:
                if any(pattern in file.lower() for pattern in critical_patterns):
                    current_file = os.path.join(root, file)
                    relative_path = os.path.relpath(current_file, self.assets_dir)
                    backup_file = os.path.join(backup_path, relative_path)

                    if os.path.exists(backup_file):
                        # 比较文件
                        if self.files_different(current_file, backup_file):
                            differences.append({
                                'file': relative_path,
                                'type': 'modified'
                            })
                    else:
                        differences.append({
                            'file': relative_path,
                            'type': 'missing_in_backup'
                        })

        if differences:
            print(f"  ⚠️  发现 {len(differences)} 个特效文件差异:")
            for diff in differences[:5]:
                print(f"    - {diff['file']} ({diff['type']})")
        else:
            print(f"  ✅ 特效文件与备份一致")

        return differences

    def files_different(self, file1: str, file2: str) -> bool:
        """检查两个文件是否不同"""
        try:
            with open(file1, 'rb') as f1, open(file2, 'rb') as f2:
                return f1.read() != f2.read()
        except:
            return True

    def search_effect_references_in_code(self):
        """在代码中搜索特效相关的引用"""
        print("\n🔍 搜索代码中的特效引用...")

        # 特效相关的搜索模式
        effect_patterns = [
            r'五消',
            r'line.*effect',
            r'linear.*effect',
            r'tool.*effect',
            r'particle',
            r'animation',
            r'tween',
            r'action'
        ]

        effect_references = {}

        for root, dirs, files in os.walk(self.assets_dir):
            for file in files:
                if file.endswith(('.ts', '.js', '.json', '.prefab')):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.assets_dir)

                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()

                        matches = []
                        for pattern in effect_patterns:
                            found = re.findall(pattern, content, re.IGNORECASE)
                            if found:
                                matches.extend(found)

                        if matches:
                            effect_references[relative_path] = matches

                    except:
                        continue

        if effect_references:
            print(f"  📋 找到特效引用的文件:")
            for file_path, references in list(effect_references.items())[:5]:
                print(f"    - {file_path}: {len(set(references))} 个引用")
        else:
            print(f"  ⚠️  未找到明显的特效引用")

        return effect_references

    def check_tool_effect_files(self):
        """专门检查道具特效文件"""
        print("\n🔍 检查道具特效文件...")

        tool_effect_files = []
        tool_keywords = ['tool', 'prop', 'hammer', 'bomb', 'rocket', '道具', '工具']

        for root, dirs, files in os.walk(self.assets_dir):
            for file in files:
                file_lower = file.lower()
                if any(keyword in file_lower for keyword in tool_keywords):
                    if any(ext in file_lower for ext in ['effect', 'anim', 'particle', 'plist']):
                        relative_path = os.path.relpath(os.path.join(root, file), self.assets_dir)
                        tool_effect_files.append(relative_path)

        print(f"  📊 道具特效文件: {len(tool_effect_files)} 个")
        for f in tool_effect_files:
            print(f"    - {f}")

        return tool_effect_files

    def check_uuid_references_in_prefabs(self):
        """检查预制件中的UUID引用"""
        print("\n🔍 检查预制件中的UUID引用...")

        # 加载UUID映射表
        mapping_files = [f for f in os.listdir('.') if f.startswith('uuid_map_') and f.endswith('.json')]
        if not mapping_files:
            print("  ⚠️  未找到UUID映射表")
            return

        mapping_file = sorted(mapping_files)[-1]
        try:
            with open(mapping_file, 'r', encoding='utf-8') as f:
                uuid_mapping = json.load(f)
            print(f"  📋 加载映射表: {mapping_file}")
        except:
            print("  ❌ 无法加载UUID映射表")
            return

        # 检查预制件中是否有未替换的旧UUID
        problematic_prefabs = []

        for root, dirs, files in os.walk(self.assets_dir):
            for file in files:
                if file.endswith('.prefab'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.assets_dir)

                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()

                        # 检查是否包含旧UUID
                        for old_uuid in uuid_mapping.keys():
                            if old_uuid in content:
                                problematic_prefabs.append({
                                    'prefab': relative_path,
                                    'old_uuid': old_uuid,
                                    'new_uuid': uuid_mapping[old_uuid]
                                })
                                break

                    except:
                        continue

        if problematic_prefabs:
            print(f"  ⚠️  发现 {len(problematic_prefabs)} 个预制件包含旧UUID:")
            for item in problematic_prefabs[:5]:
                print(f"    - {item['prefab']}")
        else:
            print(f"  ✅ 预制件UUID引用正常")

        return problematic_prefabs

    def run_effect_debugging(self):
        """运行完整的特效调试"""
        print("🐛 特效问题调试分析")
        print("=" * 60)

        results = {}

        # 1. 查找特效文件
        results['effect_files'] = self.find_effect_related_files()

        # 2. 检查UUID修改记录
        backup_path = self.check_recent_uuid_changes()

        # 3. 比较与备份的差异
        if backup_path:
            results['backup_differences'] = self.compare_effect_files_with_backup(backup_path)
        else:
            results['backup_differences'] = None

        # 4. 搜索代码引用
        results['code_references'] = self.search_effect_references_in_code()

        # 5. 检查道具特效
        results['tool_effects'] = self.check_tool_effect_files()

        # 6. 检查UUID引用问题
        results['uuid_issues'] = self.check_uuid_references_in_prefabs()

        return self.generate_debug_recommendations(results)

    def generate_debug_recommendations(self, results):
        """生成调试建议"""
        print(f"\n💡 特效问题诊断:")

        recommendations = []

        # UUID问题诊断
        if results['uuid_issues']:
            recommendations.append({
                'type': 'critical',
                'issue': f'{len(results["uuid_issues"])} 个预制件包含未替换的旧UUID',
                'action': '立即修复这些预制件中的UUID引用',
                'details': [item['prefab'] for item in results['uuid_issues'][:3]]
            })

        # 备份差异诊断
        if results['backup_differences']:
            recommendations.append({
                'type': 'warning',
                'issue': f'{len(results["backup_differences"])} 个特效文件在修改后发生变化',
                'action': '检查这些文件是否被意外修改',
                'details': [item['file'] for item in results['backup_differences'][:3]]
            })

        # 道具特效检查
        if not results['tool_effects']:
            recommendations.append({
                'type': 'info',
                'issue': '未找到明显的道具特效文件',
                'action': '道具特效可能在预制件或代码中定义',
                'details': ['检查游戏脚本中的特效创建代码']
            })

        # 输出建议
        if not recommendations:
            print("  ✅ 未发现明显的特效相关问题")
            print("  💭 特效问题可能来自:")
            print("    - 代码逻辑问题")
            print("    - 资源加载失败")
            print("    - 组件配置错误")
        else:
            for rec in recommendations:
                emoji = "🚨" if rec['type'] == 'critical' else "⚠️" if rec['type'] == 'warning' else "ℹ️"
                print(f"  {emoji} {rec['issue']}")
                print(f"     建议: {rec['action']}")
                if rec['details']:
                    for detail in rec['details']:
                        print(f"     - {detail}")

        return recommendations

def main():
    checker = EffectDebugChecker()
    recommendations = checker.run_effect_debugging()

    print(f"\n" + "=" * 60)
    print("🎯 调试完成")

    if not recommendations:
        print("建议检查游戏代码中的特效创建和播放逻辑")
    else:
        print("请按上述建议处理发现的问题")

if __name__ == "__main__":
    main()