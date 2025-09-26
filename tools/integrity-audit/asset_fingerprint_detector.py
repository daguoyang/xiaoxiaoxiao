#!/usr/bin/env python3
"""
资源指纹检测工具
Asset Fingerprint Detection Tool

检测图片、音频、字体等资源的相似性和重复性
"""

import os
import hashlib
import json
from pathlib import Path
from typing import Dict, List, Tuple, Set, Optional, Any
from datetime import datetime
from dataclasses import dataclass
import subprocess

@dataclass
class AssetFingerprint:
    """资源指纹信息"""
    file_path: str
    file_size: int
    md5_hash: str
    sha256_hash: str
    file_type: str
    dimensions: Optional[Tuple[int, int]] = None
    perceptual_hash: Optional[str] = None
    duration: Optional[float] = None
    format_info: Optional[Dict] = None

@dataclass
class SimilarityMatch:
    """相似性匹配结果"""
    target_file: str
    base_file: str
    similarity_type: str  # IDENTICAL/MD5_MATCH/PERCEPTUAL_SIMILAR/SIZE_SIMILAR
    similarity_score: float
    risk_level: str  # CRITICAL/HIGH/MEDIUM/LOW
    details: str
    evidence: Dict[str, Any]

class AssetFingerprintDetector:
    """资源指纹检测器"""

    def __init__(self, base_path: str, target_path: str):
        self.base_path = Path(base_path)
        self.target_path = Path(target_path)

        # 支持的资源类型
        self.image_extensions = {'.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.tga'}
        self.audio_extensions = {'.mp3', '.wav', '.ogg', '.m4a', '.aac'}
        self.font_extensions = {'.ttf', '.otf', '.woff', '.woff2', '.fnt'}

        # 检测结果
        self.matches: List[SimilarityMatch] = []

    def detect_asset_similarities(self) -> Dict[str, Any]:
        """检测资源相似性"""
        print("🔍 开始资源指纹检测...")

        # 收集基准项目资源指纹
        print("   收集基准项目资源...")
        base_fingerprints = self._collect_asset_fingerprints(self.base_path)
        print(f"   基准资源数量: {len(base_fingerprints)}")

        # 收集目标项目资源指纹
        print("   收集目标项目资源...")
        target_fingerprints = self._collect_asset_fingerprints(self.target_path)
        print(f"   目标资源数量: {len(target_fingerprints)}")

        # 执行相似性比较
        print("   执行相似性比较...")
        self._compare_fingerprints(base_fingerprints, target_fingerprints)

        # 统计结果
        critical_matches = len([m for m in self.matches if m.risk_level == 'CRITICAL'])
        high_matches = len([m for m in self.matches if m.risk_level == 'HIGH'])
        medium_matches = len([m for m in self.matches if m.risk_level == 'MEDIUM'])

        print(f"   发现匹配: {len(self.matches)} 个")
        print(f"   致命: {critical_matches}, 高危: {high_matches}, 中危: {medium_matches}")

        return {
            'total_matches': len(self.matches),
            'critical_matches': critical_matches,
            'high_matches': high_matches,
            'medium_matches': medium_matches,
            'base_assets_count': len(base_fingerprints),
            'target_assets_count': len(target_fingerprints),
            'matches': [self._match_to_dict(m) for m in self.matches],
            'timestamp': datetime.now().isoformat()
        }

    def _collect_asset_fingerprints(self, root_path: Path) -> List[AssetFingerprint]:
        """收集资源指纹"""
        fingerprints = []

        # 遍历所有支持的资源文件
        all_extensions = self.image_extensions | self.audio_extensions | self.font_extensions

        for ext in all_extensions:
            for file_path in root_path.glob(f"**/*{ext}"):
                try:
                    fingerprint = self._generate_fingerprint(file_path, root_path)
                    if fingerprint:
                        fingerprints.append(fingerprint)
                except Exception as e:
                    print(f"     警告: 无法处理 {file_path}: {e}")
                    continue

        return fingerprints

    def _generate_fingerprint(self, file_path: Path, root_path: Path) -> Optional[AssetFingerprint]:
        """生成单个资源的指纹"""
        try:
            # 基础信息
            file_size = file_path.stat().st_size
            relative_path = str(file_path.relative_to(root_path))

            # 计算哈希
            with open(file_path, 'rb') as f:
                content = f.read()
                md5_hash = hashlib.md5(content).hexdigest()
                sha256_hash = hashlib.sha256(content).hexdigest()

            # 确定文件类型
            file_type = self._determine_file_type(file_path.suffix.lower())

            fingerprint = AssetFingerprint(
                file_path=relative_path,
                file_size=file_size,
                md5_hash=md5_hash,
                sha256_hash=sha256_hash,
                file_type=file_type
            )

            # 根据文件类型添加特定信息
            if file_type == 'image':
                self._add_image_info(fingerprint, file_path)
            elif file_type == 'audio':
                self._add_audio_info(fingerprint, file_path)

            return fingerprint

        except Exception as e:
            return None

    def _determine_file_type(self, extension: str) -> str:
        """确定文件类型"""
        if extension in self.image_extensions:
            return 'image'
        elif extension in self.audio_extensions:
            return 'audio'
        elif extension in self.font_extensions:
            return 'font'
        else:
            return 'unknown'

    def _add_image_info(self, fingerprint: AssetFingerprint, file_path: Path):
        """添加图片特定信息"""
        try:
            # 尝试使用PIL获取图片信息
            try:
                from PIL import Image
                with Image.open(file_path) as img:
                    fingerprint.dimensions = (img.width, img.height)
                    fingerprint.format_info = {
                        'format': img.format,
                        'mode': img.mode
                    }

                    # 计算感知哈希 (简化版本)
                    fingerprint.perceptual_hash = self._calculate_perceptual_hash(img)

            except ImportError:
                # 如果没有PIL，使用基础方法
                print("     提示: 安装Pillow库以获得更好的图片分析能力")
                pass

        except Exception as e:
            pass

    def _calculate_perceptual_hash(self, image) -> str:
        """计算感知哈希 (简化实现)"""
        try:
            # 简化的感知哈希算法
            # 1. 缩放到8x8
            small = image.resize((8, 8)).convert('L')

            # 2. 计算平均像素值
            pixels = list(small.getdata())
            avg = sum(pixels) / len(pixels)

            # 3. 生成哈希
            hash_bits = []
            for pixel in pixels:
                hash_bits.append('1' if pixel >= avg else '0')

            return ''.join(hash_bits)

        except Exception:
            return None

    def _add_audio_info(self, fingerprint: AssetFingerprint, file_path: Path):
        """添加音频特定信息"""
        try:
            # 可以集成librosa或其他音频库来获取更详细信息
            # 这里提供基础框架
            pass
        except Exception as e:
            pass

    def _compare_fingerprints(self, base_fingerprints: List[AssetFingerprint], target_fingerprints: List[AssetFingerprint]):
        """比较指纹相似性"""
        # 创建哈希索引以加速查找
        base_md5_index = {fp.md5_hash: fp for fp in base_fingerprints}
        base_sha256_index = {fp.sha256_hash: fp for fp in base_fingerprints}

        for target_fp in target_fingerprints:
            # 1. MD5完全匹配 (最高优先级)
            if target_fp.md5_hash in base_md5_index:
                base_fp = base_md5_index[target_fp.md5_hash]
                self.matches.append(SimilarityMatch(
                    target_file=target_fp.file_path,
                    base_file=base_fp.file_path,
                    similarity_type="IDENTICAL",
                    similarity_score=1.0,
                    risk_level="CRITICAL",
                    details=f"文件完全相同 (MD5: {target_fp.md5_hash[:8]}...)",
                    evidence={
                        "md5_match": True,
                        "file_size": target_fp.file_size,
                        "file_type": target_fp.file_type
                    }
                ))
                continue

            # 2. SHA256完全匹配
            if target_fp.sha256_hash in base_sha256_index:
                base_fp = base_sha256_index[target_fp.sha256_hash]
                self.matches.append(SimilarityMatch(
                    target_file=target_fp.file_path,
                    base_file=base_fp.file_path,
                    similarity_type="IDENTICAL",
                    similarity_score=1.0,
                    risk_level="CRITICAL",
                    details=f"文件完全相同 (SHA256)",
                    evidence={
                        "sha256_match": True,
                        "file_size": target_fp.file_size,
                        "file_type": target_fp.file_type
                    }
                ))
                continue

            # 3. 感知哈希相似性 (仅图片)
            if target_fp.file_type == 'image' and target_fp.perceptual_hash:
                for base_fp in base_fingerprints:
                    if (base_fp.file_type == 'image' and
                        base_fp.perceptual_hash and
                        target_fp.file_path != base_fp.file_path):

                        hamming_distance = self._calculate_hamming_distance(
                            target_fp.perceptual_hash, base_fp.perceptual_hash
                        )

                        if hamming_distance <= 6:  # 相似阈值
                            similarity_score = 1.0 - (hamming_distance / 64.0)
                            risk_level = "HIGH" if hamming_distance <= 3 else "MEDIUM"

                            self.matches.append(SimilarityMatch(
                                target_file=target_fp.file_path,
                                base_file=base_fp.file_path,
                                similarity_type="PERCEPTUAL_SIMILAR",
                                similarity_score=similarity_score,
                                risk_level=risk_level,
                                details=f"感知相似 (汉明距离: {hamming_distance})",
                                evidence={
                                    "hamming_distance": hamming_distance,
                                    "target_dimensions": target_fp.dimensions,
                                    "base_dimensions": base_fp.dimensions
                                }
                            ))
                            break

            # 4. 尺寸和类型相似性检查
            self._check_size_similarity(target_fp, base_fingerprints)

    def _calculate_hamming_distance(self, hash1: str, hash2: str) -> int:
        """计算汉明距离"""
        if len(hash1) != len(hash2):
            return float('inf')

        return sum(c1 != c2 for c1, c2 in zip(hash1, hash2))

    def _check_size_similarity(self, target_fp: AssetFingerprint, base_fingerprints: List[AssetFingerprint]):
        """检查尺寸相似性"""
        for base_fp in base_fingerprints:
            if (target_fp.file_type == base_fp.file_type and
                target_fp.file_size == base_fp.file_size and
                target_fp.md5_hash != base_fp.md5_hash):

                # 相同大小但不同内容，可能是轻微修改
                self.matches.append(SimilarityMatch(
                    target_file=target_fp.file_path,
                    base_file=base_fp.file_path,
                    similarity_type="SIZE_SIMILAR",
                    similarity_score=0.7,
                    risk_level="MEDIUM",
                    details=f"相同文件大小但内容不同 ({target_fp.file_size} bytes)",
                    evidence={
                        "same_size": True,
                        "file_size": target_fp.file_size,
                        "file_type": target_fp.file_type
                    }
                ))
                break

    def _match_to_dict(self, match: SimilarityMatch) -> Dict:
        """将匹配结果转为字典"""
        return {
            'target_file': match.target_file,
            'base_file': match.base_file,
            'similarity_type': match.similarity_type,
            'similarity_score': match.similarity_score,
            'risk_level': match.risk_level,
            'details': match.details,
            'evidence': match.evidence
        }

    def save_fingerprint_report(self, results: Dict[str, Any], output_dir: Path):
        """保存指纹检测报告"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # JSON详细报告
        json_path = output_dir / f"ASSET_FINGERPRINTS_{timestamp}.json"
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)

        # Markdown摘要报告
        md_path = output_dir / f"ASSET_FINGERPRINTS_{timestamp}.md"
        with open(md_path, 'w', encoding='utf-8') as f:
            f.write(f"""# 资源指纹检测报告

## 概要统计

- **检测时间**: {results['timestamp']}
- **基准资源数**: {results['base_assets_count']}
- **目标资源数**: {results['target_assets_count']}
- **总匹配数**: {results['total_matches']}

## 风险分布

| 风险等级 | 数量 |
|----------|------|
| 🔴 致命 | {results['critical_matches']} |
| 🟡 高危 | {results['high_matches']} |
| 🔵 中危 | {results['medium_matches']} |

## 匹配详情

""")

            for i, match in enumerate(results['matches'][:30], 1):  # 显示前30个
                risk_emoji = {'CRITICAL': '🔴', 'HIGH': '🟡', 'MEDIUM': '🔵', 'LOW': '🟢'}[match['risk_level']]
                f.write(f"""### {i}. {risk_emoji} {match['target_file']}

- **相似类型**: {match['similarity_type']}
- **相似度**: {match['similarity_score']:.3f}
- **风险级别**: {match['risk_level']}
- **详情**: {match['details']}
- **基准文件**: {match['base_file']}

""")

        print(f"📊 资源指纹报告已保存:")
        print(f"   📋 详细报告: {json_path}")
        print(f"   📝 摘要报告: {md_path}")

def main():
    """主函数"""
    import argparse

    parser = argparse.ArgumentParser(description="资源指纹检测")
    parser.add_argument("--base", required=True, help="基准源码路径")
    parser.add_argument("--target", required=True, help="目标项目路径")
    parser.add_argument("--output", default="out", help="输出目录")
    parser.add_argument("--types", nargs='+',
                       choices=['image', 'audio', 'font'],
                       default=['image', 'audio', 'font'],
                       help="要检测的资源类型")

    args = parser.parse_args()

    # 初始化检测器
    detector = AssetFingerprintDetector(args.base, args.target)

    # 根据参数调整检测范围
    if 'image' not in args.types:
        detector.image_extensions.clear()
    if 'audio' not in args.types:
        detector.audio_extensions.clear()
    if 'font' not in args.types:
        detector.font_extensions.clear()

    # 执行检测
    results = detector.detect_asset_similarities()

    # 保存报告
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)
    detector.save_fingerprint_report(results, output_dir)

    # 退出状态
    if results['critical_matches'] > 0:
        print(f"\n🔴 发现 {results['critical_matches']} 个致命资源重复!")
        exit(1)
    elif results['high_matches'] > 5:
        print(f"\n🟡 发现较多高危资源相似 ({results['high_matches']} 个)")
        exit(1)
    else:
        print(f"\n✅ 资源指纹风险在可控范围内")
        exit(0)

if __name__ == "__main__":
    main()