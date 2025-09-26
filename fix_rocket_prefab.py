#!/usr/bin/env python3
"""
修复rocket预制件UUID问题 - 专门解决特效线问题
"""
import os
import json
import shutil
from datetime import datetime

def fix_rocket_prefab():
    """修复rocket预制件的UUID问题"""

    # 1. 加载UUID映射表
    mapping_files = [f for f in os.listdir('.') if f.startswith('uuid_map_') and f.endswith('.json')]
    if not mapping_files:
        print("❌ 未找到UUID映射表")
        return False

    mapping_file = sorted(mapping_files)[-1]
    with open(mapping_file, 'r', encoding='utf-8') as f:
        uuid_mapping = json.load(f)

    print(f"📋 使用映射表: {mapping_file}")

    # 2. 创建备份
    rocket_file = "assets/resources/prefab/pieces/rocket.prefab"
    if not os.path.exists(rocket_file):
        print(f"❌ {rocket_file} 不存在")
        return False

    backup_file = f"rocket_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.prefab"
    shutil.copy2(rocket_file, backup_file)
    print(f"📦 已备份到: {backup_file}")

    # 3. 读取并修复rocket预制件
    try:
        with open(rocket_file, 'r', encoding='utf-8') as f:
            content = f.read()

        original_content = content
        replacements = 0

        # 检查哪些旧UUID在rocket预制件中
        old_uuids_in_file = []
        for old_uuid in uuid_mapping.keys():
            if old_uuid in content:
                old_uuids_in_file.append(old_uuid)

        print(f"🔍 rocket预制件中发现 {len(old_uuids_in_file)} 个旧UUID:")
        for old_uuid in old_uuids_in_file:
            new_uuid = uuid_mapping[old_uuid]
            print(f"  {old_uuid} → {new_uuid}")

        # 替换所有旧UUID
        for old_uuid, new_uuid in uuid_mapping.items():
            if old_uuid in content:
                content = content.replace(old_uuid, new_uuid)
                replacements += 1

        # 保存修复后的文件
        if replacements > 0:
            with open(rocket_file, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"✅ 成功替换了 {replacements} 个UUID")

            # 验证修复结果
            with open(rocket_file, 'r', encoding='utf-8') as f:
                new_content = f.read()

            remaining_old_uuids = []
            for old_uuid in uuid_mapping.keys():
                if old_uuid in new_content:
                    remaining_old_uuids.append(old_uuid)

            if not remaining_old_uuids:
                print("✅ rocket预制件修复完成，没有剩余旧UUID")
                print("🎯 现在特效线应该能正常显示了")
                return True
            else:
                print(f"⚠️  仍有 {len(remaining_old_uuids)} 个旧UUID未替换")
                return False
        else:
            print("ℹ️  没有找到需要替换的UUID")
            return True

    except Exception as e:
        print(f"❌ 修复失败: {e}")
        # 恢复备份
        shutil.copy2(backup_file, rocket_file)
        print(f"🔄 已从备份恢复")
        return False

if __name__ == "__main__":
    print("🚀 修复rocket预制件UUID问题")
    print("=" * 50)

    success = fix_rocket_prefab()

    if success:
        print("\n✅ 修复完成！")
        print("🎮 请测试以下功能:")
        print("1. 五消道具消除普通元素的线性特效")
        print("2. 剩余步数转换道具的特效线")
        print("3. 选择道具到棋盘的特效线")
        print("\n如果还有问题，可能需要检查其他相关预制件")
    else:
        print("\n❌ 修复失败")
        print("请检查错误信息或手动处理")