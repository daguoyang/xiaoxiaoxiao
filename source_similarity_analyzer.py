#!/usr/bin/env python3
"""
源码相似度分析工具 - 检查项目与源码的内容相似度
"""
import os
import json
import hashlib
import difflib
from typing import Dict, List, Tuple
from datetime import datetime
import re

class SourceSimilarityAnalyzer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

        # 需要检查的文件扩展名
        self.code_extensions = ['.ts', '.js', '.json', '.scene', '.prefab']
        self.resource_extensions = ['.png', '.jpg', '.mp3', '.wav', '.plist']

        # 相似度阈值
        self.similarity_threshold = 0.8  # 80%以上认为相似
        self.identical_threshold = 0.95   # 95%以上认为基本相同

    def calculate_file_hash(self, file_path: str) -> str:
        """计算文件MD5哈希"""
        try:
            with open(file_path, 'rb') as f:
                return hashlib.md5(f.read()).hexdigest()
        except:
            return None

    def calculate_text_similarity(self, text1: str, text2: str) -> float:
        """计算文本相似度"""
        try:
            # 标准化文本（移除多余空白、注释等）
            text1_clean = self.normalize_text(text1)
            text2_clean = self.normalize_text(text2)

            # 使用difflib计算相似度
            matcher = difflib.SequenceMatcher(None, text1_clean, text2_clean)
            return matcher.ratio()
        except:
            return 0.0

    def normalize_text(self, text: str) -> str:
        """标准化文本内容"""
        # 移除注释
        text = re.sub(r'//.*?\n', '\n', text)  # 单行注释
        text = re.sub(r'/\*.*?\*/', '', text, flags=re.DOTALL)  # 多行注释

        # 移除多余空白
        text = re.sub(r'\s+', ' ', text)

        # 转换为小写
        text = text.lower().strip()

        return text

    def find_identical_files(self):
        """查找完全相同的文件（基于哈希）"""
        print("🔍 查找完全相同的文件...")

        current_hashes = {}
        source_hashes = {}

        # 收集当前项目文件哈希
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                if any(file.endswith(ext) for ext in self.code_extensions + self.resource_extensions):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.current_project)
                    file_hash = self.calculate_file_hash(file_path)
                    if file_hash:
                        current_hashes[relative_path] = {
                            'hash': file_hash,
                            'full_path': file_path,
                            'size': os.path.getsize(file_path)
                        }

        # 收集源码项目文件哈希
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if any(file.endswith(ext) for ext in self.code_extensions + self.resource_extensions):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    file_hash = self.calculate_file_hash(file_path)
                    if file_hash:
                        source_hashes[relative_path] = {
                            'hash': file_hash,
                            'full_path': file_path,
                            'size': os.path.getsize(file_path)
                        }

        # 查找相同哈希的文件
        identical_files = []

        for current_path, current_info in current_hashes.items():
            for source_path, source_info in source_hashes.items():
                if current_info['hash'] == source_info['hash']:
                    identical_files.append({
                        'current_path': current_path,
                        'source_path': source_path,
                        'hash': current_info['hash'],
                        'size': current_info['size'],
                        'type': 'identical'
                    })

        print(f"  📊 发现 {len(identical_files)} 个完全相同的文件")
        return identical_files

    def find_similar_text_files(self):
        """查找高度相似的文本文件"""
        print("🔍 查找高度相似的文本文件...")

        current_texts = {}
        source_texts = {}

        # 收集当前项目文本文件
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                if any(file.endswith(ext) for ext in self.code_extensions):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.current_project)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()
                            current_texts[relative_path] = {
                                'content': content,
                                'full_path': file_path
                            }
                    except:
                        continue

        # 收集源码项目文本文件
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if any(file.endswith(ext) for ext in self.code_extensions):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()
                            source_texts[relative_path] = {
                                'content': content,
                                'full_path': file_path
                            }
                    except:
                        continue

        # 比较文本相似度
        similar_files = []
        total_comparisons = 0
        processed = 0

        for current_path, current_info in current_texts.items():
            for source_path, source_info in source_texts.items():
                total_comparisons += 1
                processed += 1

                if processed % 100 == 0:
                    print(f"  📊 进度: {processed}/{total_comparisons}")

                similarity = self.calculate_text_similarity(
                    current_info['content'],
                    source_info['content']
                )

                if similarity >= self.similarity_threshold:
                    similar_files.append({
                        'current_path': current_path,
                        'source_path': source_path,
                        'similarity': similarity,
                        'type': 'identical' if similarity >= self.identical_threshold else 'similar'
                    })

        print(f"  📊 发现 {len(similar_files)} 个高度相似的文本文件")
        return similar_files

    def analyze_file_naming_patterns(self):
        """分析文件命名模式相似度"""
        print("🔍 分析文件命名模式...")

        current_files = []
        source_files = []

        # 收集文件名
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                relative_path = os.path.relpath(os.path.join(root, file), self.current_project)
                current_files.append(relative_path)

        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                relative_path = os.path.relpath(os.path.join(root, file), self.source_project)
                source_files.append(relative_path)

        # 查找相同的文件路径
        same_paths = []
        for current_file in current_files:
            if current_file in source_files:
                same_paths.append(current_file)

        print(f"  📊 相同路径文件: {len(same_paths)} 个")
        return same_paths

    def generate_cleanup_recommendations(self, identical_files: List, similar_files: List, same_paths: List):
        """生成清理建议"""
        recommendations = []

        # 完全相同的文件
        if identical_files:
            critical_identical = [f for f in identical_files if any(f['current_path'].endswith(ext) for ext in self.code_extensions)]
            resource_identical = [f for f in identical_files if any(f['current_path'].endswith(ext) for ext in self.resource_extensions)]

            if critical_identical:
                recommendations.append({
                    'priority': 'critical',
                    'type': '完全相同的代码文件',
                    'count': len(critical_identical),
                    'action': '必须重写或大幅修改',
                    'files': [f['current_path'] for f in critical_identical[:5]]
                })

            if resource_identical:
                recommendations.append({
                    'priority': 'high',
                    'type': '完全相同的资源文件',
                    'count': len(resource_identical),
                    'action': '替换或修改资源文件',
                    'files': [f['current_path'] for f in resource_identical[:5]]
                })

        # 高度相似的文件
        if similar_files:
            very_similar = [f for f in similar_files if f['similarity'] >= self.identical_threshold]
            moderately_similar = [f for f in similar_files if f['similarity'] < self.identical_threshold]

            if very_similar:
                recommendations.append({
                    'priority': 'high',
                    'type': '几乎相同的代码',
                    'count': len(very_similar),
                    'action': '重构代码逻辑和结构',
                    'files': [f['current_path'] for f in very_similar[:5]]
                })

            if moderately_similar:
                recommendations.append({
                    'priority': 'medium',
                    'type': '高度相似的代码',
                    'count': len(moderately_similar),
                    'action': '修改算法和实现方式',
                    'files': [f['current_path'] for f in moderately_similar[:5]]
                })

        # 相同路径
        if same_paths:
            recommendations.append({
                'priority': 'low',
                'type': '相同的文件路径结构',
                'count': len(same_paths),
                'action': '考虑重组目录结构',
                'files': same_paths[:5]
            })

        return recommendations

    def run_full_analysis(self):
        """执行完整的相似度分析"""
        print("🔍 源码相似度深度分析")
        print("=" * 80)

        # 1. 查找完全相同的文件
        identical_files = self.find_identical_files()

        # 2. 查找相似的文本文件
        similar_files = self.find_similar_text_files()

        # 3. 分析命名模式
        same_paths = self.analyze_file_naming_patterns()

        # 4. 生成建议
        recommendations = self.generate_cleanup_recommendations(identical_files, similar_files, same_paths)

        return self.generate_detailed_report(identical_files, similar_files, same_paths, recommendations)

    def generate_detailed_report(self, identical_files: List, similar_files: List, same_paths: List, recommendations: List):
        """生成详细报告"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        report_file = f"source_similarity_report_{timestamp}.json"

        report = {
            'timestamp': datetime.now().isoformat(),
            'analysis_type': 'comprehensive_similarity',
            'statistics': {
                'identical_files': len(identical_files),
                'similar_files': len(similar_files),
                'same_path_files': len(same_paths),
                'total_issues': len(identical_files) + len(similar_files)
            },
            'findings': {
                'identical_files': identical_files,
                'similar_files': similar_files,
                'same_paths': same_paths
            },
            'recommendations': recommendations
        }

        # 保存报告
        with open(report_file, 'w', encoding='utf-8') as f:
            json.dump(report, f, indent=2, ensure_ascii=False)

        # 输出摘要
        print(f"\n📊 分析摘要:")
        print(f"  完全相同文件: {len(identical_files)}")
        print(f"  高度相似文件: {len(similar_files)}")
        print(f"  相同路径文件: {len(same_paths)}")

        # 输出建议
        print(f"\n💡 清理建议:")
        if not recommendations:
            print("  🎉 未发现明显的源码相似性问题！")
        else:
            for rec in recommendations:
                priority_emoji = "🚨" if rec['priority'] == 'critical' else "⚠️" if rec['priority'] == 'high' else "ℹ️"
                print(f"  {priority_emoji} {rec['type']}: {rec['count']} 个")
                print(f"     建议: {rec['action']}")
                if rec['files']:
                    print(f"     示例: {rec['files'][0]}")

        print(f"\n📋 详细报告: {report_file}")
        return report

def main():
    analyzer = SourceSimilarityAnalyzer()

    if not os.path.exists(analyzer.source_project):
        print(f"❌ 源码目录不存在: {analyzer.source_project}")
        print("请确保源码目录路径正确")
        return

    # 执行完整分析
    report = analyzer.run_full_analysis()

    # 给出最终建议
    total_issues = report['statistics']['total_issues']

    print(f"\n" + "=" * 80)
    print(f"🎯 相似度分析完成")

    if total_issues == 0:
        print("✅ 项目与源码无明显相似性，已基本完成去痕迹化")
    else:
        print(f"⚠️  发现 {total_issues} 个相似性问题需要处理")
        print("🔧 建议按优先级处理上述问题，彻底消除源码痕迹")

if __name__ == "__main__":
    main()