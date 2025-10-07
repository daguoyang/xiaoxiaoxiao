#!/usr/bin/env python3
"""
计算当前源码中仍然存在的“旧UUID”列表，并输出为文本文件（每行一个）。

用法：python3 tools/compute_remaining_uuids.py <uuid_map.json> [scan_root]
默认扫描目录为 ./assets
输出文件：remaining_old_uuids_<timestamp>.txt
"""
import os
import sys
import json
from datetime import datetime

TEXT_EXTS = {".prefab", ".scene", ".json", ".meta", ".ts", ".js"}


def collect_files(root: str):
    files = []
    for r, _, fs in os.walk(root):
        for f in fs:
            ext = os.path.splitext(f)[1]
            if ext in TEXT_EXTS:
                files.append(os.path.join(r, f))
    return files


def main():
    if len(sys.argv) < 2:
        print("用法：python3 tools/compute_remaining_uuids.py <uuid_map.json> [scan_root]")
        sys.exit(1)

    map_file = sys.argv[1]
    scan_root = sys.argv[2] if len(sys.argv) >= 3 else 'assets'

    if not os.path.exists(map_file):
        print(f"映射文件不存在: {map_file}")
        sys.exit(1)

    with open(map_file, 'r', encoding='utf-8') as f:
        mapping = json.load(f)

    old_uuids = list(mapping.keys())
    files = collect_files(scan_root)

    remaining = []
    occurrences = {}

    for old in old_uuids:
        count = 0
        for fp in files:
            try:
                with open(fp, 'r', encoding='utf-8') as f:
                    content = f.read()
                if old in content:
                    count += content.count(old)
                    # early break is possible, but keep counting for stats
            except Exception:
                pass
        if count > 0:
            remaining.append(old)
            occurrences[old] = count

    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    out_file = f"remaining_old_uuids_{timestamp}.txt"
    with open(out_file, 'w', encoding='utf-8') as f:
        for u in remaining:
            f.write(u + "\n")

    # 也输出一个json统计
    stat_file = f"remaining_old_uuids_{timestamp}.json"
    with open(stat_file, 'w', encoding='utf-8') as f:
        json.dump({
            'timestamp': timestamp,
            'scan_root': scan_root,
            'mapping_file': map_file,
            'remaining_count': len(remaining),
            'occurrences': occurrences
        }, f, indent=2, ensure_ascii=False)

    print(f"剩余旧UUID数量: {len(remaining)}")
    print(f"列表: {out_file}")
    print(f"统计: {stat_file}")


if __name__ == '__main__':
    main()

