#!/usr/bin/env python3
"""
WeChat/Cocos Creator 项目相似性分析工具
用于检测项目B相对于项目A的侵权风险
"""

import os
import json
import hashlib
import difflib
from pathlib import Path
from typing import Dict, List, Set, Tuple
import re
from collections import defaultdict
import uuid

class ProjectSimilarityAnalyzer:
    def __init__(self, project_a_path: str, project_b_path: str):
        """
        初始化分析器
        project_a_path: 项目A路径（购买的源码）
        project_b_path: 项目B路径（当前二次上线版本）
        """
        self.project_a = Path(project_a_path)
        self.project_b = Path(project_b_path)

        # 分析结果存储
        self.directory_similarity = {}
        self.file_similarity = {}
        self.code_similarity = {}
        self.uuid_similarity = {}
        self.resource_similarity = {}
        self.sensitive_strings = {}

        # 敏感关键字列表
        self.sensitive_keywords = [
            "糖果消消乐", "经典三消", "blockArr", "checkMatch",
            "applyGravity", "SweetMatchGameView", "CandyCrush",
            "MatchEngine", "GameLogic", "gridCmpt", "tileCmpt",
            "homeViewCmpt", "gameViewCmpt", "resultViewCmpt"
        ]

        # 需要分析的文件扩展名
        self.code_extensions = {'.ts', '.js', '.json', '.scene', '.prefab'}
        self.resource_extensions = {'.png', '.jpg', '.jpeg', '.mp3', '.wav', '.ogg'}

    def analyze_all(self) -> Dict:
        """执行完整分析"""
        print("🔍 开始项目相似性分析...")

        # 1. 目录结构分析
        print("📁 分析目录结构相似度...")
        self.analyze_directory_structure()

        # 2. 代码文本相似度
        print("📝 分析代码文本相似度...")
        self.analyze_code_similarity()

        # 3. UUID相似性
        print("🔑 分析UUID相似性...")
        self.analyze_uuid_similarity()

        # 4. 资源文件相似性
        print("🖼️ 分析资源文件相似性...")
        self.analyze_resource_similarity()

        # 5. 敏感字符串检查
        print("⚠️ 检查敏感字符串...")
        self.analyze_sensitive_strings()

        # 6. 生成综合报告
        print("📊 生成综合报告...")
        return self.generate_comprehensive_report()

    def analyze_directory_structure(self):
        """分析目录结构相似度"""
        def get_directory_structure(path: Path) -> Set[str]:
            """获取目录结构"""
            structure = set()
            for root, dirs, files in os.walk(path):
                rel_path = os.path.relpath(root, path)
                if rel_path != '.':
                    structure.add(rel_path.replace(os.sep, '/'))

                # 添加文件路径
                for file in files:
                    if not file.startswith('.'):
                        file_path = os.path.join(rel_path, file).replace(os.sep, '/')
                        if rel_path != '.':
                            structure.add(file_path)
                        else:
                            structure.add(file)
            return structure

        struct_a = get_directory_structure(self.project_a)
        struct_b = get_directory_structure(self.project_b)

        # 计算相似度
        intersection = struct_a & struct_b
        union = struct_a | struct_b

        similarity = len(intersection) / len(union) if union else 0

        self.directory_similarity = {
            'similarity_score': similarity,
            'total_paths_a': len(struct_a),
            'total_paths_b': len(struct_b),
            'common_paths': len(intersection),
            'unique_to_a': len(struct_a - struct_b),
            'unique_to_b': len(struct_b - struct_a),
            'common_path_list': sorted(list(intersection)),
            'detailed_comparison': {
                'identical_paths': sorted(list(intersection)),
                'only_in_a': sorted(list(struct_a - struct_b))[:50],  # 限制输出数量
                'only_in_b': sorted(list(struct_b - struct_a))[:50]
            }
        }

    def analyze_code_similarity(self):
        """分析代码文本相似度"""
        def get_code_files(path: Path) -> Dict[str, str]:
            """获取所有代码文件内容"""
            files = {}
            count = 0
            for root, dirs, filenames in os.walk(path):
                # 跳过一些不重要的目录
                dirs[:] = [d for d in dirs if d not in ['node_modules', '.git', 'library', 'temp', 'build']]

                for filename in filenames:
                    if any(filename.endswith(ext) for ext in self.code_extensions):
                        file_path = Path(root) / filename
                        rel_path = file_path.relative_to(path)

                        # 跳过过大的文件
                        if file_path.stat().st_size > 1024 * 1024:  # 1MB
                            continue

                        try:
                            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                                files[str(rel_path)] = f.read()
                                count += 1
                                if count % 50 == 0:
                                    print(f"   已读取 {count} 个文件...")
                        except Exception as e:
                            continue
            return files

        print("   正在读取项目A的代码文件...")
        files_a = get_code_files(self.project_a)
        print(f"   项目A: {len(files_a)} 个代码文件")

        print("   正在读取项目B的代码文件...")
        files_b = get_code_files(self.project_b)
        print(f"   项目B: {len(files_b)} 个代码文件")

        # 计算文件相似度 - 优化版本
        high_similarity_files = []
        all_similarities = []
        processed = 0

        print("   正在计算代码相似度...")

        for file_b, content_b in files_b.items():
            processed += 1
            if processed % 20 == 0:
                print(f"   已处理 {processed}/{len(files_b)} 个文件...")

            # 只有内容长度足够才进行比较
            if len(content_b) < 100:
                continue

            best_match = None
            best_similarity = 0

            # 先用文件名匹配找潜在候选
            potential_matches = []
            filename_b = Path(file_b).name

            for file_a in files_a.keys():
                filename_a = Path(file_a).name
                if filename_a == filename_b or filename_a.replace('Cmpt', '') == filename_b.replace('Cmpt', ''):
                    potential_matches.append(file_a)

            # 如果没有文件名匹配，随机选择一些进行比较
            if not potential_matches:
                potential_matches = list(files_a.keys())[:min(20, len(files_a))]

            for file_a in potential_matches:
                content_a = files_a[file_a]

                # 快速预筛选：长度差异太大就跳过
                if abs(len(content_a) - len(content_b)) / max(len(content_a), len(content_b)) > 0.8:
                    continue

                # 使用difflib计算相似度
                similarity = difflib.SequenceMatcher(None, content_a, content_b).ratio()
                all_similarities.append(similarity)

                if similarity > best_similarity:
                    best_similarity = similarity
                    best_match = file_a

            if best_similarity > 0.5:  # 降低阈值以捕获更多文件
                high_similarity_files.append({
                    'file_b': file_b,
                    'file_a': best_match,
                    'similarity': best_similarity,
                    'content_length_b': len(content_b),
                    'content_length_a': len(files_a.get(best_match, ''))
                })

        # 按相似度排序
        high_similarity_files.sort(key=lambda x: x['similarity'], reverse=True)

        avg_similarity = sum(all_similarities) / len(all_similarities) if all_similarities else 0

        self.code_similarity = {
            'average_similarity': avg_similarity,
            'high_risk_files': high_similarity_files[:20],  # Top 20
            'total_files_b': len(files_b),
            'total_files_a': len(files_a),
            'files_over_70_percent': len([f for f in high_similarity_files if f['similarity'] > 0.7]),
            'files_over_90_percent': len([f for f in high_similarity_files if f['similarity'] > 0.9])
        }

    def analyze_uuid_similarity(self):
        """分析UUID相似性"""
        def extract_uuids(path: Path) -> Set[str]:
            """从.meta文件中提取UUID"""
            uuids = set()
            for root, dirs, files in os.walk(path):
                for file in files:
                    if file.endswith('.meta'):
                        file_path = Path(root) / file
                        try:
                            with open(file_path, 'r', encoding='utf-8') as f:
                                content = f.read()
                                # 提取UUID
                                uuid_matches = re.findall(r'"uuid":\s*"([a-f0-9-]{36})"', content, re.IGNORECASE)
                                uuids.update(uuid_matches)
                        except Exception as e:
                            continue
            return uuids

        uuids_a = extract_uuids(self.project_a)
        uuids_b = extract_uuids(self.project_b)

        common_uuids = uuids_a & uuids_b

        self.uuid_similarity = {
            'total_uuids_a': len(uuids_a),
            'total_uuids_b': len(uuids_b),
            'common_uuids': len(common_uuids),
            'similarity_ratio': len(common_uuids) / len(uuids_a) if uuids_a else 0,
            'risk_assessment': 'HIGH' if len(common_uuids) > 100 else 'MEDIUM' if len(common_uuids) > 10 else 'LOW',
            'common_uuid_list': sorted(list(common_uuids))[:50]  # 前50个示例
        }

    def analyze_resource_similarity(self):
        """分析资源文件相似性"""
        def get_resource_hashes(path: Path) -> Dict[str, str]:
            """获取资源文件的MD5哈希"""
            hashes = {}
            for root, dirs, files in os.walk(path):
                for file in files:
                    if any(file.lower().endswith(ext) for ext in self.resource_extensions):
                        file_path = Path(root) / file
                        rel_path = file_path.relative_to(path)
                        try:
                            with open(file_path, 'rb') as f:
                                content = f.read()
                                hash_md5 = hashlib.md5(content).hexdigest()
                                hashes[str(rel_path)] = hash_md5
                        except Exception as e:
                            continue
            return hashes

        hashes_a = get_resource_hashes(self.project_a)
        hashes_b = get_resource_hashes(self.project_b)

        # 找到相同的哈希值
        hash_to_files_a = defaultdict(list)
        for file, hash_val in hashes_a.items():
            hash_to_files_a[hash_val].append(file)

        duplicate_resources = []
        for file_b, hash_b in hashes_b.items():
            if hash_b in hash_to_files_a:
                duplicate_resources.append({
                    'file_b': file_b,
                    'files_a': hash_to_files_a[hash_b],
                    'md5_hash': hash_b
                })

        self.resource_similarity = {
            'total_resources_a': len(hashes_a),
            'total_resources_b': len(hashes_b),
            'duplicate_resources': len(duplicate_resources),
            'duplication_ratio': len(duplicate_resources) / len(hashes_b) if hashes_b else 0,
            'duplicate_list': duplicate_resources
        }

    def analyze_sensitive_strings(self):
        """检查敏感字符串"""
        def search_sensitive_strings(path: Path) -> Dict[str, List[Dict]]:
            """在代码文件中搜索敏感字符串"""
            results = defaultdict(list)

            for root, dirs, files in os.walk(path):
                for file in files:
                    if any(file.endswith(ext) for ext in self.code_extensions):
                        file_path = Path(root) / file
                        rel_path = file_path.relative_to(path)

                        try:
                            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                                content = f.read()
                                lines = content.split('\n')

                                for i, line in enumerate(lines, 1):
                                    for keyword in self.sensitive_keywords:
                                        if keyword in line:
                                            results[keyword].append({
                                                'file': str(rel_path),
                                                'line': i,
                                                'content': line.strip()
                                            })
                        except Exception as e:
                            continue
            return dict(results)

        sensitive_b = search_sensitive_strings(self.project_b)

        self.sensitive_strings = {
            'keywords_found': len(sensitive_b),
            'total_occurrences': sum(len(occurrences) for occurrences in sensitive_b.values()),
            'detailed_findings': sensitive_b
        }

    def generate_comprehensive_report(self) -> Dict:
        """生成综合报告"""
        # 计算总体相似度评分
        dir_weight = 0.2
        code_weight = 0.4
        uuid_weight = 0.3
        resource_weight = 0.1

        overall_score = (
            self.directory_similarity['similarity_score'] * dir_weight +
            self.code_similarity['average_similarity'] * code_weight +
            (self.uuid_similarity['similarity_ratio'] * uuid_weight) +
            (self.resource_similarity['duplication_ratio'] * resource_weight)
        )

        # 风险评估
        risk_level = 'HIGH' if overall_score > 0.7 else 'MEDIUM' if overall_score > 0.4 else 'LOW'

        # 生成整改建议
        recommendations = self.generate_recommendations()

        report = {
            'analysis_summary': {
                'overall_similarity_score': overall_score,
                'risk_level': risk_level,
                'analysis_date': self.get_current_date(),
                'project_a_path': str(self.project_a),
                'project_b_path': str(self.project_b)
            },
            'detailed_analysis': {
                'directory_structure': self.directory_similarity,
                'code_similarity': self.code_similarity,
                'uuid_similarity': self.uuid_similarity,
                'resource_similarity': self.resource_similarity,
                'sensitive_strings': self.sensitive_strings
            },
            'high_risk_files': self.get_high_risk_files(),
            'recommendations': recommendations
        }

        return report

    def get_high_risk_files(self) -> List[Dict]:
        """获取高风险文件清单"""
        high_risk = []

        # 代码相似度高的文件
        for file_info in self.code_similarity.get('high_risk_files', [])[:20]:
            high_risk.append({
                'file': file_info['file_b'],
                'risk_type': 'Code Similarity',
                'severity': file_info['similarity'],
                'details': f"与 {file_info['file_a']} 相似度: {file_info['similarity']:.2%}"
            })

        # 资源文件重复
        for resource in self.resource_similarity.get('duplicate_list', [])[:10]:
            high_risk.append({
                'file': resource['file_b'],
                'risk_type': 'Resource Duplication',
                'severity': 1.0,
                'details': f"与 {', '.join(resource['files_a'])} MD5相同"
            })

        # 按严重程度排序
        high_risk.sort(key=lambda x: x['severity'], reverse=True)
        return high_risk[:20]

    def generate_recommendations(self) -> List[str]:
        """生成整改建议"""
        recommendations = []

        # 基于分析结果生成建议
        if self.uuid_similarity['similarity_ratio'] > 0.1:
            recommendations.append("🔑 UUID相似度过高，建议使用UUID重新生成工具处理所有.meta文件")

        if self.code_similarity['average_similarity'] > 0.6:
            recommendations.append("📝 代码相似度过高，建议重写核心逻辑和算法实现")

        if self.resource_similarity['duplication_ratio'] > 0.3:
            recommendations.append("🖼️ 资源文件重复率过高，建议替换所有图片和音频素材")

        if self.sensitive_strings['keywords_found'] > 0:
            recommendations.append("⚠️ 发现敏感关键字，建议彻底清除所有相关字符串")

        if self.directory_similarity['similarity_score'] > 0.8:
            recommendations.append("📁 目录结构相似度过高，建议重新组织项目结构")

        # 具体文件建议
        high_risk_files = [f['file'] for f in self.get_high_risk_files()[:10]]
        if high_risk_files:
            recommendations.append(f"📋 优先处理高风险文件: {', '.join(high_risk_files)}")

        return recommendations

    def get_current_date(self) -> str:
        """获取当前日期"""
        from datetime import datetime
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    def save_reports(self, report: Dict):
        """保存报告为JSON和Markdown格式"""
        # 保存JSON报告
        json_path = self.project_b / 'wechat_similarity_report.json'
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump(report, f, ensure_ascii=False, indent=2)

        # 生成Markdown报告
        md_path = self.project_b / 'wechat_similarity_report.md'
        markdown_content = self.generate_markdown_report(report)
        with open(md_path, 'w', encoding='utf-8') as f:
            f.write(markdown_content)

        print(f"📄 报告已保存:")
        print(f"   JSON: {json_path}")
        print(f"   Markdown: {md_path}")

    def generate_markdown_report(self, report: Dict) -> str:
        """生成Markdown格式报告"""
        md = []

        # 标题和概要
        md.append("# WeChat/Cocos Creator 项目相似性分析报告")
        md.append("")
        md.append("## 📊 分析概要")
        md.append("")

        summary = report['analysis_summary']
        md.append(f"- **分析日期**: {summary['analysis_date']}")
        md.append(f"- **总体相似度**: {summary['overall_similarity_score']:.2%}")
        md.append(f"- **风险等级**: {summary['risk_level']}")
        md.append(f"- **项目A路径**: `{summary['project_a_path']}`")
        md.append(f"- **项目B路径**: `{summary['project_b_path']}`")
        md.append("")

        # 详细分析结果
        md.append("## 🔍 详细分析结果")
        md.append("")

        # 目录结构相似度
        dir_sim = report['detailed_analysis']['directory_structure']
        md.append("### 📁 目录结构相似度")
        md.append("")
        md.append(f"- **相似度评分**: {dir_sim['similarity_score']:.2%}")
        md.append(f"- **项目A总路径数**: {dir_sim['total_paths_a']}")
        md.append(f"- **项目B总路径数**: {dir_sim['total_paths_b']}")
        md.append(f"- **共同路径数**: {dir_sim['common_paths']}")
        md.append("")

        # 代码相似度
        code_sim = report['detailed_analysis']['code_similarity']
        md.append("### 📝 代码文本相似度")
        md.append("")
        md.append(f"- **平均相似度**: {code_sim['average_similarity']:.2%}")
        md.append(f"- **高风险文件数** (>70%): {code_sim['files_over_70_percent']}")
        md.append(f"- **极高风险文件数** (>90%): {code_sim['files_over_90_percent']}")
        md.append("")

        # UUID相似性
        uuid_sim = report['detailed_analysis']['uuid_similarity']
        md.append("### 🔑 UUID相似性")
        md.append("")
        md.append(f"- **UUID重复率**: {uuid_sim['similarity_ratio']:.2%}")
        md.append(f"- **共同UUID数量**: {uuid_sim['common_uuids']}")
        md.append(f"- **风险评估**: {uuid_sim['risk_assessment']}")
        md.append("")

        # 资源文件相似性
        resource_sim = report['detailed_analysis']['resource_similarity']
        md.append("### 🖼️ 资源文件相似性")
        md.append("")
        md.append(f"- **资源重复率**: {resource_sim['duplication_ratio']:.2%}")
        md.append(f"- **重复资源数量**: {resource_sim['duplicate_resources']}")
        md.append("")

        # 高风险文件清单
        md.append("## ⚠️ 高风险文件清单 (Top 20)")
        md.append("")
        md.append("| 文件 | 风险类型 | 严重程度 | 详情 |")
        md.append("|------|----------|----------|------|")

        for file_info in report['high_risk_files'][:20]:
            severity = f"{file_info['severity']:.2%}" if isinstance(file_info['severity'], float) else str(file_info['severity'])
            md.append(f"| `{file_info['file']}` | {file_info['risk_type']} | {severity} | {file_info['details']} |")

        md.append("")

        # 整改建议
        md.append("## 💡 整改建议")
        md.append("")
        for i, recommendation in enumerate(report['recommendations'], 1):
            md.append(f"{i}. {recommendation}")

        md.append("")
        md.append("---")
        md.append("*报告由 WeChat/Cocos Creator 项目相似性分析工具生成*")

        return "\n".join(md)

def main():
    """主函数"""
    project_a = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5"
    project_b = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本"

    # 检查路径是否存在
    if not os.path.exists(project_a):
        print(f"❌ 项目A路径不存在: {project_a}")
        return

    if not os.path.exists(project_b):
        print(f"❌ 项目B路径不存在: {project_b}")
        return

    # 创建分析器并执行分析
    analyzer = ProjectSimilarityAnalyzer(project_a, project_b)
    report = analyzer.analyze_all()

    # 保存报告
    analyzer.save_reports(report)

    # 输出关键结果
    print("\n🎯 分析完成!")
    print(f"📊 总体相似度: {report['analysis_summary']['overall_similarity_score']:.2%}")
    print(f"⚠️ 风险等级: {report['analysis_summary']['risk_level']}")
    print(f"📋 高风险文件数: {len(report['high_risk_files'])}")
    print(f"💡 整改建议数: {len(report['recommendations'])}")

if __name__ == "__main__":
    main()