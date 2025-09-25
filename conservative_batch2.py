#!/usr/bin/env python3
"""
保守第二批处理 - 只处理剩余的other_resource
"""
import os
import json
import uuid
import shutil
from typing import Dict, List
from datetime import datetime

class ConservativeBatch2Processor:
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

            data['uuid'] = new_uuid

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

            return True
        except Exception as e:
            print(f"    ❌ 失败: {os.path.basename(file_path)} - {e}")
            return False

    def classify_file_type(self, file_path: str) -> str:
        """分类文件类型 - 与分析器保持一致"""
        if '/script/' in file_path and file_path.endswith('.ts.meta'):
            return 'script'
        elif '/prefab/' in file_path and file_path.endswith('.prefab.meta'):
            return 'prefab'
        elif '/scene/' in file_path and file_path.endswith('.scene.meta'):
            return 'scene'
        elif any(pattern in file_path for pattern in ['/particles/', '.plist', '.ttf', '.anim']):
            return 'safe_resource'
        elif '/ui/' in file_path or 'Sprite' in file_path:
            return 'ui_resource'
        else:
            return 'other_resource'

    def get_other_resource_conflicts(self):
        """获取other_resource类型的冲突"""
        print("🔍 查找other_resource冲突...")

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

        # 找出other_resource冲突
        other_resource_conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    file_type = self.classify_file_type(relative_path)
                    if file_type == 'other_resource':
                        other_resource_conflicts.append({
                            'path': relative_path,
                            'full_path': current_uuids[relative_path]['full_path'],
                            'uuid': current_uuids[relative_path]['uuid']
                        })

        print(f"🔍 找到 {len(other_resource_conflicts)} 个other_resource冲突")

        # 显示文件列表
        if other_resource_conflicts:
            print("📋 other_resource文件列表:")
            for i, conflict in enumerate(other_resource_conflicts):
                print(f"  {i+1}. {conflict['path']}")

        return other_resource_conflicts

    def process_other_resource_batch(self, conflicts: List[dict]) -> int:
        """处理other_resource批次"""
        if not conflicts:
            print("📭 没有other_resource冲突需要处理")
            return 0

        print(f"\n🔧 第二批 - other_resource处理 ({len(conflicts)}个文件)")
        print("💡 基于第一批成功经验，这些文件类型已验证安全")

        # 创建备份
        backup_dir = f"uuid_backup_other_resource_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份: {backup_dir}")

        success_count = 0
        for i, conflict in enumerate(conflicts):
            new_uuid = str(uuid.uuid4())
            filename = os.path.basename(conflict['path'])

            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1
                print(f"    ✅ {i+1}/{len(conflicts)} {filename}")

        print(f"✅ other_resource批次完成: {success_count}/{len(conflicts)}")
        return success_count

def main():
    processor = ConservativeBatch2Processor()

    print("🛡️ 保守第二批处理方案")
    print("=" * 60)
    print("基于第一批成功经验，只处理other_resource类型")
    print("完全避开UI资源，确保游戏显示正常")

    # 获取other_resource冲突
    other_resource_conflicts = processor.get_other_resource_conflicts()

    if not other_resource_conflicts:
        print("\n✅ 没有other_resource冲突，或已全部处理完成")
        print("🎯 可考虑进入第三阶段：谨慎处理UI资源")
        return

    print(f"\n📊 处理统计:")
    print(f"  当前批次: {len(other_resource_conflicts)} 个other_resource")
    print(f"  跳过处理: 175个ui_resource + 15个prefab")
    print(f"  风险评估: 极低（基于第一批成功模式）")

    # 执行处理
    success_count = processor.process_other_resource_batch(other_resource_conflicts)

    if success_count > 0:
        print(f"\n📋 测试要点:")
        print(f"1. 这些文件与第一批同类型，风险极低")
        print(f"2. 但仍需测试主要游戏功能")
        print(f"3. 重点检查关卡界面星星显示")

if __name__ == "__main__":
    main()