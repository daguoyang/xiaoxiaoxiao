#!/usr/bin/env python3
"""
UI破损问题调查工具
"""
import os
import json
import shutil

class UIBreakageInvestigator:
    def __init__(self):
        self.assets_dir = "assets/"

    def check_critical_ui_files(self):
        """检查关键UI文件状态"""
        print("🔍 检查关键UI文件状态...")

        critical_files = [
            "resources/prefab/ui/homeView.prefab",
            "resources/prefab/ui/gameView.prefab",
            "resources/prefab/ui/loadingView.prefab",
            "resources/prefab/ui/settingGameView.prefab"
        ]

        for file_path in critical_files:
            full_path = os.path.join(self.assets_dir, file_path)

            if os.path.exists(full_path):
                try:
                    size = os.path.getsize(full_path)
                    with open(full_path, 'r', encoding='utf-8') as f:
                        content = f.read()
                        # 检查是否是有效的JSON
                        json.loads(content)

                    print(f"  ✅ {os.path.basename(file_path)}: {size} bytes, JSON有效")
                except json.JSONDecodeError:
                    print(f"  ❌ {os.path.basename(file_path)}: JSON格式损坏")
                except Exception as e:
                    print(f"  ⚠️  {os.path.basename(file_path)}: 读取错误 - {e}")
            else:
                print(f"  ❌ {os.path.basename(file_path)}: 文件不存在")

    def check_backup_vs_current(self):
        """比较备份和当前文件"""
        print("\n🔍 比较备份和当前文件...")

        backup_dir = None
        # 找到最新的备份
        for item in os.listdir('.'):
            if item.startswith('prefab_fix_backup_'):
                backup_dir = item
                break

        if not backup_dir:
            print("  ⚠️  未找到备份目录")
            return

        print(f"  📦 使用备份: {backup_dir}")

        # 比较关键文件
        critical_files = [
            "resources/prefab/ui/homeView.prefab",
            "resources/prefab/ui/gameView.prefab"
        ]

        for file_path in critical_files:
            current_file = os.path.join(self.assets_dir, file_path)
            backup_file = os.path.join(backup_dir, file_path)

            if os.path.exists(current_file) and os.path.exists(backup_file):
                current_size = os.path.getsize(current_file)
                backup_size = os.path.getsize(backup_file)

                if current_size != backup_size:
                    print(f"  ⚠️  {os.path.basename(file_path)}: 大小不同 (当前:{current_size}, 备份:{backup_size})")
                else:
                    print(f"  ✅ {os.path.basename(file_path)}: 大小一致")

    def find_uuid_problems(self):
        """查找可能的UUID问题"""
        print("\n🔍 查找UUID相关问题...")

        # 检查是否有UUID映射表
        mapping_files = [f for f in os.listdir('.') if f.startswith('uuid_map_')]
        if not mapping_files:
            print("  ⚠️  未找到UUID映射表")
            return

        mapping_file = sorted(mapping_files)[-1]
        with open(mapping_file, 'r') as f:
            uuid_mapping = json.load(f)

        print(f"  📋 检查 {len(uuid_mapping)} 个UUID映射...")

        # 检查关键预制件中是否有问题
        problematic_uuids = []

        homeview_path = os.path.join(self.assets_dir, "resources/prefab/ui/homeView.prefab")
        if os.path.exists(homeview_path):
            try:
                with open(homeview_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                # 检查新UUID是否存在
                new_uuids_found = 0
                old_uuids_found = 0

                for old_uuid, new_uuid in uuid_mapping.items():
                    if new_uuid in content:
                        new_uuids_found += 1
                    if old_uuid in content:
                        old_uuids_found += 1

                print(f"  📊 homeView.prefab: {new_uuids_found} 个新UUID, {old_uuids_found} 个旧UUID")

                if old_uuids_found > 0:
                    print(f"  ⚠️  仍有旧UUID未替换")

            except Exception as e:
                print(f"  ❌ 检查homeView失败: {e}")

def main():
    investigator = UIBreakageInvestigator()

    print("🐛 UI破损问题调查")
    print("=" * 50)

    investigator.check_critical_ui_files()
    investigator.check_backup_vs_current()
    investigator.find_uuid_problems()

    print(f"\n💡 初步分析:")
    print("UI破损可能的原因:")
    print("1. UUID替换破坏了预制件的内部引用结构")
    print("2. 某些关键资源的UUID被错误替换")
    print("3. 预制件中的组件引用失效")

    print(f"\n🔧 建议解决方案:")
    print("1. 先确保当前已回滚到备份版本")
    print("2. 测试回滚后的游戏是否正常")
    print("3. 如果回滚后正常，说明问题在UUID替换策略")
    print("4. 需要更精确的UUID替换方法")

if __name__ == "__main__":
    main()