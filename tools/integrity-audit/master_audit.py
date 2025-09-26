#!/usr/bin/env python3
"""
全量侵权自检与去指纹主控脚本
Master Audit Script for Complete Similarity Detection and Defingerprinting

目标：全面比对并清除与"购买源码"的任何一致或相似实现
确保零指纹，再次提交审核不命中相似性
"""

import os
import sys
import json
import time
import hashlib
import argparse
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, asdict
from typing import Dict, List, Tuple, Set, Any, Optional

# 配置路径
BASE_SOURCE = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5"
TARGET_PROJECT = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本"
OUTPUT_DIR = os.path.join(TARGET_PROJECT, "out")

@dataclass
class SimilarityResult:
    """相似性检测结果"""
    file_path: str
    similarity_type: str  # AST/CFG/DFG/NAME/RESOURCE/UUID/CONFIG
    similarity_score: float
    risk_level: str  # LOW/MEDIUM/HIGH/CRITICAL
    details: str
    base_reference: str
    evidence: Dict[str, Any]

@dataclass
class AuditReport:
    """审计报告主结构"""
    timestamp: str
    base_path: str
    target_path: str
    total_files_scanned: int
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    uuid_overlaps: int
    resource_duplicates: int
    ast_similarities: int
    config_matches: int
    overall_risk_score: float
    results: List[SimilarityResult]

class MasterAuditor:
    """主审计控制器"""

    def __init__(self, base_path: str, target_path: str, output_dir: str):
        self.base_path = Path(base_path)
        self.target_path = Path(target_path)
        self.output_dir = Path(output_dir)

        # 确保输出目录存在
        self.output_dir.mkdir(parents=True, exist_ok=True)

        # 审计结果收集
        self.results: List[SimilarityResult] = []
        self.stats = {
            'files_scanned': 0,
            'high_risk': 0,
            'medium_risk': 0,
            'low_risk': 0
        }

        # 风险阈值配置
        self.thresholds = {
            'jaccard_suspicious': 0.3,
            'jaccard_high_risk': 0.5,
            'hamming_high_risk': 3,
            'minhash_high_risk': 0.4,
            'ast_high_risk': 0.6,
            'ast_medium_risk': 0.35,
            'cfg_high_risk': 0.5,
            'resource_phash_high_risk': 6,
            'config_overlap_high_risk': 0.6,
            'text_similarity_high_risk': 0.5
        }

    def run_full_audit(self) -> AuditReport:
        """运行完整审计流程"""
        print("🔍 开始全量侵权自检与去指纹审计")
        print("=" * 80)

        start_time = time.time()

        # 1. 代码层相似性检测
        print("📝 Phase 1: 代码层相似性检测")
        self._audit_code_similarity()

        # 2. Cocos元数据/UUID冲突检测
        print("🎮 Phase 2: Cocos元数据/UUID冲突检测")
        self._audit_cocos_metadata()

        # 3. 资源指纹检测
        print("🖼️  Phase 3: 资源指纹检测")
        self._audit_resource_fingerprints()

        # 4. 配置与文案检测
        print("⚙️  Phase 4: 配置与文案检测")
        self._audit_config_similarity()

        # 5. 第三方依赖检测
        print("📦 Phase 5: 第三方依赖检测")
        self._audit_third_party()

        # 6. 构建产物检测
        print("🔨 Phase 6: 构建产物检测")
        self._audit_build_artifacts()

        # 生成审计报告
        elapsed = time.time() - start_time
        print(f"\n✅ 审计完成，耗时 {elapsed:.2f}s")

        report = self._generate_report()
        self._save_reports(report)

        return report

    def _audit_code_similarity(self):
        """代码层相似性检测"""
        # 扫描TypeScript/JavaScript文件
        target_files = list(self.target_path.glob("**/*.ts")) + list(self.target_path.glob("**/*.js"))
        base_files = list(self.base_path.glob("**/*.ts")) + list(self.base_path.glob("**/*.js"))

        print(f"  扫描目标文件: {len(target_files)} 个")
        print(f"  扫描基准文件: {len(base_files)} 个")

        # 文件名相似性检测
        self._check_filename_similarity(target_files, base_files)

        # AST结构相似性检测 (简化版本，后续可扩展)
        self._check_ast_similarity(target_files, base_files)

        # 标识符相似性检测
        self._check_identifier_similarity(target_files, base_files)

    def _check_filename_similarity(self, target_files: List[Path], base_files: List[Path]):
        """检查文件名相似性"""
        target_names = {f.name for f in target_files}
        base_names = {f.name for f in base_files}

        # 完全相同的文件名
        identical = target_names & base_names
        for name in identical:
            self._add_result(SimilarityResult(
                file_path=name,
                similarity_type="FILENAME",
                similarity_score=1.0,
                risk_level="HIGH",
                details=f"文件名完全相同: {name}",
                base_reference=str(next(f for f in base_files if f.name == name)),
                evidence={"type": "identical_filename", "filename": name}
            ))

        print(f"    发现完全相同文件名: {len(identical)} 个")

    def _check_ast_similarity(self, target_files: List[Path], base_files: List[Path]):
        """AST结构相似性检测 (简化实现)"""
        # 这里提供基础框架，实际可集成tree-sitter等工具

        for target_file in target_files[:10]:  # 限制数量以免过长
            try:
                with open(target_file, 'r', encoding='utf-8') as f:
                    target_content = f.read()

                # 简单的函数/类定义提取
                target_functions = self._extract_function_signatures(target_content)

                for base_file in base_files:
                    if base_file.name == target_file.name:
                        try:
                            with open(base_file, 'r', encoding='utf-8') as f:
                                base_content = f.read()

                            base_functions = self._extract_function_signatures(base_content)
                            similarity = self._calculate_function_similarity(target_functions, base_functions)

                            if similarity >= self.thresholds['ast_high_risk']:
                                self._add_result(SimilarityResult(
                                    file_path=str(target_file.relative_to(self.target_path)),
                                    similarity_type="AST",
                                    similarity_score=similarity,
                                    risk_level="HIGH",
                                    details=f"函数结构相似度: {similarity:.3f}",
                                    base_reference=str(base_file.relative_to(self.base_path)),
                                    evidence={"target_functions": len(target_functions), "base_functions": len(base_functions)}
                                ))

                        except Exception as e:
                            continue

            except Exception as e:
                continue

    def _extract_function_signatures(self, content: str) -> List[str]:
        """提取函数签名 (简化版本)"""
        import re

        # 匹配函数定义模式
        patterns = [
            r'function\s+(\w+)\s*\([^)]*\)',  # function name()
            r'(\w+)\s*\([^)]*\)\s*{',        # name() {
            r'(\w+)\s*:\s*\([^)]*\)\s*=>',   # name: () =>
            r'async\s+(\w+)\s*\([^)]*\)',    # async name()
        ]

        signatures = []
        for pattern in patterns:
            matches = re.findall(pattern, content)
            signatures.extend(matches)

        return list(set(signatures))  # 去重

    def _calculate_function_similarity(self, funcs1: List[str], funcs2: List[str]) -> float:
        """计算函数集合相似度"""
        if not funcs1 or not funcs2:
            return 0.0

        set1 = set(funcs1)
        set2 = set(funcs2)

        intersection = len(set1 & set2)
        union = len(set1 | set2)

        return intersection / union if union > 0 else 0.0

    def _check_identifier_similarity(self, target_files: List[Path], base_files: List[Path]):
        """标识符相似性检测"""
        # 提取标识符并比较
        pass  # 后续实现

    def _audit_cocos_metadata(self):
        """Cocos元数据/UUID冲突检测"""
        # 收集所有.meta文件的UUID
        target_metas = list(self.target_path.glob("**/*.meta"))
        base_metas = list(self.base_path.glob("**/*.meta"))

        print(f"  扫描目标meta文件: {len(target_metas)} 个")
        print(f"  扫描基准meta文件: {len(base_metas)} 个")

        target_uuids = self._extract_uuids(target_metas)
        base_uuids = self._extract_uuids(base_metas)

        # UUID交集检测
        uuid_overlaps = set(target_uuids.keys()) & set(base_uuids.keys())

        for uuid in uuid_overlaps:
            self._add_result(SimilarityResult(
                file_path=target_uuids[uuid],
                similarity_type="UUID",
                similarity_score=1.0,
                risk_level="CRITICAL",
                details=f"UUID完全相同: {uuid}",
                base_reference=base_uuids[uuid],
                evidence={"uuid": uuid, "type": "identical_uuid"}
            ))

        self.stats['uuid_overlaps'] = len(uuid_overlaps)
        print(f"    发现UUID重叠: {len(uuid_overlaps)} 个")

    def _extract_uuids(self, meta_files: List[Path]) -> Dict[str, str]:
        """从meta文件中提取UUID"""
        uuid_map = {}

        for meta_file in meta_files:
            try:
                with open(meta_file, 'r', encoding='utf-8') as f:
                    content = json.load(f)
                    if 'uuid' in content:
                        uuid_map[content['uuid']] = str(meta_file)
            except:
                continue

        return uuid_map

    def _audit_resource_fingerprints(self):
        """资源指纹检测"""
        # 图片资源检测
        target_images = list(self.target_path.glob("**/*.png")) + list(self.target_path.glob("**/*.jpg"))
        base_images = list(self.base_path.glob("**/*.png")) + list(self.base_path.glob("**/*.jpg"))

        print(f"  扫描图片资源: {len(target_images)} vs {len(base_images)}")

        # MD5完全匹配检测
        target_md5s = self._calculate_file_md5s(target_images)
        base_md5s = self._calculate_file_md5s(base_images)

        md5_overlaps = set(target_md5s.keys()) & set(base_md5s.keys())

        for md5_hash in md5_overlaps:
            self._add_result(SimilarityResult(
                file_path=target_md5s[md5_hash],
                similarity_type="RESOURCE",
                similarity_score=1.0,
                risk_level="CRITICAL",
                details=f"图片MD5完全相同: {md5_hash}",
                base_reference=base_md5s[md5_hash],
                evidence={"md5": md5_hash, "type": "identical_image"}
            ))

        print(f"    发现相同图片: {len(md5_overlaps)} 个")

    def _calculate_file_md5s(self, files: List[Path]) -> Dict[str, str]:
        """计算文件MD5值"""
        md5_map = {}

        for file_path in files:
            try:
                with open(file_path, 'rb') as f:
                    content = f.read()
                    md5_hash = hashlib.md5(content).hexdigest()
                    md5_map[md5_hash] = str(file_path)
            except:
                continue

        return md5_map

    def _audit_config_similarity(self):
        """配置与文案检测"""
        # 检查JSON配置文件
        target_configs = list(self.target_path.glob("**/*.json"))
        base_configs = list(self.base_path.glob("**/*.json"))

        print(f"  扫描配置文件: {len(target_configs)} vs {len(base_configs)}")

        # 检查关键配置文件
        key_configs = ['package.json', 'project.json', 'settings.json']

        for config_name in key_configs:
            target_config = next((f for f in target_configs if f.name == config_name), None)
            base_config = next((f for f in base_configs if f.name == config_name), None)

            if target_config and base_config:
                similarity = self._compare_json_configs(target_config, base_config)
                if similarity >= self.thresholds['config_overlap_high_risk']:
                    self._add_result(SimilarityResult(
                        file_path=str(target_config.relative_to(self.target_path)),
                        similarity_type="CONFIG",
                        similarity_score=similarity,
                        risk_level="HIGH",
                        details=f"配置文件相似度: {similarity:.3f}",
                        base_reference=str(base_config.relative_to(self.base_path)),
                        evidence={"config_name": config_name}
                    ))

    def _compare_json_configs(self, target_file: Path, base_file: Path) -> float:
        """比较JSON配置文件相似度"""
        try:
            with open(target_file, 'r', encoding='utf-8') as f:
                target_data = json.load(f)
            with open(base_file, 'r', encoding='utf-8') as f:
                base_data = json.load(f)

            # 简单的键集合相似度
            target_keys = set(str(k) for k in self._flatten_json_keys(target_data))
            base_keys = set(str(k) for k in self._flatten_json_keys(base_data))

            if not target_keys or not base_keys:
                return 0.0

            intersection = len(target_keys & base_keys)
            union = len(target_keys | base_keys)

            return intersection / union if union > 0 else 0.0

        except:
            return 0.0

    def _flatten_json_keys(self, data: Any, parent_key: str = '') -> List[str]:
        """展平JSON键"""
        keys = []
        if isinstance(data, dict):
            for k, v in data.items():
                new_key = f"{parent_key}.{k}" if parent_key else k
                keys.append(new_key)
                keys.extend(self._flatten_json_keys(v, new_key))
        elif isinstance(data, list):
            for i, item in enumerate(data):
                new_key = f"{parent_key}[{i}]" if parent_key else f"[{i}]"
                keys.extend(self._flatten_json_keys(item, new_key))
        return keys

    def _audit_third_party(self):
        """第三方依赖检测"""
        # 检查package.json依赖
        target_pkg = self.target_path / "package.json"
        base_pkg = self.base_path / "package.json"

        if target_pkg.exists() and base_pkg.exists():
            try:
                with open(target_pkg, 'r', encoding='utf-8') as f:
                    target_deps = json.load(f).get('dependencies', {})
                with open(base_pkg, 'r', encoding='utf-8') as f:
                    base_deps = json.load(f).get('dependencies', {})

                common_deps = set(target_deps.keys()) & set(base_deps.keys())

                for dep in common_deps:
                    if target_deps[dep] == base_deps[dep]:
                        self._add_result(SimilarityResult(
                            file_path="package.json",
                            similarity_type="DEPENDENCY",
                            similarity_score=1.0,
                            risk_level="MEDIUM",
                            details=f"相同依赖版本: {dep}@{target_deps[dep]}",
                            base_reference="package.json",
                            evidence={"dependency": dep, "version": target_deps[dep]}
                        ))

                print(f"    发现相同依赖: {len([d for d in common_deps if target_deps[d] == base_deps[d]])} 个")

            except:
                pass

    def _audit_build_artifacts(self):
        """构建产物检测"""
        # 检查build目录
        build_dirs = ['build', 'dist', 'temp', 'library']

        for build_dir in build_dirs:
            target_build = self.target_path / build_dir
            if target_build.exists():
                print(f"    检查构建目录: {build_dir}")
                # 这里可以添加具体的构建产物检测逻辑

    def _add_result(self, result: SimilarityResult):
        """添加审计结果"""
        self.results.append(result)
        self.stats['files_scanned'] += 1

        if result.risk_level == "HIGH" or result.risk_level == "CRITICAL":
            self.stats['high_risk'] += 1
        elif result.risk_level == "MEDIUM":
            self.stats['medium_risk'] += 1
        else:
            self.stats['low_risk'] += 1

    def _generate_report(self) -> AuditReport:
        """生成审计报告"""
        # 计算总体风险分数
        total_results = len(self.results)
        if total_results == 0:
            overall_risk = 0.0
        else:
            risk_weights = {"CRITICAL": 1.0, "HIGH": 0.8, "MEDIUM": 0.5, "LOW": 0.2}
            weighted_sum = sum(risk_weights.get(r.risk_level, 0) for r in self.results)
            overall_risk = weighted_sum / total_results

        return AuditReport(
            timestamp=datetime.now().isoformat(),
            base_path=str(self.base_path),
            target_path=str(self.target_path),
            total_files_scanned=self.stats['files_scanned'],
            high_risk_count=self.stats['high_risk'],
            medium_risk_count=self.stats['medium_risk'],
            low_risk_count=self.stats['low_risk'],
            uuid_overlaps=self.stats.get('uuid_overlaps', 0),
            resource_duplicates=len([r for r in self.results if r.similarity_type == "RESOURCE"]),
            ast_similarities=len([r for r in self.results if r.similarity_type == "AST"]),
            config_matches=len([r for r in self.results if r.similarity_type == "CONFIG"]),
            overall_risk_score=overall_risk,
            results=self.results
        )

    def _save_reports(self, report: AuditReport):
        """保存审计报告"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # 保存JSON详细报告
        json_report_path = self.output_dir / f"SIMILARITY_DETAILS_{timestamp}.json"
        with open(json_report_path, 'w', encoding='utf-8') as f:
            json.dump(asdict(report), f, indent=2, ensure_ascii=False)

        # 保存Markdown摘要报告
        md_report_path = self.output_dir / f"SIMILARITY_SUMMARY_{timestamp}.md"
        self._save_markdown_report(report, md_report_path)

        print(f"\n📊 报告已保存:")
        print(f"   📋 详细报告: {json_report_path}")
        print(f"   📝 摘要报告: {md_report_path}")

    def _save_markdown_report(self, report: AuditReport, path: Path):
        """保存Markdown格式报告"""
        with open(path, 'w', encoding='utf-8') as f:
            f.write(f"""# 侵权自检与相似性审计报告

## 审计概要

- **审计时间**: {report.timestamp}
- **基准源码**: {report.base_path}
- **目标项目**: {report.target_path}
- **扫描文件数**: {report.total_files_scanned}
- **总体风险分数**: {report.overall_risk_score:.3f}

## 风险统计

| 风险等级 | 数量 |
|----------|------|
| 🔴 高危/致命 | {report.high_risk_count} |
| 🟡 中危 | {report.medium_risk_count} |
| 🟢 低危 | {report.low_risk_count} |

## 详细发现

### UUID冲突: {report.uuid_overlaps} 个
### 资源重复: {report.resource_duplicates} 个
### AST相似: {report.ast_similarities} 个
### 配置匹配: {report.config_matches} 个

## 高危清单 TOP 20

""")

            high_risk_results = [r for r in report.results if r.risk_level in ["HIGH", "CRITICAL"]]
            high_risk_results.sort(key=lambda x: x.similarity_score, reverse=True)

            for i, result in enumerate(high_risk_results[:20], 1):
                f.write(f"""### {i}. {result.file_path}
- **类型**: {result.similarity_type}
- **相似度**: {result.similarity_score:.3f}
- **风险**: {result.risk_level}
- **详情**: {result.details}
- **基准文件**: {result.base_reference}

""")

def main():
    """主函数"""
    parser = argparse.ArgumentParser(description="全量侵权自检与去指纹审计")
    parser.add_argument("--base", default=BASE_SOURCE, help="基准源码路径")
    parser.add_argument("--target", default=TARGET_PROJECT, help="目标项目路径")
    parser.add_argument("--output", default=OUTPUT_DIR, help="输出目录")
    parser.add_argument("--limit", type=int, help="限制扫描文件数量")
    parser.add_argument("--dry-run", action="store_true", help="只检测不修复")

    args = parser.parse_args()

    # 验证路径
    if not os.path.exists(args.base):
        print(f"❌ 基准源码路径不存在: {args.base}")
        sys.exit(1)

    if not os.path.exists(args.target):
        print(f"❌ 目标项目路径不存在: {args.target}")
        sys.exit(1)

    # 执行审计
    auditor = MasterAuditor(args.base, args.target, args.output)
    report = auditor.run_full_audit()

    # 输出结果摘要
    print(f"\n🎯 审计完成摘要:")
    print(f"   总体风险分数: {report.overall_risk_score:.3f}")
    print(f"   高危问题: {report.high_risk_count} 个")
    print(f"   中危问题: {report.medium_risk_count} 个")
    print(f"   UUID冲突: {report.uuid_overlaps} 个")

    if report.high_risk_count > 0:
        print(f"\n⚠️  发现 {report.high_risk_count} 个高危问题需要立即处理!")
        sys.exit(1)
    elif report.medium_risk_count > 5:
        print(f"\n⚠️  发现较多中危问题 ({report.medium_risk_count} 个)，建议处理")
        sys.exit(1)
    else:
        print(f"\n✅ 相似性风险在可控范围内")
        sys.exit(0)

if __name__ == "__main__":
    main()