#!/usr/bin/env python3
"""
适度安全UUID替换工具 - 在保守和激进之间找平衡
"""
import os
import json
import uuid
import re
import shutil
from typing import Dict, List, Set
from datetime import datetime

class ModerateSafeUUIDReplacer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

    def extract_uuid_from_meta(self, file_path: str) -> str:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def update_uuid_in_meta(self, file_path: str, new_uuid: str) -> bool:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)

            old_uuid = data.get('uuid')
            data['uuid'] = new_uuid

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

            print(f"    ✅ {os.path.basename(file_path)}")
            return True
        except Exception as e:
            print(f"    ❌ 失败: {file_path} - {e}")
            return False

    def is_moderate_safe(self, relative_path: str) -> bool:
        """适度安全检查 - 相对保守但不过分限制"""

        # 绝对禁止的高危文件
        forbidden_patterns = [
            '/script/',       # 所有脚本
            '/prefab/',       # 所有预制体
            '/scene/',        # 所有场景
            'loadingView',    # loading相关
            'homeView',       # 主页相关
            'gameView',       # 游戏视图
        ]

        # 检查是否在禁止列表
        for pattern in forbidden_patterns:
            if pattern in relative_path:
                return False

        # 相对安全的文件类型（不涉及核心UI逻辑）
        safe_indicators = [
            # 非UI核心资源
            'res/',           # resources目录下的资源
            '.anim',          # 动画文件
            '.plist',         # 粒子文件
            '.ttf',           # 字体文件
            '.bat',           # 工具文件
            '.exe',           # 工具文件

            # 相对安全的图片资源（非按钮）
            '/oldui/',        # 旧UI资源
            'wxagency/',      # 微信代理相关
            'particles/',     # 粒子相关
            'effect/',        # 效果相关
            'anim/',          # 动画相关
            'font/',          # 字体相关
        ]

        # 必须匹配至少一个安全指标
        return any(pattern in relative_path for pattern in safe_indicators)

    def get_conflicts(self):
        """获取所有UUID冲突"""
        current_uuids = {}
        for root, dirs, files in os.walk(self.current_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.current_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        current_uuids[relative_path] = {
                            'uuid': uuid_val,
                            'full_path': file_path
                        }

        source_uuids = {}
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        source_uuids[relative_path] = uuid_val

        conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    conflicts.append({
                        'path': relative_path,
                        'full_path': current_uuids[relative_path]['full_path'],
                        'uuid': current_uuids[relative_path]['uuid']
                    })

        return conflicts

    def categorize_conflicts(self, conflicts):
        """将冲突按风险等级分类"""
        categories = {
            'ultra_safe': [],      # 超级安全：已验证的文件类型
            'moderate_safe': [],   # 适度安全：相对安全的资源
            'potentially_risky': [],# 可能有风险：UI相关但非核心
            'dangerous': [],       # 危险：脚本和核心UI
        }

        for conflict in conflicts:
            path = conflict['path']

            # 超级安全：已经验证过的文件类型
            if any(pattern in path for pattern in ['/particles/', '.anim', '.plist', '.ttf', '.bat', '.exe']):
                categories['ultra_safe'].append(conflict)
            # 危险：脚本和核心文件
            elif any(pattern in path for pattern in ['/script/', '/prefab/', '/scene/', 'loading', 'home', 'game']):
                categories['dangerous'].append(conflict)
            # 适度安全：其他资源文件
            elif self.is_moderate_safe(path):
                categories['moderate_safe'].append(conflict)
            # 其他：潜在风险
            else:
                categories['potentially_risky'].append(conflict)

        return categories

def main():
    replacer = ModerateSafeUUIDReplacer()

    print("⚖️ 适度安全UUID替换工具")
    print("=" * 60)

    conflicts = replacer.get_conflicts()
    categories = replacer.categorize_conflicts(conflicts)

    print(f"📊 冲突分类统计:")
    print(f"  🟢 超级安全: {len(categories['ultra_safe'])}个")
    print(f"  🟡 适度安全: {len(categories['moderate_safe'])}个")
    print(f"  🟠 潜在风险: {len(categories['potentially_risky'])}个")
    print(f"  🔴 危险文件: {len(categories['dangerous'])}个")

    # 显示适度安全的文件
    if categories['moderate_safe']:
        print(f"\n📋 适度安全文件（前10个）:")
        for i, conflict in enumerate(categories['moderate_safe'][:10]):
            print(f"   {i+1}. {conflict['path']}")

        # 询问是否继续（这里直接执行小批量）
        print(f"\n🔧 开始修改适度安全文件（前10个）:")

        backup_dir = f"uuid_backup_moderate_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份创建: {backup_dir}")

        success_count = 0
        for conflict in categories['moderate_safe'][:10]:
            new_uuid = str(uuid.uuid4())
            if replacer.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1

        print(f"\n✅ 适度安全级别修改完成: {success_count}个")
        print(f"📊 建议：测试游戏功能，如正常可继续修改更多文件")

    else:
        print("\n😊 没有发现适度安全的文件，当前策略已经很彻底")

if __name__ == "__main__":
    main()