#!/usr/bin/env python3
"""
分批UUID处理工具 - 4步渐进式策略
"""
import os
import json
import uuid
import shutil
from typing import Dict, List
from datetime import datetime

class BatchUUIDProcessor:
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

    def get_all_conflicts(self):
        """获取所有冲突文件并分类"""
        print("🔍 获取精确冲突列表...")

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

        # 找出冲突并分类
        conflicts = {
            'other_resource': [],
            'ui_simple': [],
            'ui_complex': [],
            'prefab': []
        }

        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    conflict = {
                        'path': relative_path,
                        'full_path': current_uuids[relative_path]['full_path'],
                        'uuid': current_uuids[relative_path]['uuid']
                    }

                    # 智能分类
                    if self.is_other_resource(relative_path):
                        conflicts['other_resource'].append(conflict)
                    elif self.is_simple_ui(relative_path):
                        conflicts['ui_simple'].append(conflict)
                    elif self.is_complex_ui(relative_path):
                        conflicts['ui_complex'].append(conflict)
                    elif '/prefab/' in relative_path:
                        conflicts['prefab'].append(conflict)

        return conflicts

    def is_other_resource(self, path: str) -> bool:
        """判断是否为其他资源（最安全）"""
        safe_patterns = [
            '/oldui/',           # 旧UI，不影响当前版本
            '.plist',            # 粒子文件
            '.ttf',              # 字体文件
            '.exe',              # 工具文件
            '.bat',              # 批处理文件
            '/particles/',       # 粒子目录
            '/font/',            # 字体目录
        ]

        # 目录级meta文件（相对安全）
        directory_metas = [
            'res.meta',
            'resources.meta',
            'scene.meta',
            'script.meta',
            'prefab.meta'
        ]

        if any(pattern in path for pattern in safe_patterns):
            return True
        if os.path.basename(path) in directory_metas:
            return True
        return False

    def is_simple_ui(self, path: str) -> bool:
        """判断是否为简单UI资源"""
        if '/ui/' in path and not '/prefab/' in path:
            # 简单UI图片资源，不依赖复杂Prefab
            simple_patterns = [
                '/ui/Sprite/bg',        # 背景图
                '/ui/Sprite/icon',      # 图标
                '/ui/Sprite/btn',       # 简单按钮
                '/ui/texture/',         # 纹理
                '.png.meta',            # 单纯的图片文件
            ]
            if any(pattern in path for pattern in simple_patterns):
                return True
        return False

    def is_complex_ui(self, path: str) -> bool:
        """判断是否为复杂UI资源"""
        if '/ui/' in path and not self.is_simple_ui(path):
            return True
        return False

    def process_batch(self, batch_name: str, conflicts: List[dict]) -> int:
        """处理一批冲突"""
        if not conflicts:
            print(f"📭 {batch_name}: 无文件需要处理")
            return 0

        print(f"\n🔧 {batch_name} ({len(conflicts)}个文件)")

        # 创建备份
        backup_dir = f"uuid_backup_batch_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份: {backup_dir}")

        success_count = 0
        for i, conflict in enumerate(conflicts):
            new_uuid = str(uuid.uuid4())
            relative_path = conflict['path']

            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1
                print(f"    ✅ {i+1}/{len(conflicts)} {os.path.basename(relative_path)}")
            else:
                print(f"    ❌ {i+1}/{len(conflicts)} {os.path.basename(relative_path)}")

        print(f"✅ {batch_name}完成: {success_count}/{len(conflicts)}")
        return success_count

def main():
    processor = BatchUUIDProcessor()

    print("🚀 4步渐进式UUID修改策略")
    print("=" * 60)

    # 获取所有冲突并分类
    all_conflicts = processor.get_all_conflicts()

    # 显示分类统计
    print(f"📊 冲突分类统计:")
    print(f"  第一批 - other_resource: {len(all_conflicts['other_resource'])} 个")
    print(f"  第二批 - ui_simple: {len(all_conflicts['ui_simple'])} 个")
    print(f"  第三批 - ui_complex: {len(all_conflicts['ui_complex'])} 个")
    print(f"  第四批 - prefab: {len(all_conflicts['prefab'])} 个")
    print(f"  总计: {sum(len(conflicts) for conflicts in all_conflicts.values())} 个")

    # 开始第一批处理
    print(f"\n🎯 开始第一批：处理安全资源")
    processor.process_batch("第一批 - 安全资源", all_conflicts['other_resource'])

    print(f"\n📋 接下来的步骤:")
    print(f"1. 测试游戏功能确保一切正常")
    print(f"2. 如果正常，运行第二批处理")
    print(f"3. 每批处理后都要充分测试")

if __name__ == "__main__":
    main()