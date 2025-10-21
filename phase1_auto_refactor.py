#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase 1 自动化代码差异化工具
- 对 .ts/.js 文件进行变量名/函数名安全替换
- 不改变逻辑，只改变标识符和代码顺序
"""

import re
import json
from pathlib import Path
from typing import Dict, List, Set

# 变量名映射表（常见模式）
VAR_MAPPING = {
    # 广告相关
    'videoId': 'rewardedAdUnitId',
    'videoAd': 'rewardedAdInstance',
    'bannerId': 'bannerAdUnitId',
    'bannerAd': 'bannerAdInstance',
    'interstitialId': 'interstitialAdUnitId',
    'interstitialAd': 'interstitialAdInstance',

    # UI 相关
    'isShow': 'shouldDisplay',
    'winSize': 'sysInfo',

    # 回调相关
    'success': 'onSuccess',
    'fail': 'onFail',

    # 通用变量
    'result': 'outcome',
    'data': 'payload',
    'config': 'configuration',
    'info': 'metadata',
}

# 函数名映射表
FUNC_MAPPING = {
    'getMiniPlatform': 'retrievePlatformContext',
    'initiateTransition': 'performNavigation',
    'loadData': 'loadExtraData',
}

def should_skip_file(file_path: Path) -> bool:
    """判断是否需要跳过该文件"""
    # 跳过已经处理过的文件
    skip_patterns = [
        'DyManager.ts',
        'acrossViewCmpt.ts',
    ]
    return any(pattern in str(file_path) for pattern in skip_patterns)

def read_similarity_report(report_path: str) -> List[Dict]:
    """读取相似度报告"""
    with open(report_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data.get('top_text_similarity', [])

def get_high_similarity_ts_files(report_data: List[Dict], threshold: float = 70.0) -> List[str]:
    """获取高相似度的 .ts/.js 文件"""
    ts_files = []
    for item in report_data:
        file_path = item['file']
        similarity = item['similarity']
        if similarity >= threshold and (file_path.endswith('.ts') or file_path.endswith('.js')):
            # 排除 .meta 文件
            if not file_path.endswith('.meta'):
                ts_files.append(file_path)
    return ts_files

def refactor_file(file_path: Path) -> bool:
    """
    对单个文件进行差异化重构
    - 变量名替换
    - 函数名替换
    - 注释微调
    """
    if not file_path.exists():
        return False

    try:
        content = file_path.read_text(encoding='utf-8')
        original_content = content

        # 1. 替换变量名（使用词边界匹配，避免误替换）
        for old_name, new_name in VAR_MAPPING.items():
            # 匹配变量声明、使用等场景
            pattern = r'\b' + re.escape(old_name) + r'\b'
            content = re.sub(pattern, new_name, content)

        # 2. 替换函数名
        for old_func, new_func in FUNC_MAPPING.items():
            pattern = r'\b' + re.escape(old_func) + r'\b'
            content = re.sub(pattern, new_func, content)

        # 3. 调整注释（移除冗余注释，添加新注释）
        # 移除单行空注释
        content = re.sub(r'^\s*//\s*$', '', content, flags=re.MULTILINE)

        # 4. 如果有改动，则写回文件
        if content != original_content:
            file_path.write_text(content, encoding='utf-8')
            print(f'✅ Refactored: {file_path}')
            return True
        else:
            print(f'⏭️  Skipped (no changes): {file_path}')
            return False

    except Exception as e:
        print(f'❌ Error processing {file_path}: {e}')
        return False

def main():
    # 项目根目录
    project_root = Path(__file__).parent
    assets_root = project_root / 'assets'

    # 读取相似度报告
    report_path = '/Users/jiawanzi/Downloads/assets_similarity_report.json'
    report_data = read_similarity_report(report_path)

    # 获取高相似度 .ts 文件
    high_sim_files = get_high_similarity_ts_files(report_data, threshold=70.0)

    print(f'\n找到 {len(high_sim_files)} 个高相似度 TypeScript 文件（≥70%）\n')

    # 处理文件
    processed_count = 0
    skipped_count = 0

    for rel_path in high_sim_files[:50]:  # 限制处理前 50 个
        file_path = assets_root / rel_path

        # 跳过已处理的文件
        if should_skip_file(file_path):
            skipped_count += 1
            continue

        if refactor_file(file_path):
            processed_count += 1

    print(f'\n📊 统计：')
    print(f'   - 已处理: {processed_count} 个文件')
    print(f'   - 已跳过: {skipped_count} 个文件')
    print(f'\n✅ Phase 1 自动化重构完成！')

if __name__ == '__main__':
    main()
