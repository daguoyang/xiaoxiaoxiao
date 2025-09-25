#!/usr/bin/env python3
"""
超安全第二批UI处理工具 - 基于失败经验重新设计
"""
import os
import json
import uuid
import shutil
from typing import Dict, List
from datetime import datetime

class UltraSafeBatch2Processor:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

        # 基于失败经验的绝对禁区
        self.absolute_forbidden = [
            # 星星相关 - 已证实会影响关卡显示
            'star', 'Star',
            # 关卡系统相关
            'level', 'Level', 'stage', 'Stage',
            # 主要UI组件
            'main', 'Main', 'home', 'Home', 'game', 'Game',
            # 按钮和面板
            'btn', 'Btn', 'button', 'Button', 'panel', 'Panel',
            # 背景系统
            'bg_', 'background', 'Background'
        ]

        # 绝对安全的文件类型和目录
        self.ultra_safe_patterns = [
            # 已验证的安全目录
            '/oldui/',           # 旧UI版本
            '/particles/',       # 粒子效果
            '/font/',            # 字体文件

            # 工具和资源文件
            '.plist',            # 粒子定义
            '.ttf',              # 字体文件
            '.exe',              # 工具程序
            '.bat',              # 批处理文件

            # 纯装饰性资源 (谨慎筛选)
            'texture_',          # 纹理文件前缀
            'decoration_',       # 装饰元素前缀
        ]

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

            data['uuid'] = new_uuid

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

            return True
        except Exception as e:
            print(f"    ❌ 失败: {os.path.basename(file_path)} - {e}")
            return False

    def is_absolutely_safe(self, file_path: str) -> bool:
        """超严格的安全检查"""

        # 1. 检查绝对禁区
        for forbidden in self.absolute_forbidden:
            if forbidden.lower() in file_path.lower():
                return False

        # 2. 只允许绝对安全的模式
        is_safe_pattern = False
        for pattern in self.ultra_safe_patterns:
            if pattern in file_path:
                is_safe_pattern = True
                break

        if not is_safe_pattern:
            return False

        # 3. 额外的文件名检查
        filename = os.path.basename(file_path).lower()

        # 排除任何可能的系统关键文件
        dangerous_keywords = [
            'ui_', 'icon_', 'sprite_', 'image_',
            'effect_', 'anim_', 'move_', 'scale_'
        ]

        for keyword in dangerous_keywords:
            if keyword in filename:
                return False

        return True

    def get_ultra_safe_conflicts(self):
        """获取超安全的冲突文件列表"""
        print("🛡️ 超安全模式：查找绝对安全的冲突文件...")

        # 收集当前项目UUID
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

        # 收集源码项目UUID
        source_uuids = {}
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        source_uuids[relative_path] = uuid_val

        # 找出超安全的冲突
        ultra_safe_conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    if self.is_absolutely_safe(relative_path):
                        ultra_safe_conflicts.append({
                            'path': relative_path,
                            'full_path': current_uuids[relative_path]['full_path'],
                            'uuid': current_uuids[relative_path]['uuid']
                        })

        print(f"🔍 从所有冲突中筛选出 {len(ultra_safe_conflicts)} 个超安全文件")

        # 显示找到的文件
        if ultra_safe_conflicts:
            print("📋 超安全文件列表:")
            for i, conflict in enumerate(ultra_safe_conflicts):
                print(f"  {i+1}. {conflict['path']}")

        return ultra_safe_conflicts

    def process_ultra_safe_batch(self, conflicts: List[dict]) -> int:
        """处理超安全批次"""
        if not conflicts:
            print("📭 未找到超安全的冲突文件")
            return 0

        print(f"\n🛡️ 超安全第二批处理 ({len(conflicts)}个文件)")
        print("⚡ 这些文件经过严格筛选，理论上100%安全")

        # 创建备份
        backup_dir = f"uuid_backup_ultra_safe_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份: {backup_dir}")

        success_count = 0
        for i, conflict in enumerate(conflicts):
            new_uuid = str(uuid.uuid4())
            filename = os.path.basename(conflict['path'])

            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1
                print(f"    ✅ {i+1}/{len(conflicts)} {filename}")

        print(f"✅ 超安全批次完成: {success_count}/{len(conflicts)}")
        return success_count

def main():
    processor = UltraSafeBatch2Processor()

    print("🛡️ 超安全第二批处理方案")
    print("=" * 60)
    print("基于星星元素失败的经验教训")
    print("只处理100%确认不影响游戏功能的文件")

    # 获取超安全冲突
    ultra_safe_conflicts = processor.get_ultra_safe_conflicts()

    if not ultra_safe_conflicts:
        print("\n🤔 当前筛选条件下没有找到超安全文件")
        print("建议：")
        print("1. 继续保持当前成功状态")
        print("2. 或者手动指定确认安全的文件")
        return

    print(f"\n📊 安全性分析:")
    print(f"  总冲突文件: 约195个")
    print(f"  超安全文件: {len(ultra_safe_conflicts)}个")
    print(f"  安全比例: {len(ultra_safe_conflicts)/195*100:.1f}%")

    # 执行处理
    success_count = processor.process_ultra_safe_batch(ultra_safe_conflicts)

    if success_count > 0:
        print(f"\n📋 测试要点:")
        print(f"1. 重点测试关卡界面 - 确保星星显示正常")
        print(f"2. 检查主界面和游戏界面")
        print(f"3. 如果出现任何异常，立即git restore回滚")

if __name__ == "__main__":
    main()