#!/usr/bin/env python3
"""
UUID冲突检测与安全替换工具
UUID Conflict Detection and Safe Replacement Tool

专门检测和处理Cocos Creator项目中的UUID冲突问题
"""

import os
import json
import uuid
import shutil
import hashlib
from pathlib import Path
from typing import Dict, List, Set, Tuple, Optional
from datetime import datetime

class UUIDConflictDetector:
    """UUID冲突检测器"""

    def __init__(self, base_path: str, target_path: str):
        self.base_path = Path(base_path)
        self.target_path = Path(target_path)

        # UUID映射表
        self.uuid_mappings: Dict[str, str] = {}
        self.conflicts: List[Dict] = []
        self.processed_files: Set[str] = set()

    def detect_conflicts(self) -> Dict[str, any]:
        """检测UUID冲突"""
        print("🔍 开始UUID冲突检测...")

        # 收集基准项目的UUID
        base_uuids = self._collect_uuids(self.base_path, "base")
        print(f"   基准项目UUID数量: {len(base_uuids)}")

        # 收集目标项目的UUID
        target_uuids = self._collect_uuids(self.target_path, "target")
        print(f"   目标项目UUID数量: {len(target_uuids)}")

        # 查找冲突
        overlapping_uuids = set(base_uuids.keys()) & set(target_uuids.keys())

        print(f"⚠️  发现UUID冲突: {len(overlapping_uuids)} 个")

        # 生成冲突详情
        for uuid_str in overlapping_uuids:
            self.conflicts.append({
                'uuid': uuid_str,
                'base_file': base_uuids[uuid_str]['file'],
                'target_file': target_uuids[uuid_str]['file'],
                'base_type': base_uuids[uuid_str]['type'],
                'target_type': target_uuids[uuid_str]['type'],
                'risk_level': self._assess_conflict_risk(base_uuids[uuid_str], target_uuids[uuid_str])
            })

        # 按风险级别排序
        self.conflicts.sort(key=lambda x: {'CRITICAL': 3, 'HIGH': 2, 'MEDIUM': 1, 'LOW': 0}[x['risk_level']], reverse=True)

        return {
            'total_conflicts': len(overlapping_uuids),
            'base_uuids_count': len(base_uuids),
            'target_uuids_count': len(target_uuids),
            'conflicts': self.conflicts,
            'critical_count': len([c for c in self.conflicts if c['risk_level'] == 'CRITICAL']),
            'high_count': len([c for c in self.conflicts if c['risk_level'] == 'HIGH']),
        }

    def _collect_uuids(self, root_path: Path, source_type: str) -> Dict[str, Dict]:
        """收集指定路径下的所有UUID"""
        uuid_registry = {}

        # 扫描.meta文件
        meta_files = list(root_path.glob("**/*.meta"))
        for meta_file in meta_files:
            try:
                with open(meta_file, 'r', encoding='utf-8') as f:
                    meta_data = json.load(f)

                if 'uuid' in meta_data:
                    uuid_str = meta_data['uuid']
                    uuid_registry[uuid_str] = {
                        'file': str(meta_file.relative_to(root_path)),
                        'full_path': str(meta_file),
                        'type': 'meta',
                        'source': source_type,
                        'importer': meta_data.get('importer', 'unknown'),
                        'subMetas': bool(meta_data.get('subMetas'))
                    }

                # 收集subMetas中的UUID
                if 'subMetas' in meta_data:
                    for sub_key, sub_data in meta_data['subMetas'].items():
                        if 'uuid' in sub_data:
                            sub_uuid = sub_data['uuid']
                            uuid_registry[sub_uuid] = {
                                'file': f"{meta_file.relative_to(root_path)}#{sub_key}",
                                'full_path': str(meta_file),
                                'type': 'submeta',
                                'source': source_type,
                                'importer': sub_data.get('importer', 'unknown'),
                                'parent_uuid': uuid_str
                            }

            except Exception as e:
                continue

        # 扫描.prefab和.scene文件中的UUID引用
        for pattern in ["**/*.prefab", "**/*.scene", "**/*.anim"]:
            for asset_file in root_path.glob(pattern):
                try:
                    with open(asset_file, 'r', encoding='utf-8') as f:
                        content = f.read()

                    # 查找UUID引用
                    import re
                    uuid_pattern = r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
                    referenced_uuids = re.findall(uuid_pattern, content)

                    for ref_uuid in set(referenced_uuids):
                        if ref_uuid not in uuid_registry:
                            uuid_registry[ref_uuid] = {
                                'file': f"referenced_in_{asset_file.relative_to(root_path)}",
                                'full_path': str(asset_file),
                                'type': 'reference',
                                'source': source_type,
                                'importer': 'reference'
                            }

                except Exception as e:
                    continue

        return uuid_registry

    def _assess_conflict_risk(self, base_info: Dict, target_info: Dict) -> str:
        """评估冲突风险级别"""
        # 如果类型不同，风险较高
        if base_info['type'] != target_info['type']:
            return 'CRITICAL'

        # 如果都是资源文件(.meta)，风险很高
        if base_info['type'] == 'meta':
            return 'HIGH'

        # 如果都是引用，风险中等
        if base_info['type'] == 'reference':
            return 'MEDIUM'

        return 'LOW'

    def generate_safe_replacements(self, conflicts: List[Dict]) -> Dict[str, str]:
        """为冲突UUID生成安全的替换方案"""
        print("🔄 生成安全UUID替换方案...")

        replacement_map = {}

        for conflict in conflicts:
            original_uuid = conflict['uuid']

            # 生成新的UUID
            new_uuid = str(uuid.uuid4())

            # 确保新UUID不与现有UUID冲突
            while new_uuid in replacement_map.values():
                new_uuid = str(uuid.uuid4())

            replacement_map[original_uuid] = new_uuid

        print(f"   生成替换映射: {len(replacement_map)} 个")
        return replacement_map

    def apply_safe_replacements(self, replacement_map: Dict[str, str], dry_run: bool = True) -> Dict:
        """应用安全UUID替换"""
        print(f"{'🔍 [DRY RUN]' if dry_run else '🔧'} 应用UUID替换...")

        results = {
            'files_modified': 0,
            'uuids_replaced': 0,
            'errors': [],
            'backup_path': None
        }

        if not dry_run:
            # 创建备份
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_path = self.target_path.parent / f"uuid_backup_{timestamp}"
            shutil.copytree(self.target_path, backup_path)
            results['backup_path'] = str(backup_path)
            print(f"   ✅ 已创建备份: {backup_path}")

        # 应用到.meta文件
        meta_files = list(self.target_path.glob("**/*.meta"))
        for meta_file in meta_files:
            try:
                if self._apply_uuid_replacements_to_file(meta_file, replacement_map, dry_run):
                    results['files_modified'] += 1
            except Exception as e:
                results['errors'].append(f"处理{meta_file}失败: {str(e)}")

        # 应用到资源文件
        asset_patterns = ["**/*.prefab", "**/*.scene", "**/*.anim", "**/*.mat"]
        for pattern in asset_patterns:
            for asset_file in self.target_path.glob(pattern):
                try:
                    if self._apply_uuid_replacements_to_file(asset_file, replacement_map, dry_run):
                        results['files_modified'] += 1
                except Exception as e:
                    results['errors'].append(f"处理{asset_file}失败: {str(e)}")

        results['uuids_replaced'] = len(replacement_map)

        print(f"   {'预计修改' if dry_run else '实际修改'}: {results['files_modified']} 个文件")
        print(f"   {'预计替换' if dry_run else '实际替换'}: {results['uuids_replaced']} 个UUID")

        if results['errors']:
            print(f"   ⚠️  发生错误: {len(results['errors'])} 个")

        return results

    def _apply_uuid_replacements_to_file(self, file_path: Path, replacement_map: Dict[str, str], dry_run: bool) -> bool:
        """对单个文件应用UUID替换"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()

            original_content = content
            modified = False

            # 应用替换
            for old_uuid, new_uuid in replacement_map.items():
                if old_uuid in content:
                    content = content.replace(old_uuid, new_uuid)
                    modified = True

            # 如果有修改且不是dry run，则写入文件
            if modified and not dry_run:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(content)

            return modified

        except Exception as e:
            raise Exception(f"处理文件 {file_path} 时出错: {str(e)}")

    def save_conflict_report(self, conflicts_data: Dict, output_dir: Path):
        """保存冲突检测报告"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # JSON详细报告
        json_path = output_dir / f"UUID_CONFLICTS_{timestamp}.json"
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump(conflicts_data, f, indent=2, ensure_ascii=False)

        # Markdown摘要报告
        md_path = output_dir / f"UUID_OVERLAP_{timestamp}.md"
        with open(md_path, 'w', encoding='utf-8') as f:
            f.write(f"""# UUID冲突检测报告

## 概要统计

- **检测时间**: {datetime.now().isoformat()}
- **总冲突数**: {conflicts_data['total_conflicts']}
- **致命冲突**: {conflicts_data['critical_count']}
- **高危冲突**: {conflicts_data['high_count']}

## 冲突详情

""")

            for i, conflict in enumerate(conflicts_data['conflicts'][:50], 1):  # 显示前50个
                risk_emoji = {'CRITICAL': '🔴', 'HIGH': '🟡', 'MEDIUM': '🔵', 'LOW': '🟢'}[conflict['risk_level']]
                f.write(f"""### {i}. {risk_emoji} {conflict['uuid']}

- **风险级别**: {conflict['risk_level']}
- **基准文件**: {conflict['base_file']}
- **目标文件**: {conflict['target_file']}
- **类型**: {conflict['base_type']} vs {conflict['target_type']}

""")

        print(f"📊 UUID冲突报告已保存:")
        print(f"   📋 详细报告: {json_path}")
        print(f"   📝 摘要报告: {md_path}")

def main():
    """主函数"""
    import argparse

    parser = argparse.ArgumentParser(description="UUID冲突检测与安全替换")
    parser.add_argument("--base", required=True, help="基准源码路径")
    parser.add_argument("--target", required=True, help="目标项目路径")
    parser.add_argument("--output", default="out", help="输出目录")
    parser.add_argument("--fix", action="store_true", help="自动修复冲突")
    parser.add_argument("--dry-run", action="store_true", help="仅检测不修复")

    args = parser.parse_args()

    # 初始化检测器
    detector = UUIDConflictDetector(args.base, args.target)

    # 检测冲突
    conflicts_data = detector.detect_conflicts()

    # 保存报告
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)
    detector.save_conflict_report(conflicts_data, output_dir)

    # 如果需要修复
    if args.fix and conflicts_data['total_conflicts'] > 0:
        replacement_map = detector.generate_safe_replacements(conflicts_data['conflicts'])
        results = detector.apply_safe_replacements(replacement_map, dry_run=args.dry_run)

        # 保存替换映射
        mapping_path = output_dir / f"uuid_replacements_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(mapping_path, 'w', encoding='utf-8') as f:
            json.dump({
                'replacement_map': replacement_map,
                'results': results
            }, f, indent=2, ensure_ascii=False)

        print(f"📝 UUID替换映射已保存: {mapping_path}")

    # 退出状态
    if conflicts_data['critical_count'] > 0:
        print(f"\n🔴 发现 {conflicts_data['critical_count']} 个致命UUID冲突!")
        exit(1)
    elif conflicts_data['total_conflicts'] > 0:
        print(f"\n🟡 发现 {conflicts_data['total_conflicts']} 个UUID冲突")
        exit(1)
    else:
        print("\n✅ 未发现UUID冲突")
        exit(0)

if __name__ == "__main__":
    main()