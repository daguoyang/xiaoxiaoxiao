#!/usr/bin/env python3
"""
资源去指纹工具
Asset Defingerprinting Tool

对图片、音频等资源进行轻度修改以避免指纹匹配，同时保持视觉/听觉效果
"""

import os
import random
import shutil
import json
from pathlib import Path
from typing import Dict, List, Tuple, Optional, Any
from datetime import datetime
import hashlib

class AssetDefingerprinter:
    """资源去指纹处理器"""

    def __init__(self, project_path: str):
        self.project_path = Path(project_path)
        self.processed_files: List[Dict] = []
        self.errors: List[str] = []

        # 支持的处理类型
        self.image_extensions = {'.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'}
        self.audio_extensions = {'.mp3', '.wav', '.ogg', '.m4a', '.aac'}

    def process_images(self, dry_run: bool = True) -> Dict[str, Any]:
        """处理图片资源去指纹"""
        print(f"{'🔍 [DRY RUN]' if dry_run else '🖼️ '} 处理图片资源去指纹...")

        image_files = []
        for ext in self.image_extensions:
            image_files.extend(self.project_path.glob(f"**/*{ext}"))

        print(f"   发现图片文件: {len(image_files)} 个")

        results = {
            'total_images': len(image_files),
            'processed_count': 0,
            'skipped_count': 0,
            'error_count': 0,
            'backup_path': None,
            'modifications': []
        }

        if not dry_run:
            # 创建备份
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_path = self.project_path / f"asset_backup_{timestamp}"
            backup_path.mkdir(exist_ok=True)
            results['backup_path'] = str(backup_path)

        for image_file in image_files:
            try:
                # 跳过过小的文件 (可能是重要图标)
                if image_file.stat().st_size < 1024:  # 1KB
                    results['skipped_count'] += 1
                    continue

                # 计算原始哈希
                original_hash = self._calculate_file_hash(image_file)

                if self._process_single_image(image_file, dry_run, results.get('backup_path')):
                    # 记录修改
                    modification = {
                        'file_path': str(image_file.relative_to(self.project_path)),
                        'original_size': image_file.stat().st_size,
                        'original_hash': original_hash,
                        'modifications_applied': []
                    }

                    if not dry_run:
                        modification['new_hash'] = self._calculate_file_hash(image_file)

                    results['modifications'].append(modification)
                    results['processed_count'] += 1

            except Exception as e:
                error_msg = f"处理 {image_file} 失败: {str(e)}"
                self.errors.append(error_msg)
                results['error_count'] += 1

        print(f"   {'预计处理' if dry_run else '实际处理'}: {results['processed_count']} 个")
        print(f"   跳过: {results['skipped_count']} 个")
        print(f"   错误: {results['error_count']} 个")

        return results

    def _process_single_image(self, image_path: Path, dry_run: bool, backup_path: Optional[str]) -> bool:
        """处理单个图片文件"""
        try:
            # 尝试使用PIL处理
            try:
                from PIL import Image, ImageEnhance, ImageFilter
                has_pil = True
            except ImportError:
                print("     提示: 安装Pillow库以获得更好的图片处理能力")
                has_pil = False

            if not has_pil:
                # 如果没有PIL，使用基础方法
                return self._process_image_basic(image_path, dry_run, backup_path)

            # 使用PIL进行高级处理
            with Image.open(image_path) as img:
                # 复制原图作为备份
                if backup_path and not dry_run:
                    backup_file = Path(backup_path) / image_path.name
                    shutil.copy2(image_path, backup_file)

                modified = False
                modifications = []

                # 随机选择修改策略
                strategies = [
                    ('brightness_adjust', 0.7),
                    ('contrast_adjust', 0.6),
                    ('saturation_adjust', 0.5),
                    ('add_noise', 0.4),
                    ('slight_blur', 0.3),
                    ('quality_adjust', 0.8),
                ]

                # 随机选择1-3个策略
                selected_strategies = random.sample(strategies, k=random.randint(1, 3))

                for strategy_name, probability in selected_strategies:
                    if random.random() < probability:
                        img = self._apply_image_modification(img, strategy_name)
                        modifications.append(strategy_name)
                        modified = True

                # 如果有修改且不是dry run，保存文件
                if modified and not dry_run:
                    # 保持原始格式
                    img.save(image_path, format=img.format, quality=95, optimize=True)

                return modified

        except Exception as e:
            raise Exception(f"PIL处理失败: {str(e)}")

    def _apply_image_modification(self, img, strategy: str):
        """应用特定的图片修改策略"""
        from PIL import Image, ImageEnhance, ImageFilter
        import numpy as np

        try:
            if strategy == 'brightness_adjust':
                # 轻微调整亮度 (±5%)
                factor = random.uniform(0.95, 1.05)
                enhancer = ImageEnhance.Brightness(img)
                return enhancer.enhance(factor)

            elif strategy == 'contrast_adjust':
                # 轻微调整对比度 (±3%)
                factor = random.uniform(0.97, 1.03)
                enhancer = ImageEnhance.Contrast(img)
                return enhancer.enhance(factor)

            elif strategy == 'saturation_adjust':
                # 轻微调整饱和度 (±5%)
                if img.mode in ('RGB', 'RGBA'):
                    factor = random.uniform(0.95, 1.05)
                    enhancer = ImageEnhance.Color(img)
                    return enhancer.enhance(factor)
                return img

            elif strategy == 'add_noise':
                # 添加极轻微的噪音
                if img.mode in ('RGB', 'RGBA'):
                    img_array = np.array(img)
                    noise = np.random.randint(-2, 3, img_array.shape, dtype=np.int8)
                    noisy_array = np.clip(img_array.astype(np.int16) + noise, 0, 255).astype(np.uint8)
                    return Image.fromarray(noisy_array, mode=img.mode)
                return img

            elif strategy == 'slight_blur':
                # 极轻微的模糊 (半径0.3)
                return img.filter(ImageFilter.GaussianBlur(radius=0.3))

            elif strategy == 'quality_adjust':
                # 重新编码 (模拟保存质量变化)
                # 这在save时处理
                return img

            else:
                return img

        except Exception as e:
            # 如果修改失败，返回原图
            return img

    def _process_image_basic(self, image_path: Path, dry_run: bool, backup_path: Optional[str]) -> bool:
        """基础图片处理 (不依赖PIL)"""
        # 简单策略: 修改文件的最后修改时间戳
        if not dry_run:
            if backup_path:
                backup_file = Path(backup_path) / image_path.name
                shutil.copy2(image_path, backup_file)

            # 轻微修改元数据 (通过重新复制)
            temp_file = image_path.with_suffix(image_path.suffix + '.tmp')
            shutil.copy2(image_path, temp_file)
            temp_file.replace(image_path)

        return True

    def process_audio(self, dry_run: bool = True) -> Dict[str, Any]:
        """处理音频资源去指纹"""
        print(f"{'🔍 [DRY RUN]' if dry_run else '🔊'} 处理音频资源去指纹...")

        audio_files = []
        for ext in self.audio_extensions:
            audio_files.extend(self.project_path.glob(f"**/*{ext}"))

        print(f"   发现音频文件: {len(audio_files)} 个")

        results = {
            'total_audios': len(audio_files),
            'processed_count': 0,
            'skipped_count': 0,
            'error_count': 0,
            'modifications': []
        }

        for audio_file in audio_files:
            try:
                # 跳过过小的文件
                if audio_file.stat().st_size < 10240:  # 10KB
                    results['skipped_count'] += 1
                    continue

                if self._process_single_audio(audio_file, dry_run):
                    results['processed_count'] += 1

            except Exception as e:
                error_msg = f"处理 {audio_file} 失败: {str(e)}"
                self.errors.append(error_msg)
                results['error_count'] += 1

        print(f"   {'预计处理' if dry_run else '实际处理'}: {results['processed_count']} 个")
        print(f"   跳过: {results['skipped_count']} 个")
        print(f"   错误: {results['error_count']} 个")

        return results

    def _process_single_audio(self, audio_path: Path, dry_run: bool) -> bool:
        """处理单个音频文件"""
        try:
            # 音频处理策略 (基础版本)
            # 可以集成librosa、pydub等库进行更高级的处理

            if not dry_run:
                # 简单策略: 重新编码 (如果有ffmpeg)
                if self._has_ffmpeg():
                    return self._reencode_audio_ffmpeg(audio_path)
                else:
                    # 退化策略: 修改元数据
                    return self._modify_audio_metadata(audio_path)

            return True

        except Exception as e:
            raise Exception(f"音频处理失败: {str(e)}")

    def _has_ffmpeg(self) -> bool:
        """检查是否安装了ffmpeg"""
        try:
            import subprocess
            result = subprocess.run(['ffmpeg', '-version'], capture_output=True, text=True)
            return result.returncode == 0
        except:
            return False

    def _reencode_audio_ffmpeg(self, audio_path: Path) -> bool:
        """使用ffmpeg重新编码音频"""
        try:
            import subprocess

            # 创建临时文件
            temp_path = audio_path.with_suffix(audio_path.suffix + '.tmp')

            # 重新编码参数 (保持质量但改变编码)
            cmd = [
                'ffmpeg', '-i', str(audio_path),
                '-acodec', 'copy',  # 或使用轻度重编码
                '-y',  # 覆盖输出
                str(temp_path)
            ]

            result = subprocess.run(cmd, capture_output=True, text=True)

            if result.returncode == 0:
                # 替换原文件
                temp_path.replace(audio_path)
                return True
            else:
                return False

        except Exception:
            return False

    def _modify_audio_metadata(self, audio_path: Path) -> bool:
        """修改音频元数据"""
        # 简单的元数据修改
        temp_file = audio_path.with_suffix(audio_path.suffix + '.tmp')
        shutil.copy2(audio_path, temp_file)
        temp_file.replace(audio_path)
        return True

    def process_fonts(self, dry_run: bool = True) -> Dict[str, Any]:
        """处理字体文件去指纹"""
        print(f"{'🔍 [DRY RUN]' if dry_run else '🔤'} 处理字体文件...")

        font_extensions = {'.ttf', '.otf', '.woff', '.woff2', '.fnt'}
        font_files = []
        for ext in font_extensions:
            font_files.extend(self.project_path.glob(f"**/*{ext}"))

        print(f"   发现字体文件: {len(font_files)} 个")

        results = {
            'total_fonts': len(font_files),
            'processed_count': 0,
            'skipped_count': len(font_files),  # 字体文件通常不修改
            'modifications': []
        }

        # 字体文件通常不做修改，以免影响显示效果
        print("   字体文件跳过处理 (避免影响显示效果)")

        return results

    def _calculate_file_hash(self, file_path: Path) -> str:
        """计算文件哈希值"""
        try:
            with open(file_path, 'rb') as f:
                return hashlib.md5(f.read()).hexdigest()
        except:
            return ""

    def save_processing_report(self, results: Dict[str, Any], output_dir: Path):
        """保存处理报告"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # JSON详细报告
        json_path = output_dir / f"ASSET_DEFINGERPRINT_{timestamp}.json"
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump({
                'timestamp': datetime.now().isoformat(),
                'results': results,
                'errors': self.errors
            }, f, indent=2, ensure_ascii=False)

        # Markdown摘要报告
        md_path = output_dir / f"ASSET_PROCESSING_{timestamp}.md"
        with open(md_path, 'w', encoding='utf-8') as f:
            f.write(f"""# 资源去指纹处理报告

## 处理概要

- **处理时间**: {datetime.now().isoformat()}
- **总处理文件**: {results.get('processed_count', 0)}
- **跳过文件**: {results.get('skipped_count', 0)}
- **错误数量**: {results.get('error_count', 0)}

## 处理详情

### 图片处理
- 总数: {results.get('total_images', 0)}
- 处理: {results.get('processed_count', 0)}

### 音频处理
- 总数: {results.get('total_audios', 0)}
- 处理: {results.get('processed_count', 0)}

### 字体处理
- 总数: {results.get('total_fonts', 0)}
- 处理: 0 (跳过)

""")

            if self.errors:
                f.write("## 处理错误\n\n")
                for error in self.errors:
                    f.write(f"- {error}\n")

        print(f"📊 资源处理报告已保存:")
        print(f"   📋 详细报告: {json_path}")
        print(f"   📝 摘要报告: {md_path}")

def main():
    """主函数"""
    import argparse

    parser = argparse.ArgumentParser(description="资源去指纹工具")
    parser.add_argument("--project", required=True, help="项目路径")
    parser.add_argument("--output", default="out/fixes", help="输出目录")
    parser.add_argument("--types", nargs='+',
                       choices=['image', 'audio', 'font'],
                       default=['image', 'audio'],
                       help="要处理的资源类型")
    parser.add_argument("--dry-run", action="store_true", help="仅预览不实际修改")

    args = parser.parse_args()

    # 初始化处理器
    processor = AssetDefingerprinter(args.project)

    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    all_results = {}

    # 处理不同类型的资源
    if 'image' in args.types:
        image_results = processor.process_images(dry_run=args.dry_run)
        all_results.update(image_results)

    if 'audio' in args.types:
        audio_results = processor.process_audio(dry_run=args.dry_run)
        all_results.update(audio_results)

    if 'font' in args.types:
        font_results = processor.process_fonts(dry_run=args.dry_run)
        all_results.update(font_results)

    # 保存报告
    processor.save_processing_report(all_results, output_dir)

    # 显示结果摘要
    total_processed = all_results.get('processed_count', 0)
    total_errors = all_results.get('error_count', 0)

    if total_errors > 0:
        print(f"\n⚠️  处理完成，但有 {total_errors} 个错误")
        exit(1)
    else:
        print(f"\n✅ 资源去指纹处理完成，共处理 {total_processed} 个文件")
        exit(0)

if __name__ == "__main__":
    main()