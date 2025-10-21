#!/usr/bin/env python3
"""
综合相似度检查工具
对比源码与修改版的多维度相似性
"""

import os
import json
import hashlib
import difflib
from pathlib import Path
from typing import Dict, List, Set, Tuple
from collections import defaultdict
import re

# 路径配置
BASE_DIR = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5"
TARGET_DIR = "/Users/jiawanzi/Downloads/糖果消消乐-认真修改版"

class SimilarityAnalyzer:
    def __init__(self, base_dir: str, target_dir: str):
        self.base_dir = Path(base_dir)
        self.target_dir = Path(target_dir)
        self.results = {
            "code_similarity": {},
            "identifier_fingerprint": {},
            "string_fingerprint": {},
            "structure_similarity": {},
            "uuid_collision": {},
            "resource_similarity": {},
            "event_names": {},
            "node_names": {},
            "summary": {}
        }

    def calculate_text_similarity(self, text1: str, text2: str) -> float:
        """计算两段文本的相似度 (0-1)"""
        seq = difflib.SequenceMatcher(None, text1, text2)
        return seq.ratio()

    def extract_identifiers(self, content: str) -> Set[str]:
        """从代码中提取标识符（变量名、函数名、类名等）"""
        # 匹配合法的 JS/TS 标识符
        pattern = r'\b[a-zA-Z_$][a-zA-Z0-9_$]*\b'
        identifiers = set(re.findall(pattern, content))
        # 过滤常见关键字
        keywords = {'const', 'let', 'var', 'function', 'class', 'if', 'else',
                   'for', 'while', 'return', 'import', 'export', 'from', 'this',
                   'true', 'false', 'null', 'undefined', 'new', 'async', 'await'}
        return identifiers - keywords

    def extract_string_literals(self, content: str) -> Set[str]:
        """提取字符串字面量（日志、错误信息等）"""
        # 匹配单引号和双引号字符串
        pattern = r'["\']([^"\'\\]*(\\.[^"\'\\]*)*)["\']'
        strings = set(match.group(1) for match in re.finditer(pattern, content))
        # 过滤空字符串和太短的
        return {s for s in strings if len(s) > 3}

    def extract_event_names(self, content: str) -> Set[str]:
        """提取事件名称"""
        # 匹配 emit/on/dispatch 等事件相关调用
        patterns = [
            r'\.emit\(["\']([^"\']+)["\']',
            r'\.on\(["\']([^"\']+)["\']',
            r'\.dispatch\(["\']([^"\']+)["\']',
            r'EventName\.[a-zA-Z_]+\.[a-zA-Z_]+',
        ]
        events = set()
        for pattern in patterns:
            events.update(re.findall(pattern, content))
        return events

    def extract_node_names(self, content: str) -> Set[str]:
        """从 prefab/scene 中提取节点名称"""
        # 匹配 getChildByName 等调用
        patterns = [
            r'getChildByName\(["\']([^"\']+)["\']',
            r'viewList\.get\(["\']([^"\']+)["\']',
        ]
        nodes = set()
        for pattern in patterns:
            nodes.update(re.findall(pattern, content))
        return nodes

    def get_file_hash(self, filepath: Path) -> str:
        """计算文件 MD5"""
        if not filepath.exists():
            return ""
        try:
            with open(filepath, 'rb') as f:
                return hashlib.md5(f.read()).hexdigest()
        except:
            return ""

    def collect_uuids(self, root_dir: Path) -> Dict[str, List[str]]:
        """收集所有 UUID"""
        uuid_map = defaultdict(list)
        pattern = r'"uuid":\s*"([a-f0-9-]+)"'

        for filepath in root_dir.rglob("*.meta"):
            try:
                content = filepath.read_text(encoding='utf-8')
                for uuid in re.findall(pattern, content):
                    uuid_map[uuid].append(str(filepath.relative_to(root_dir)))
            except:
                continue

        for filepath in root_dir.rglob("*.prefab"):
            try:
                content = filepath.read_text(encoding='utf-8')
                for uuid in re.findall(pattern, content):
                    uuid_map[uuid].append(str(filepath.relative_to(root_dir)))
            except:
                continue

        return uuid_map

    def get_directory_structure(self, root_dir: Path, relative_to: Path = None) -> Set[str]:
        """获取目录结构"""
        if relative_to is None:
            relative_to = root_dir

        paths = set()
        for item in root_dir.rglob("*"):
            if item.is_file():
                # 忽略 .DS_Store 等系统文件
                if item.name.startswith('.'):
                    continue
                try:
                    rel_path = str(item.relative_to(relative_to))
                    paths.add(rel_path)
                except:
                    continue
        return paths

    def jaccard_similarity(self, set1: Set, set2: Set) -> float:
        """Jaccard 相似度"""
        if not set1 and not set2:
            return 1.0
        if not set1 or not set2:
            return 0.0
        intersection = len(set1 & set2)
        union = len(set1 | set2)
        return intersection / union if union > 0 else 0.0

    def compare_code_files(self):
        """1. 源代码层对比"""
        print("\n=== 1. 源代码相似度分析 ===")

        script_patterns = ["**/*.ts", "**/*.js"]
        base_files = set()
        target_files = set()

        for pattern in script_patterns:
            base_files.update(self.base_dir.rglob(pattern))
            target_files.update(self.target_dir.rglob(pattern))

        # 按相对路径匹配
        base_map = {f.relative_to(self.base_dir): f for f in base_files
                   if 'node_modules' not in str(f) and 'build' not in str(f)}
        target_map = {f.relative_to(self.target_dir): f for f in target_files
                     if 'node_modules' not in str(f) and 'build' not in str(f)}

        common_paths = set(base_map.keys()) & set(target_map.keys())

        high_risk = []
        medium_risk = []
        low_risk = []
        safe = []

        for rel_path in sorted(common_paths):
            try:
                base_content = base_map[rel_path].read_text(encoding='utf-8')
                target_content = target_map[rel_path].read_text(encoding='utf-8')

                similarity = self.calculate_text_similarity(base_content, target_content)

                file_info = {
                    'path': str(rel_path),
                    'similarity': similarity,
                    'base_lines': len(base_content.splitlines()),
                    'target_lines': len(target_content.splitlines())
                }

                if similarity >= 0.90:
                    high_risk.append(file_info)
                elif similarity >= 0.70:
                    medium_risk.append(file_info)
                elif similarity >= 0.30:
                    low_risk.append(file_info)
                else:
                    safe.append(file_info)

            except Exception as e:
                print(f"  ⚠️  处理文件出错 {rel_path}: {e}")

        self.results['code_similarity'] = {
            'high_risk': high_risk,
            'medium_risk': medium_risk,
            'low_risk': low_risk,
            'safe': safe
        }

        print(f"  🔴 HIGH (≥0.90): {len(high_risk)} 个文件")
        print(f"  🟡 MEDIUM (0.70-0.89): {len(medium_risk)} 个文件")
        print(f"  🟢 LOW (0.30-0.69): {len(low_risk)} 个文件")
        print(f"  ✅ SAFE (<0.30): {len(safe)} 个文件")

        if high_risk:
            print("\n  高风险文件 TOP 10:")
            for item in sorted(high_risk, key=lambda x: -x['similarity'])[:10]:
                print(f"    {item['similarity']:.3f} - {item['path']}")

    def compare_identifiers(self):
        """2. 标识符指纹对比"""
        print("\n=== 2. 标识符指纹分析 ===")

        base_identifiers = set()
        target_identifiers = set()

        for ts_file in self.base_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                base_identifiers.update(self.extract_identifiers(content))
            except:
                continue

        for ts_file in self.target_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                target_identifiers.update(self.extract_identifiers(content))
            except:
                continue

        common_identifiers = base_identifiers & target_identifiers
        similarity = self.jaccard_similarity(base_identifiers, target_identifiers)

        self.results['identifier_fingerprint'] = {
            'base_count': len(base_identifiers),
            'target_count': len(target_identifiers),
            'common_count': len(common_identifiers),
            'jaccard_similarity': similarity,
            'risk_level': 'HIGH' if similarity >= 0.90 else 'MEDIUM' if similarity >= 0.70 else 'LOW'
        }

        print(f"  源码标识符数量: {len(base_identifiers)}")
        print(f"  当前标识符数量: {len(target_identifiers)}")
        print(f"  共同标识符: {len(common_identifiers)}")
        print(f"  Jaccard 相似度: {similarity:.3f}")
        print(f"  风险等级: {self.results['identifier_fingerprint']['risk_level']}")

    def compare_string_literals(self):
        """3. 字符串指纹对比（日志、错误信息等）"""
        print("\n=== 3. 字符串字面量指纹分析 ===")

        base_strings = set()
        target_strings = set()

        for ts_file in self.base_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                base_strings.update(self.extract_string_literals(content))
            except:
                continue

        for ts_file in self.target_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                target_strings.update(self.extract_string_literals(content))
            except:
                continue

        common_strings = base_strings & target_strings
        similarity = self.jaccard_similarity(base_strings, target_strings)

        self.results['string_fingerprint'] = {
            'base_count': len(base_strings),
            'target_count': len(target_strings),
            'common_count': len(common_strings),
            'jaccard_similarity': similarity,
            'common_samples': sorted(list(common_strings))[:20]
        }

        print(f"  源码字符串数量: {len(base_strings)}")
        print(f"  当前字符串数量: {len(target_strings)}")
        print(f"  共同字符串: {len(common_strings)}")
        print(f"  Jaccard 相似度: {similarity:.3f}")

    def compare_directory_structure(self):
        """4. 目录结构对比"""
        print("\n=== 4. 目录结构相似度分析 ===")

        base_structure = self.get_directory_structure(self.base_dir / "assets" / "script")
        target_structure = self.get_directory_structure(self.target_dir / "assets" / "script")

        common_paths = base_structure & target_structure
        similarity = self.jaccard_similarity(base_structure, target_structure)

        self.results['structure_similarity'] = {
            'base_files': len(base_structure),
            'target_files': len(target_structure),
            'common_files': len(common_paths),
            'jaccard_similarity': similarity,
            'risk_level': 'HIGH' if similarity >= 0.90 else 'MEDIUM' if similarity >= 0.70 else 'LOW'
        }

        print(f"  源码文件数: {len(base_structure)}")
        print(f"  当前文件数: {len(target_structure)}")
        print(f"  相同路径文件: {len(common_paths)}")
        print(f"  Jaccard 相似度: {similarity:.3f}")
        print(f"  风险等级: {self.results['structure_similarity']['risk_level']}")

    def compare_uuids(self):
        """5. UUID 碰撞检查"""
        print("\n=== 5. UUID 碰撞分析 ===")

        print("  正在收集源码 UUID...")
        base_uuids = self.collect_uuids(self.base_dir)
        print(f"  源码 UUID 数量: {len(base_uuids)}")

        print("  正在收集当前项目 UUID...")
        target_uuids = self.collect_uuids(self.target_dir)
        print(f"  当前 UUID 数量: {len(target_uuids)}")

        common_uuids = set(base_uuids.keys()) & set(target_uuids.keys())

        self.results['uuid_collision'] = {
            'base_count': len(base_uuids),
            'target_count': len(target_uuids),
            'collision_count': len(common_uuids),
            'risk_level': 'HIGH' if len(common_uuids) > 50 else 'MEDIUM' if len(common_uuids) > 0 else 'SAFE'
        }

        print(f"  UUID 碰撞数量: {len(common_uuids)}")
        print(f"  风险等级: {self.results['uuid_collision']['risk_level']}")

        if common_uuids and len(common_uuids) <= 10:
            print(f"\n  碰撞的 UUID 列表:")
            for uuid in list(common_uuids)[:10]:
                print(f"    {uuid}")
                print(f"      源码: {base_uuids[uuid][0]}")
                print(f"      当前: {target_uuids[uuid][0]}")

    def compare_event_names(self):
        """6. 事件名称对比"""
        print("\n=== 6. 事件名称指纹分析 ===")

        base_events = set()
        target_events = set()

        for ts_file in self.base_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                base_events.update(self.extract_event_names(content))
            except:
                continue

        for ts_file in self.target_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                target_events.update(self.extract_event_names(content))
            except:
                continue

        common_events = base_events & target_events
        similarity = self.jaccard_similarity(base_events, target_events)

        self.results['event_names'] = {
            'base_count': len(base_events),
            'target_count': len(target_events),
            'common_count': len(common_events),
            'jaccard_similarity': similarity,
            'common_samples': sorted(list(common_events))[:20]
        }

        print(f"  源码事件数量: {len(base_events)}")
        print(f"  当前事件数量: {len(target_events)}")
        print(f"  共同事件: {len(common_events)}")
        print(f"  Jaccard 相似度: {similarity:.3f}")

    def compare_node_names(self):
        """7. 节点名称对比"""
        print("\n=== 7. 节点名称指纹分析 ===")

        base_nodes = set()
        target_nodes = set()

        for ts_file in self.base_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                base_nodes.update(self.extract_node_names(content))
            except:
                continue

        for ts_file in self.target_dir.rglob("**/*.ts"):
            if 'node_modules' in str(ts_file) or 'build' in str(ts_file):
                continue
            try:
                content = ts_file.read_text(encoding='utf-8')
                target_nodes.update(self.extract_node_names(content))
            except:
                continue

        common_nodes = base_nodes & target_nodes
        similarity = self.jaccard_similarity(base_nodes, target_nodes)

        self.results['node_names'] = {
            'base_count': len(base_nodes),
            'target_count': len(target_nodes),
            'common_count': len(common_nodes),
            'jaccard_similarity': similarity,
            'common_samples': sorted(list(common_nodes))[:30]
        }

        print(f"  源码节点名数量: {len(base_nodes)}")
        print(f"  当前节点名数量: {len(target_nodes)}")
        print(f"  共同节点名: {len(common_nodes)}")
        print(f"  Jaccard 相似度: {similarity:.3f}")

        if common_nodes:
            print(f"\n  常见节点名示例 (前20个):")
            for node in sorted(list(common_nodes))[:20]:
                print(f"    {node}")

    def generate_summary(self):
        """生成总结报告"""
        print("\n" + "="*60)
        print("=== 综合相似度分析总结 ===")
        print("="*60)

        risks = []

        # 代码相似度
        code_sim = self.results.get('code_similarity', {})
        high_count = len(code_sim.get('high_risk', []))
        if high_count > 0:
            risks.append(f"🔴 {high_count} 个高相似度代码文件 (≥0.90)")

        # 标识符
        id_sim = self.results.get('identifier_fingerprint', {})
        if id_sim.get('jaccard_similarity', 0) >= 0.70:
            risks.append(f"🔴 标识符 Jaccard 相似度: {id_sim.get('jaccard_similarity', 0):.3f}")

        # 目录结构
        struct_sim = self.results.get('structure_similarity', {})
        if struct_sim.get('jaccard_similarity', 0) >= 0.70:
            risks.append(f"🔴 目录结构 Jaccard 相似度: {struct_sim.get('jaccard_similarity', 0):.3f}")

        # UUID 碰撞
        uuid_col = self.results.get('uuid_collision', {})
        if uuid_col.get('collision_count', 0) > 0:
            risks.append(f"⚠️  UUID 碰撞: {uuid_col.get('collision_count')} 个")

        # 节点名
        node_sim = self.results.get('node_names', {})
        if node_sim.get('jaccard_similarity', 0) >= 0.70:
            risks.append(f"🔴 节点名 Jaccard 相似度: {node_sim.get('jaccard_similarity', 0):.3f}")

        if risks:
            print("\n发现的主要风险:")
            for risk in risks:
                print(f"  {risk}")
        else:
            print("\n✅ 未发现显著风险")

        self.results['summary'] = {
            'total_risks': len(risks),
            'risk_items': risks
        }

    def save_report(self, output_file: str = "similarity_report.json"):
        """保存详细报告"""
        output_path = Path(self.target_dir) / output_file
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(self.results, f, indent=2, ensure_ascii=False)
        print(f"\n📄 详细报告已保存至: {output_path}")

    def run_all(self):
        """运行所有检查"""
        print("开始综合相似度分析...")
        print(f"源码路径: {self.base_dir}")
        print(f"当前项目路径: {self.target_dir}")

        self.compare_code_files()
        self.compare_identifiers()
        self.compare_string_literals()
        self.compare_directory_structure()
        self.compare_uuids()
        self.compare_event_names()
        self.compare_node_names()
        self.generate_summary()
        self.save_report()

if __name__ == "__main__":
    analyzer = SimilarityAnalyzer(BASE_DIR, TARGET_DIR)
    analyzer.run_all()
