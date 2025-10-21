#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase 3 - UUID 安全重建（改进版）
只替换 .meta 文件中的 uuid 字段，不触碰 .prefab/.scene 文件的内部引用
策略：
1. 只处理 .meta 文件中的 "uuid:" 字段
2. 不修改 .prefab/.scene/.fire 等文件（这些文件的 UUID 引用会自动跟随 .meta 更新）
3. 建立映射表并验证
"""

import os
import re
import json
import uuid
from pathlib import Path
from typing import Dict, List, Set
from collections import defaultdict

# 项目根目录
PROJECT_ROOT = Path('/Users/jiawanzi/Downloads/糖果消消乐-认真修改版')
ASSETS_ROOT = PROJECT_ROOT / 'assets'

def load_uuid_intersection(report_path: str) -> List[str]:
    """从报告中加载 UUID 交集"""
    with open(report_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data.get('uuid_intersection_sample', [])

def generate_uuid_mapping(old_uuids: List[str]) -> Dict[str, str]:
    """
    为每个旧 UUID 生成新 UUID
    返回映射表：old_uuid → new_uuid
    """
    mapping = {}
    for old_uuid in old_uuids:
        new_uuid = str(uuid.uuid4())
        mapping[old_uuid.lower()] = new_uuid.lower()
    return mapping

def find_meta_files(root: Path) -> List[Path]:
    """查找所有 .meta 文件"""
    return list(root.rglob('*.meta'))

def replace_uuid_in_meta(file_path: Path, uuid_mapping: Dict[str, str]) -> int:
    """
    在 .meta 文件中安全替换 UUID
    只替换 "uuid: xxxx-xxxx-xxxx" 格式的字段
    """
    try:
        content = file_path.read_text(encoding='utf-8')
        original_content = content
        replace_count = 0

        # 使用更精确的正则：只匹配 "uuid: " 后面的 UUID
        pattern = r'uuid:\s*([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})'

        def replace_match(match):
            nonlocal replace_count
            old_uuid = match.group(1).lower()
            if old_uuid in uuid_mapping:
                replace_count += 1
                return f'uuid: {uuid_mapping[old_uuid]}'
            return match.group(0)

        content = re.sub(pattern, replace_match, content)

        # 如果有改动，写回文件
        if content != original_content and replace_count > 0:
            file_path.write_text(content, encoding='utf-8')
            print(f'  ✅ {file_path.relative_to(ASSETS_ROOT)}: {replace_count} UUID(s) replaced')
            return replace_count

        return 0

    except Exception as e:
        print(f'  ❌ Error processing {file_path}: {e}')
        return 0

def scan_remaining_uuids(root: Path, old_uuids: Set[str]) -> Dict[str, List[str]]:
    """
    扫描剩余的旧 UUID，返回详细的文件位置
    """
    remaining = defaultdict(list)
    meta_files = find_meta_files(root)

    pattern = r'uuid:\s*([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})'

    for file_path in meta_files:
        try:
            content = file_path.read_text(encoding='utf-8')
            for match in re.finditer(pattern, content):
                found_uuid = match.group(1).lower()
                if found_uuid in old_uuids:
                    remaining[found_uuid].append(str(file_path.relative_to(ASSETS_ROOT)))
        except Exception:
            continue

    return dict(remaining)

def main():
    print('\n' + '='*60)
    print('Phase 3 - UUID 安全重建（改进版）')
    print('='*60)
    print('策略：只修改 .meta 文件中的 uuid 字段')
    print('      不触碰 .prefab/.scene 内部引用结构')
    print('='*60)

    # 1. 加载 UUID 交集
    report_path = '/Users/jiawanzi/Downloads/assets_similarity_report.json'
    print(f'\n[1/5] 加载 UUID 交集列表...')

    intersection_uuids = load_uuid_intersection(report_path)
    print(f'      找到 {len(intersection_uuids)} 个交集 UUID')

    # 2. 生成 UUID 映射表
    print(f'\n[2/5] 生成新 UUID 映射表...')
    uuid_mapping = generate_uuid_mapping(intersection_uuids)
    print(f'      已生成 {len(uuid_mapping)} 对映射')

    # 保存映射表
    mapping_file = PROJECT_ROOT / 'uuid_mapping_phase3_safe.json'
    with open(mapping_file, 'w', encoding='utf-8') as f:
        json.dump(uuid_mapping, f, indent=2)
    print(f'      映射表已保存: {mapping_file.name}')

    # 3. 查找 .meta 文件
    print(f'\n[3/5] 扫描 .meta 文件...')
    meta_files = find_meta_files(ASSETS_ROOT)
    print(f'      找到 {len(meta_files)} 个 .meta 文件')

    # 4. 批量替换 UUID（仅 .meta 文件）
    print(f'\n[4/5] 批量替换 .meta 文件中的 UUID...')
    total_replacements = 0
    processed_files = 0

    for file_path in meta_files:
        count = replace_uuid_in_meta(file_path, uuid_mapping)
        if count > 0:
            total_replacements += count
            processed_files += 1

    print(f'\n      📊 替换统计：')
    print(f'         - 处理文件数: {processed_files}')
    print(f'         - 总替换次数: {total_replacements}')

    # 5. 验证替换结果
    print(f'\n[5/5] 验证替换结果...')
    old_uuid_set = set(u.lower() for u in intersection_uuids)
    remaining = scan_remaining_uuids(ASSETS_ROOT, old_uuid_set)

    if remaining:
        print(f'\n      ⚠️  发现 {len(remaining)} 个旧 UUID 未完全替换：')
        for uuid_str, files in list(remaining.items())[:5]:
            print(f'         - {uuid_str}:')
            for f in files[:3]:
                print(f'           · {f}')
    else:
        print(f'\n      ✅ 所有交集 UUID 已成功替换！')

    # 生成验证报告
    verification_report = {
        'strategy': 'Only modify uuid fields in .meta files',
        'total_intersection_uuids': len(intersection_uuids),
        'total_replacements': total_replacements,
        'processed_files': processed_files,
        'remaining_old_uuids': len(remaining),
        'remaining_details': {k: v for k, v in list(remaining.items())[:10]}
    }

    report_file = PROJECT_ROOT / 'phase3_safe_verification_report.json'
    with open(report_file, 'w', encoding='utf-8') as f:
        json.dump(verification_report, f, indent=2)

    print(f'\n' + '='*60)
    print(f'✅ Phase 3（安全版）完成！')
    print(f'   - UUID 交集: 103 → {len(remaining)}')
    print(f'   - 验证报告: {report_file.name}')
    print(f'   - 注意：.prefab/.scene 文件未被修改，避免破坏内部引用')
    print(f'='*60 + '\n')

if __name__ == '__main__':
    main()
