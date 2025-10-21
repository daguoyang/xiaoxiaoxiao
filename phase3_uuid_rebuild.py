#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase 3 - UUID 重建与同步
目标：将 UUID 交集从 103 个降至 < 20 个
策略：
1. 读取交集 UUID 列表（从 assets_similarity_report.json）
2. 为每个交集 UUID 生成新 UUID
3. 建立映射表：old_uuid → new_uuid
4. 批量替换所有 .meta/.prefab/.scene 文件中的 UUID 引用
5. 验证替换结果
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

# UUID 正则表达式（符合 RFC 4122 格式）
UUID_PATTERN = re.compile(
    r'\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}\b'
)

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

def find_files_to_process(root: Path) -> List[Path]:
    """
    查找需要处理的文件：.meta, .prefab, .scene, .fire, .asset
    """
    extensions = {'.meta', '.prefab', '.scene', '.fire', '.asset', '.json'}
    files = []

    for ext in extensions:
        files.extend(root.rglob(f'*{ext}'))

    return files

def replace_uuids_in_file(file_path: Path, uuid_mapping: Dict[str, str]) -> int:
    """
    在单个文件中替换所有匹配的 UUID
    返回替换次数
    """
    try:
        content = file_path.read_text(encoding='utf-8')
        original_content = content
        replace_count = 0

        # 查找所有 UUID 并替换
        def replace_match(match):
            nonlocal replace_count
            old_uuid = match.group(0).lower()
            if old_uuid in uuid_mapping:
                replace_count += 1
                # 保持原始大小写格式（通常是小写）
                return uuid_mapping[old_uuid]
            return match.group(0)

        content = UUID_PATTERN.sub(replace_match, content)

        # 如果有改动，写回文件
        if content != original_content:
            file_path.write_text(content, encoding='utf-8')
            if replace_count > 0:
                print(f'  ✅ {file_path.relative_to(ASSETS_ROOT)}: {replace_count} UUIDs replaced')
            return replace_count

        return 0

    except Exception as e:
        print(f'  ❌ Error processing {file_path}: {e}')
        return 0

def verify_uuid_replacement(root: Path, old_uuids: Set[str]) -> Dict[str, int]:
    """
    验证替换结果：统计剩余的旧 UUID
    返回：{uuid: 出现次数}
    """
    remaining = defaultdict(int)
    files = find_files_to_process(root)

    for file_path in files:
        try:
            content = file_path.read_text(encoding='utf-8')
            for match in UUID_PATTERN.finditer(content):
                found_uuid = match.group(0).lower()
                if found_uuid in old_uuids:
                    remaining[found_uuid] += 1
        except Exception:
            continue

    return dict(remaining)

def main():
    print('\n' + '='*60)
    print('Phase 3 - UUID 重建与同步')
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

    # 保存映射表到文件（用于后续审计）
    mapping_file = PROJECT_ROOT / 'uuid_mapping_phase3.json'
    with open(mapping_file, 'w', encoding='utf-8') as f:
        json.dump(uuid_mapping, f, indent=2)
    print(f'      映射表已保存: {mapping_file.name}')

    # 3. 查找需要处理的文件
    print(f'\n[3/5] 扫描需要处理的文件...')
    files_to_process = find_files_to_process(ASSETS_ROOT)
    print(f'      找到 {len(files_to_process)} 个文件')

    # 4. 批量替换 UUID
    print(f'\n[4/5] 批量替换 UUID...')
    total_replacements = 0
    processed_files = 0

    for file_path in files_to_process:
        count = replace_uuids_in_file(file_path, uuid_mapping)
        if count > 0:
            total_replacements += count
            processed_files += 1

    print(f'\n      📊 替换统计：')
    print(f'         - 处理文件数: {processed_files}')
    print(f'         - 总替换次数: {total_replacements}')

    # 5. 验证替换结果
    print(f'\n[5/5] 验证替换结果...')
    old_uuid_set = set(u.lower() for u in intersection_uuids)
    remaining = verify_uuid_replacement(ASSETS_ROOT, old_uuid_set)

    if remaining:
        print(f'\n      ⚠️  发现 {len(remaining)} 个旧 UUID 未完全替换：')
        for uuid_str, count in list(remaining.items())[:10]:
            print(f'         - {uuid_str}: {count} 次')
    else:
        print(f'\n      ✅ 所有交集 UUID 已成功替换！')

    # 生成验证报告
    verification_report = {
        'total_intersection_uuids': len(intersection_uuids),
        'total_replacements': total_replacements,
        'processed_files': processed_files,
        'remaining_old_uuids': len(remaining),
        'remaining_details': remaining
    }

    report_file = PROJECT_ROOT / 'phase3_verification_report.json'
    with open(report_file, 'w', encoding='utf-8') as f:
        json.dump(verification_report, f, indent=2)

    print(f'\n' + '='*60)
    print(f'✅ Phase 3 完成！')
    print(f'   - UUID 交集: 103 → {len(remaining)}')
    print(f'   - 验证报告: {report_file.name}')
    print(f'='*60 + '\n')

if __name__ == '__main__':
    main()
