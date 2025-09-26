#!/usr/bin/env python3
"""
修复预制件UUID引用工具 - 解决特效丢失问题
"""
import os
import json
import shutil
from datetime import datetime

class PrefabUUIDFixer:
    def __init__(self):
        self.assets_dir = "assets/"
        self.problematic_prefabs = [
            "resources/prefab/anim/exchange.prefab",
            "resources/prefab/ui/challengeView.prefab",
            "resources/prefab/ui/settingGameView.prefab",
            "resources/prefab/ui/loadingView.prefab",
            "resources/prefab/ui/gameView.prefab",
            "resources/prefab/ui/homeView.prefab",
            "resources/prefab/ui/acrossView.prefab",
            "resources/prefab/ui/resultView.prefab",
            "resources/prefab/ui/tipsView.prefab",
            "resources/prefab/pieces/particle.prefab",
            "resources/prefab/ui/buyView.prefab",
            "resources/prefab/ui/rankView.prefab",
            "resources/prefab/ui/settingView.prefab"
        ]

    def load_uuid_mapping(self):
        """加载UUID映射表"""
        mapping_files = [f for f in os.listdir('.') if f.startswith('uuid_map_') and f.endswith('.json')]
        if not mapping_files:
            raise Exception("未找到UUID映射表文件")

        mapping_file = sorted(mapping_files)[-1]
        print(f"📋 使用映射表: {mapping_file}")

        with open(mapping_file, 'r', encoding='utf-8') as f:
            return json.load(f)

    def create_backup(self):
        """创建修复前备份"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        backup_dir = f"prefab_fix_backup_{timestamp}"

        # 只备份要修改的预制件
        os.makedirs(backup_dir, exist_ok=True)

        backed_up = []
        for prefab_path in self.problematic_prefabs:
            full_path = os.path.join(self.assets_dir, prefab_path)
            if os.path.exists(full_path):
                backup_path = os.path.join(backup_dir, prefab_path)
                os.makedirs(os.path.dirname(backup_path), exist_ok=True)
                shutil.copy2(full_path, backup_path)
                backed_up.append(prefab_path)

        print(f"📦 备份 {len(backed_up)} 个预制件到: {backup_dir}")
        return backup_dir

    def fix_prefab_uuid_references(self, prefab_path: str, uuid_mapping: dict):
        """修复单个预制件的UUID引用"""
        full_path = os.path.join(self.assets_dir, prefab_path)

        if not os.path.exists(full_path):
            print(f"  ⚠️  文件不存在: {prefab_path}")
            return False

        try:
            with open(full_path, 'r', encoding='utf-8') as f:
                content = f.read()

            original_content = content
            replacements = 0

            # 替换所有旧UUID为新UUID
            for old_uuid, new_uuid in uuid_mapping.items():
                if old_uuid in content:
                    content = content.replace(old_uuid, new_uuid)
                    replacements += 1

            # 如果有修改，写回文件
            if replacements > 0:
                with open(full_path, 'w', encoding='utf-8') as f:
                    f.write(content)

                print(f"  ✅ {os.path.basename(prefab_path)}: 替换 {replacements} 个UUID")
                return True
            else:
                print(f"  ℹ️  {os.path.basename(prefab_path)}: 无需修改")
                return False

        except Exception as e:
            print(f"  ❌ 修复失败 {prefab_path}: {e}")
            return False

    def verify_fix(self, uuid_mapping: dict):
        """验证修复结果"""
        print("\n🔍 验证修复结果...")

        remaining_issues = []

        for prefab_path in self.problematic_prefabs:
            full_path = os.path.join(self.assets_dir, prefab_path)

            if not os.path.exists(full_path):
                continue

            try:
                with open(full_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                # 检查是否还有旧UUID
                for old_uuid in uuid_mapping.keys():
                    if old_uuid in content:
                        remaining_issues.append({
                            'prefab': prefab_path,
                            'uuid': old_uuid
                        })
                        break

            except:
                continue

        if remaining_issues:
            print(f"  ⚠️  仍有 {len(remaining_issues)} 个预制件存在旧UUID:")
            for issue in remaining_issues:
                print(f"    - {issue['prefab']}")
        else:
            print(f"  ✅ 所有预制件UUID引用已修复")

        return remaining_issues

    def run_fix(self):
        """运行完整修复流程"""
        print("🔧 修复预制件UUID引用")
        print("=" * 50)

        try:
            # 1. 加载映射表
            uuid_mapping = self.load_uuid_mapping()
            print(f"📊 映射表包含 {len(uuid_mapping)} 个UUID")

            # 2. 创建备份
            backup_dir = self.create_backup()

            # 3. 修复预制件
            print(f"\n🔧 开始修复预制件...")
            fixed_count = 0

            for prefab_path in self.problematic_prefabs:
                if self.fix_prefab_uuid_references(prefab_path, uuid_mapping):
                    fixed_count += 1

            print(f"\n📊 修复统计:")
            print(f"  总处理: {len(self.problematic_prefabs)} 个预制件")
            print(f"  成功修复: {fixed_count} 个预制件")

            # 4. 验证修复
            remaining = self.verify_fix(uuid_mapping)

            # 5. 输出结果
            print(f"\n🎯 修复完成")
            if not remaining:
                print("✅ 所有预制件UUID引用已修复")
                print("🎮 现在特效应该能正常显示了")

                print(f"\n📋 下一步测试:")
                print("1. 重新启动游戏")
                print("2. 测试五消道具特效")
                print("3. 测试道具选择特效")
                print("4. 如有问题，从备份恢复：")
                print(f"   cp -r {backup_dir}/resources/prefab/* assets/resources/prefab/")
            else:
                print(f"⚠️  仍有 {len(remaining)} 个问题需要手动处理")

            return fixed_count, remaining

        except Exception as e:
            print(f"❌ 修复失败: {e}")
            return 0, []

def main():
    fixer = PrefabUUIDFixer()

    print("🚨 特效丢失问题修复工具")
    print("检测到预制件中存在旧UUID引用，导致特效资源加载失败")
    print()

    fixed, remaining = fixer.run_fix()

    if fixed > 0:
        print(f"\n✅ 已修复 {fixed} 个预制件的UUID引用")
        print("请重新测试游戏中的特效功能")
    else:
        print("\n⚠️  未能修复任何文件，请检查错误信息")

if __name__ == "__main__":
    main()