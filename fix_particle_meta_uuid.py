#!/usr/bin/env python3
"""
修复particle.prefab.meta文件的UUID问题 - 解决特效线无法显示的根本问题
"""
import os
import json
import shutil
from datetime import datetime

def fix_particle_meta_uuid():
    """修复particle.prefab.meta文件的UUID问题"""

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
    meta_file = "assets/resources/prefab/pieces/particle.prefab.meta"
    if not os.path.exists(meta_file):
        print(f"❌ {meta_file} 不存在")
        return False

    backup_file = f"particle_meta_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.meta"
    shutil.copy2(meta_file, backup_file)
    print(f"📦 已备份到: {backup_file}")

    # 3. 读取并修复meta文件
    try:
        with open(meta_file, 'r', encoding='utf-8') as f:
            content = f.read()

        original_content = content
        replacements = 0

        # 检查哪些旧UUID在meta文件中
        old_uuids_in_file = []
        for old_uuid in uuid_mapping.keys():
            if old_uuid in content:
                old_uuids_in_file.append(old_uuid)

        print(f"🔍 particle.prefab.meta中发现 {len(old_uuids_in_file)} 个旧UUID:")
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
            with open(meta_file, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"✅ 成功替换了 {replacements} 个UUID")

            # 验证修复结果
            with open(meta_file, 'r', encoding='utf-8') as f:
                new_content = f.read()

            remaining_old_uuids = []
            for old_uuid in uuid_mapping.keys():
                if old_uuid in new_content:
                    remaining_old_uuids.append(old_uuid)

            if not remaining_old_uuids:
                print("✅ particle.prefab.meta修复完成，没有剩余旧UUID")
                print("🎯 现在特效线应该能正常显示了")
                print("🎮 Cocos Creator现在可以正确加载particle预制件")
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
        shutil.copy2(backup_file, meta_file)
        print(f"🔄 已从备份恢复")
        return False

if __name__ == "__main__":
    print("🎯 修复particle.prefab.meta的UUID问题")
    print("=" * 60)

    success = fix_particle_meta_uuid()

    if success:
        print("\n✅ 修复完成！")
        print("🎮 请重新测试以下特效线功能:")
        print("1. 五消道具消除普通元素的线性特效")
        print("2. 剩余步数转换道具的特效线")
        print("3. 选择道具到棋盘的特效线")
        print("\n💡 原理说明:")
        print("- particle.prefab.meta包含旧UUID导致Cocos Creator无法正确加载particle预制件")
        print("- 特效线依赖particle预制件中的'move'子节点")
        print("- 修复meta文件UUID后，资源加载应该恢复正常")
    else:
        print("\n❌ 修复失败")
        print("请检查错误信息或手动处理")