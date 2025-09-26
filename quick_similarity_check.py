#!/usr/bin/env python3
"""
快速相似度检查工具 - 高效检查关键相似性问题
"""
import os
import hashlib
import json
from collections import defaultdict
from typing import Dict, List

class QuickSimilarityChecker:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

    def calculate_file_hash(self, file_path: str) -> str:
        """计算文件MD5哈希"""
        try:
            with open(file_path, 'rb') as f:
                return hashlib.md5(f.read()).hexdigest()
        except:
            return None

    def quick_identical_check(self):
        """快速检查完全相同的文件"""
        print("🔍 快速检查完全相同的文件...")

        # 按文件大小分组，只比较同样大小的文件
        current_files_by_size = defaultdict(list)
        source_files_by_size = defaultdict(list)

        # 收集当前项目文件
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                file_path = os.path.join(root, file)
                try:
                    size = os.path.getsize(file_path)
                    relative_path = os.path.relpath(file_path, self.current_project)
                    current_files_by_size[size].append({
                        'path': relative_path,
                        'full_path': file_path
                    })
                except:
                    continue

        # 收集源码项目文件
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                file_path = os.path.join(root, file)
                try:
                    size = os.path.getsize(file_path)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    source_files_by_size[size].append({
                        'path': relative_path,
                        'full_path': file_path
                    })
                except:
                    continue

        # 只检查相同大小的文件
        identical_files = []
        checked_pairs = 0

        for size in current_files_by_size:
            if size in source_files_by_size:
                current_files = current_files_by_size[size]
                source_files = source_files_by_size[size]

                for current_file in current_files:
                    current_hash = self.calculate_file_hash(current_file['full_path'])
                    if not current_hash:
                        continue

                    for source_file in source_files:
                        source_hash = self.calculate_file_hash(source_file['full_path'])
                        checked_pairs += 1

                        if current_hash == source_hash:
                            identical_files.append({
                                'current_path': current_file['path'],
                                'source_path': source_file['path'],
                                'hash': current_hash,
                                'size': size
                            })

        print(f"  📊 检查了 {checked_pairs} 对文件")
        print(f"  📊 发现 {len(identical_files)} 个完全相同的文件")

        return identical_files

    def check_same_filenames(self):
        """检查相同的文件名"""
        print("🔍 检查相同的文件名...")

        current_files = set()
        source_files = set()

        # 收集文件名
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                relative_path = os.path.relpath(os.path.join(root, file), self.current_project)
                current_files.add(relative_path)

        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                relative_path = os.path.relpath(os.path.join(root, file), self.source_project)
                source_files.add(relative_path)

        # 找出相同的路径
        same_paths = current_files.intersection(source_files)

        print(f"  📊 相同路径文件: {len(same_paths)} 个")
        return list(same_paths)

    def check_critical_code_files(self):
        """检查关键代码文件的相似性"""
        print("🔍 检查关键代码文件...")

        critical_extensions = ['.ts', '.js']
        critical_files = []

        # 收集关键代码文件
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                if any(file.endswith(ext) for ext in critical_extensions):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.current_project)

                    # 检查源码中是否有同样的文件
                    source_file_path = os.path.join(self.source_project, relative_path)
                    if os.path.exists(source_file_path):
                        # 计算哈希值
                        current_hash = self.calculate_file_hash(file_path)
                        source_hash = self.calculate_file_hash(source_file_path)

                        if current_hash and source_hash:
                            critical_files.append({
                                'path': relative_path,
                                'is_identical': current_hash == source_hash,
                                'current_size': os.path.getsize(file_path),
                                'source_size': os.path.getsize(source_file_path)
                            })

        identical_code = [f for f in critical_files if f['is_identical']]
        print(f"  📊 关键代码文件: {len(critical_files)} 个")
        print(f"  📊 完全相同代码: {len(identical_code)} 个")

        return critical_files, identical_code

    def analyze_directory_structure(self):
        """分析目录结构相似性"""
        print("🔍 分析目录结构...")

        current_dirs = set()
        source_dirs = set()

        # 收集目录结构
        for root, dirs, files in os.walk(self.current_project):
            relative_dir = os.path.relpath(root, self.current_project)
            if relative_dir != '.':
                current_dirs.add(relative_dir)

        for root, dirs, files in os.walk(self.source_project):
            relative_dir = os.path.relpath(root, self.source_project)
            if relative_dir != '.':
                source_dirs.add(relative_dir)

        same_dirs = current_dirs.intersection(source_dirs)
        structure_similarity = len(same_dirs) / len(source_dirs) if source_dirs else 0

        print(f"  📊 目录结构相似度: {structure_similarity:.1%}")
        print(f"  📊 相同目录: {len(same_dirs)} 个")

        return same_dirs, structure_similarity

    def run_quick_analysis(self):
        """执行快速分析"""
        print("⚡ 快速源码相似度检查")
        print("=" * 60)

        results = {}

        # 1. 检查完全相同的文件
        results['identical_files'] = self.quick_identical_check()

        # 2. 检查相同文件名
        results['same_paths'] = self.check_same_filenames()

        # 3. 检查关键代码文件
        results['critical_files'], results['identical_code'] = self.check_critical_code_files()

        # 4. 分析目录结构
        results['same_dirs'], results['structure_similarity'] = self.analyze_directory_structure()

        return self.generate_summary_report(results)

    def generate_summary_report(self, results):
        """生成摘要报告"""
        print(f"\n📊 快速分析摘要:")
        print(f"  完全相同文件: {len(results['identical_files'])}")
        print(f"  相同路径文件: {len(results['same_paths'])}")
        print(f"  完全相同代码: {len(results['identical_code'])}")
        print(f"  目录结构相似度: {results['structure_similarity']:.1%}")

        # 风险评估
        risk_level = self.assess_risk_level(results)
        risk_emoji = "🚨" if risk_level == 'high' else "⚠️" if risk_level == 'medium' else "✅"

        print(f"\n{risk_emoji} 风险评估: {risk_level}")

        # 生成具体建议
        recommendations = self.generate_quick_recommendations(results, risk_level)

        print(f"\n💡 处理建议:")
        for rec in recommendations:
            print(f"  • {rec}")

        return {
            'results': results,
            'risk_level': risk_level,
            'recommendations': recommendations
        }

    def assess_risk_level(self, results) -> str:
        """评估风险等级"""
        identical_code_count = len(results['identical_code'])
        identical_files_count = len(results['identical_files'])
        structure_similarity = results['structure_similarity']

        if identical_code_count > 10 or identical_files_count > 50 or structure_similarity > 0.8:
            return 'high'
        elif identical_code_count > 5 or identical_files_count > 20 or structure_similarity > 0.5:
            return 'medium'
        else:
            return 'low'

    def generate_quick_recommendations(self, results, risk_level) -> List[str]:
        """生成快速建议"""
        recommendations = []

        identical_code = results['identical_code']
        identical_files = results['identical_files']

        if identical_code:
            recommendations.append(f"立即重写 {len(identical_code)} 个完全相同的代码文件")

        if identical_files:
            resource_files = [f for f in identical_files if any(f['current_path'].endswith(ext) for ext in ['.png', '.jpg', '.mp3', '.wav'])]
            if resource_files:
                recommendations.append(f"替换 {len(resource_files)} 个相同的资源文件")

        if results['structure_similarity'] > 0.7:
            recommendations.append("考虑重构目录结构以降低相似性")

        if not recommendations:
            recommendations.append("相似度风险较低，继续使用UUID替换系统即可")

        # 始终建议使用UUID系统
        recommendations.append("确保运行UUID替换系统消除标识符冲突")

        return recommendations

def main():
    checker = QuickSimilarityChecker()

    if not os.path.exists(checker.source_project):
        print(f"❌ 源码目录不存在: {checker.source_project}")
        return

    # 执行快速分析
    report = checker.run_quick_analysis()

    print(f"\n" + "=" * 60)
    print(f"⚡ 快速检查完成")

    risk_level = report['risk_level']
    if risk_level == 'low':
        print("✅ 相似度风险较低，主要使用UUID系统即可")
    else:
        print(f"⚠️  发现{risk_level}风险相似性问题，建议处理")

if __name__ == "__main__":
    main()