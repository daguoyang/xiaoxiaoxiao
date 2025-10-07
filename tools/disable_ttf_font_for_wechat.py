#!/usr/bin/env python3
"""
将项目中的 Label 从 TTFFont 切换为系统字体（避免微信 wx.loadFont 权限问题）

策略：
- 扫描所有 .prefab 和 .scene 文件
- 找到形如：
    "_font": {"__uuid__": "<TTF_UUID>", "__expectedType__": "cc.TTFFont"}
  的片段，将其替换为：
    "_font": null
    且将同一对象内的 "_isSystemFontUsed": true

默认 TTFFont UUID：AguBlack.ttf => 9ee92600-9776-4247-a450-855f1d3d40b0
可通过环境变量 TTF_UUID 覆盖。
会在 uuid_backup/disable_ttf_<timestamp>/ 下生成备份与统计。
"""
import os
import re
import json
import shutil
from datetime import datetime

ROOT = 'assets'
TTF_UUID = os.environ.get('TTF_UUID', '9ee92600-9776-4247-a450-855f1d3d40b0')

TEXT_EXTS = {'.prefab', '.scene'}


def list_files(root):
    out = []
    for r, _, fs in os.walk(root):
        for f in fs:
            ext = os.path.splitext(f)[1]
            if ext in TEXT_EXTS:
                out.append(os.path.join(r, f))
    return out


def backup_file(src, backup_root):
    rel = os.path.relpath(src, '.')
    dst = os.path.join(backup_root, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst)


def main():
    files = list_files(ROOT)
    ts = datetime.now().strftime('%Y%m%d_%H%M%S')
    backup_root = os.path.join('uuid_backup', f'disable_ttf_{ts}')
    os.makedirs(backup_root, exist_ok=True)

    # 正则：匹配 _font 字段中的指定 TTFFont uuid
    font_pat = re.compile(r'"_font"\s*:\s*\{\s*"__uuid__"\s*:\s*"' + re.escape(TTF_UUID) + r'"\s*,\s*"__expectedType__"\s*:\s*"cc\.TTFFont"\s*\}')
    # 正则：匹配同一对象内的 _isSystemFontUsed 字段（用于修改为 true）
    # 简单策略：做两次替换：1）_font{...} -> null；2）若出现 "_isSystemFontUsed": false 则置 true
    is_sys_pat = re.compile(r'"_isSystemFontUsed"\s*:\s*false')

    stats = {"files_scanned": 0, "files_modified": 0, "replacements": 0}

    for fp in files:
        try:
            with open(fp, 'r', encoding='utf-8') as f:
                content = f.read()
        except Exception:
            continue

        stats["files_scanned"] += 1

        if TTF_UUID not in content:
            continue

        newc, n1 = font_pat.subn('"_font": null', content)
        if n1 > 0:
            # 确保使用系统字体
            newc2, n2 = is_sys_pat.subn('"_isSystemFontUsed": true', newc)
            if newc2 != content:
                backup_file(fp, backup_root)
                with open(fp, 'w', encoding='utf-8') as f:
                    f.write(newc2)
                stats["files_modified"] += 1
                stats["replacements"] += n1 + n2
                print(f"  ✅ {fp} (font->system, {n1} hits)" )

    rep = os.path.join(backup_root, 'disable_ttf_report.json')
    with open(rep, 'w', encoding='utf-8') as f:
        json.dump({"timestamp": ts, "stats": stats, "ttf_uuid": TTF_UUID}, f, indent=2, ensure_ascii=False)

    print("\n📊 统计：")
    print(json.dumps(stats, ensure_ascii=False, indent=2))
    print(f"备份：{backup_root}")
    print(f"报告：{rep}")


if __name__ == '__main__':
    main()

