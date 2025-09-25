#!/usr/bin/env python3
"""
超级保守的UUID替换工具 - 避免微信小游戏兼容性问题
"""
import os
import json
import uuid
import re
import shutil
from typing import Dict, List, Set
from datetime import datetime

class UltraSafeUUIDReplacer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"
        self.backup_dir = f"uuid_backup_ultra_safe_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # 超级保守的白名单 - 只修改完全确认安全的文件类型
        self.ultra_safe_patterns = [
            # 只修改这些确认安全的资源目录
            'res/particles/',  # 粒子效果
            'res/anim/',      # 动画文件
            'res/font/',      # 字体文件（不是UI用的字体）
            'res/oldui/',     # 旧版UI资源
        ]

        # 绝对不能修改的关键文件模式
        self.forbidden_patterns = [
            'ui/',           # 所有UI相关
            'script/',       # 所有脚本
            'prefab/',       # 所有预制体
            'scene/',        # 所有场景
            'Sprite/',       # UI精灵
            'Btn',           # 按钮
            'Panel',         # 面板
            'close',         # 关闭按钮
            'frame',         # 框架
            'loading',       # 加载相关
            'home',          # 主页相关
            'game',          # 游戏相关
        ]

    def extract_uuid_from_meta(self, file_path: str) -> str:
        """从meta文件中提取UUID"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def update_uuid_in_meta(self, file_path: str, new_uuid: str) -> bool:
        """更新meta文件中的UUID"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)

            old_uuid = data.get('uuid')
            data['uuid'] = new_uuid

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

            print(f"    ✅ UUID更新: {os.path.basename(file_path)}")
            print(f"       {old_uuid} -> {new_uuid}")
            return True
        except Exception as e:
            print(f"    ❌ 更新失败: {file_path} - {e}")
            return False

    def is_ultra_safe(self, relative_path: str) -> bool:
        """检查文件是否在超级安全白名单中"""
        # 必须匹配安全模式
        safe_match = any(pattern in relative_path for pattern in self.ultra_safe_patterns)
        if not safe_match:
            return False

        # 绝对不能匹配禁止模式
        forbidden_match = any(pattern in relative_path for pattern in self.forbidden_patterns)
        if forbidden_match:
            return False

        return True

    def analyze_ultra_safe_conflicts(self):
        """分析超级安全的冲突文件"""
        print("🔍 超级保守分析：只修改粒子、动画、字体等确认安全的资源...")

        # 收集当前项目的UUID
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

        # 收集源码项目的UUID
        source_uuids = {}
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        source_uuids[relative_path] = uuid_val

        # 找出冲突文件
        conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    conflicts.append({
                        'path': relative_path,
                        'full_path': current_uuids[relative_path]['full_path'],
                        'uuid': current_uuids[relative_path]['uuid']
                    })

        # 筛选超级安全的文件
        ultra_safe_conflicts = []
        for conflict in conflicts:
            if self.is_ultra_safe(conflict['path']):
                ultra_safe_conflicts.append(conflict)

        return ultra_safe_conflicts

    def create_backup(self):
        """创建备份"""
        if os.path.exists(self.backup_dir):
            shutil.rmtree(self.backup_dir)

        print(f"📦 创建超级安全备份到: {self.backup_dir}")
        shutil.copytree('assets/', os.path.join(self.backup_dir, 'assets'))
        print("✅ 备份完成")

    def replace_ultra_safe_uuids(self, limit: int = 10):
        """替换超级安全的UUID"""
        safe_conflicts = self.analyze_ultra_safe_conflicts()

        if not safe_conflicts:
            print("😊 没有发现超级安全级别的UUID冲突")
            return 0

        conflicts_to_process = safe_conflicts[:limit]
        print(f"\n🔧 开始修改超级安全的UUID ({len(conflicts_to_process)}个文件)")

        success_count = 0
        for conflict in conflicts_to_process:
            print(f"\n📁 处理文件: {conflict['path']}")
            new_uuid = str(uuid.uuid4())
            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1

        print(f"\n✅ 超级安全级别修改完成: {success_count}/{len(conflicts_to_process)}")
        return success_count

def main():
    replacer = UltraSafeUUIDReplacer()

    print("🛡️ 超级保守UUID替换工具")
    print("=" * 60)

    # 分析可修改文件
    safe_conflicts = replacer.analyze_ultra_safe_conflicts()

    print(f"\n📊 超级安全文件统计:")
    print(f"  粒子动画等资源: {len(safe_conflicts)}个")

    if len(safe_conflicts) == 0:
        print("\n😊 没有找到超级安全级别的冲突文件")
        print("   建议：当前策略过于保守，或者冲突已经很少了")
        return

    print(f"\n📋 安全文件列表（前10个）:")
    for i, conflict in enumerate(safe_conflicts[:10]):
        print(f"   {i+1}. {conflict['path']}")

    # 创建备份并修改
    replacer.create_backup()
    success_count = replacer.replace_ultra_safe_uuids(10)

    print(f"\n🧪 测试建议:")
    print("1. 在微信开发者工具中测试游戏")
    print("2. 确认loading页面正常显示")
    print("3. 确认所有UI元素正常显示")
    print("4. 如有问题立即回滚")

if __name__ == "__main__":
    main()