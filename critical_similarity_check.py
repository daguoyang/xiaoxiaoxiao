#!/usr/bin/env python3
"""
关键相似度检查 - 只检查最重要的相似性问题
"""
import os
import hashlib
from collections import defaultdict

class CriticalSimilarityChecker:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

    def check_critical_code_files(self):
        """检查关键代码文件是否相同"""
        print("🔍 检查关键代码文件...")

        critical_patterns = [
            'script/core/',
            'script/game/',
            'script/helpers/',
            'script/definitions/'
        ]

        identical_code = []
        total_checked = 0

        for pattern in critical_patterns:
            current_dir = os.path.join(self.current_project, pattern)
            source_dir = os.path.join(self.source_project, pattern)

            if not os.path.exists(current_dir) or not os.path.exists(source_dir):
                continue

            print(f"  📂 检查 {pattern}...")

            for root, dirs, files in os.walk(current_dir):
                for file in files:
                    if file.endswith('.ts') or file.endswith('.js'):
                        current_file = os.path.join(root, file)
                        relative_path = os.path.relpath(current_file, self.current_project)
                        source_file = os.path.join(self.source_project, relative_path)

                        if os.path.exists(source_file):
                            total_checked += 1
                            if self.files_identical(current_file, source_file):
                                identical_code.append(relative_path)

        print(f"  📊 检查了 {total_checked} 个关键代码文件")
        print(f"  📊 发现 {len(identical_code)} 个完全相同")

        return identical_code

    def files_identical(self, file1: str, file2: str) -> bool:
        """检查两个文件是否完全相同"""
        try:
            with open(file1, 'rb') as f1, open(file2, 'rb') as f2:
                return f1.read() == f2.read()
        except:
            return False

    def check_prefab_similarity(self):
        """检查预制件相似性"""
        print("🔍 检查预制件文件...")

        prefab_dir_current = os.path.join(self.current_project, "resources/prefab/")
        prefab_dir_source = os.path.join(self.source_project, "resources/prefab/")

        if not os.path.exists(prefab_dir_current) or not os.path.exists(prefab_dir_source):
            print("  ⚠️  预制件目录不完整")
            return []

        identical_prefabs = []

        for root, dirs, files in os.walk(prefab_dir_current):
            for file in files:
                if file.endswith('.prefab'):
                    current_file = os.path.join(root, file)
                    relative_path = os.path.relpath(current_file, self.current_project)
                    source_file = os.path.join(self.source_project, relative_path)

                    if os.path.exists(source_file):
                        if self.files_identical(current_file, source_file):
                            identical_prefabs.append(relative_path)

        print(f"  📊 发现 {len(identical_prefabs)} 个相同的预制件")
        return identical_prefabs

    def check_scene_similarity(self):
        """检查场景文件相似性"""
        print("🔍 检查场景文件...")

        scene_extensions = ['.scene', '.fire']
        identical_scenes = []

        for ext in scene_extensions:
            for root, dirs, files in os.walk(self.current_project):
                for file in files:
                    if file.endswith(ext):
                        current_file = os.path.join(root, file)
                        relative_path = os.path.relpath(current_file, self.current_project)
                        source_file = os.path.join(self.source_project, relative_path)

                        if os.path.exists(source_file):
                            if self.files_identical(current_file, source_file):
                                identical_scenes.append(relative_path)

        print(f"  📊 发现 {len(identical_scenes)} 个相同的场景")
        return identical_scenes

    def check_directory_structure(self):
        """快速检查目录结构"""
        print("🔍 检查目录结构...")

        current_dirs = set()
        source_dirs = set()

        # 只检查主要目录
        main_dirs = ['script', 'resources', 'scene', 'res']

        for main_dir in main_dirs:
            current_path = os.path.join(self.current_project, main_dir)
            source_path = os.path.join(self.source_project, main_dir)

            if os.path.exists(current_path):
                for root, dirs, files in os.walk(current_path):
                    relative_dir = os.path.relpath(root, self.current_project)
                    current_dirs.add(relative_dir)

            if os.path.exists(source_path):
                for root, dirs, files in os.walk(source_path):
                    relative_dir = os.path.relpath(root, self.source_project)
                    source_dirs.add(relative_dir)

        same_dirs = current_dirs.intersection(source_dirs)
        similarity = len(same_dirs) / len(source_dirs) if source_dirs else 0

        print(f"  📊 目录结构相似度: {similarity:.1%}")
        return similarity

    def run_critical_check(self):
        """执行关键检查"""
        print("🚨 关键相似度检查")
        print("=" * 50)

        results = {}

        # 1. 检查关键代码
        results['identical_code'] = self.check_critical_code_files()

        # 2. 检查预制件
        results['identical_prefabs'] = self.check_prefab_similarity()

        # 3. 检查场景
        results['identical_scenes'] = self.check_scene_similarity()

        # 4. 检查目录结构
        results['structure_similarity'] = self.check_directory_structure()

        # 评估和建议
        self.generate_critical_assessment(results)

        return results

    def generate_critical_assessment(self, results):
        """生成关键评估"""
        print(f"\n🎯 关键问题总结:")

        critical_issues = []

        if results['identical_code']:
            critical_issues.append(f"🚨 {len(results['identical_code'])} 个相同的核心代码文件")
            print(f"  代码文件问题:")
            for code_file in results['identical_code'][:5]:
                print(f"    - {code_file}")
            if len(results['identical_code']) > 5:
                print(f"    - ... 还有 {len(results['identical_code'])-5} 个")

        if results['identical_prefabs']:
            critical_issues.append(f"⚠️ {len(results['identical_prefabs'])} 个相同的预制件")
            print(f"  预制件问题:")
            for prefab in results['identical_prefabs'][:3]:
                print(f"    - {prefab}")

        if results['identical_scenes']:
            critical_issues.append(f"⚠️ {len(results['identical_scenes'])} 个相同的场景")

        if results['structure_similarity'] > 0.8:
            critical_issues.append(f"⚠️ 目录结构高度相似 ({results['structure_similarity']:.1%})")

        print(f"\n💡 处理建议:")

        if not critical_issues:
            print("  ✅ 未发现关键相似性问题")
            print("  🎯 继续使用UUID替换系统即可完成去痕迹化")
        else:
            print("  🚨 发现关键相似性问题，需要处理:")

            if results['identical_code']:
                print(f"  • 优先级1: 重写/重构 {len(results['identical_code'])} 个相同代码文件")

            if results['identical_prefabs']:
                print(f"  • 优先级2: 修改 {len(results['identical_prefabs'])} 个相同预制件")

            if results['identical_scenes']:
                print(f"  • 优先级2: 重构 {len(results['identical_scenes'])} 个相同场景")

            print(f"  • 优先级3: 运行UUID替换系统消除标识符冲突")

        # 风险评估
        total_critical = len(results['identical_code']) + len(results['identical_prefabs']) + len(results['identical_scenes'])

        if total_critical == 0:
            print(f"\n✅ 风险评估: 低风险")
            print(f"   主要使用UUID系统即可达到100%原创")
        elif total_critical < 10:
            print(f"\n⚠️  风险评估: 中风险")
            print(f"   建议处理关键相似文件，再使用UUID系统")
        else:
            print(f"\n🚨 风险评估: 高风险")
            print(f"   必须处理大量相似文件，再使用UUID系统")

def main():
    checker = CriticalSimilarityChecker()

    if not os.path.exists(checker.source_project):
        print(f"❌ 源码目录不存在: {checker.source_project}")
        return

    results = checker.run_critical_check()

    # 总结
    total_issues = (len(results['identical_code']) +
                   len(results['identical_prefabs']) +
                   len(results['identical_scenes']))

    print(f"\n" + "=" * 50)
    if total_issues == 0:
        print("🎉 关键检查通过！主要使用UUID系统即可")
    else:
        print(f"⚠️  发现 {total_issues} 个关键相似性问题需要优先处理")

if __name__ == "__main__":
    main()