#!/usr/bin/env python3
"""
手动安全第二批处理 - 基于白名单的谨慎策略
"""
import os
import json
import uuid
import shutil
from typing import Dict, List
from datetime import datetime

class ManualSafeBatch2Processor:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

        # 手动验证的安全文件白名单（基于第一批成功经验）
        self.manual_safe_whitelist = [
            # 粒子文件（已验证安全）
            "res/particles/",

            # 字体文件（已验证安全）
            "res/font/",

            # 工具文件（已验证安全）
            "compressPng.bat.meta",
            "pngquant.exe.meta",

            # 旧版UI（已验证安全）
            "res/oldui/",

            # 目录级meta（已验证安全）
            "res.meta",
            "resources.meta",
            "scene.meta",
            "script.meta",

            # 可能安全的纯背景纹理（谨慎添加）
            "res/ui/texture/bg_texture",
            "res/ui/texture/wood",
            "res/ui/texture/grass",
            "res/ui/texture/water",
            "res/ui/texture/sand",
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

    def is_in_whitelist(self, file_path: str) -> bool:
        """检查文件是否在白名单中"""
        for safe_pattern in self.manual_safe_whitelist:
            if safe_pattern in file_path:
                return True
        return False

    def get_whitelist_conflicts(self):
        """获取白名单中的冲突文件"""
        print("📝 基于手动白名单查找安全冲突...")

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

        # 找出白名单中的冲突
        whitelist_conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    if self.is_in_whitelist(relative_path):
                        whitelist_conflicts.append({
                            'path': relative_path,
                            'full_path': current_uuids[relative_path]['full_path'],
                            'uuid': current_uuids[relative_path]['uuid']
                        })

        print(f"🔍 白名单中找到 {len(whitelist_conflicts)} 个冲突文件")

        # 按安全等级分类显示
        categories = {
            'particles': [],
            'fonts': [],
            'tools': [],
            'oldui': [],
            'directories': [],
            'textures': []
        }

        for conflict in whitelist_conflicts:
            path = conflict['path']
            if 'particles/' in path:
                categories['particles'].append(conflict)
            elif 'font/' in path:
                categories['fonts'].append(conflict)
            elif any(tool in path for tool in ['compress', 'pngquant', '.exe', '.bat']):
                categories['tools'].append(conflict)
            elif 'oldui/' in path:
                categories['oldui'].append(conflict)
            elif path.endswith('.meta') and '/' not in path.replace('.meta', ''):
                categories['directories'].append(conflict)
            elif 'texture/' in path:
                categories['textures'].append(conflict)

        print(f"\n📊 分类统计:")
        for category, files in categories.items():
            if files:
                print(f"  {category}: {len(files)} 个")
                for file in files[:3]:  # 显示前3个示例
                    print(f"    - {os.path.basename(file['path'])}")

        return whitelist_conflicts

    def process_whitelist_batch(self, conflicts: List[dict]) -> int:
        """处理白名单批次"""
        if not conflicts:
            print("📭 白名单中没有冲突文件")
            return 0

        print(f"\n📝 手动白名单第二批处理 ({len(conflicts)}个文件)")

        # 创建备份
        backup_dir = f"uuid_backup_whitelist_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份: {backup_dir}")

        success_count = 0
        for i, conflict in enumerate(conflicts):
            new_uuid = str(uuid.uuid4())
            filename = os.path.basename(conflict['path'])

            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1
                print(f"    ✅ {i+1}/{len(conflicts)} {filename}")

        print(f"✅ 白名单批次完成: {success_count}/{len(conflicts)}")
        return success_count

def main():
    processor = ManualSafeBatch2Processor()

    print("📝 手动白名单第二批处理方案")
    print("=" * 60)
    print("基于已验证安全的文件类型")

    # 获取白名单冲突
    whitelist_conflicts = processor.get_whitelist_conflicts()

    if not whitelist_conflicts:
        print("\n✅ 白名单文件都已经处理过了")
        print("建议：考虑停止进一步修改，或采用更激进的策略")
        return

    # 执行处理
    success_count = processor.process_whitelist_batch(whitelist_conflicts)

    if success_count > 0:
        print(f"\n📋 测试要点:")
        print(f"1. 这些文件都基于已验证的安全模式")
        print(f"2. 但仍需测试关卡界面和主界面")
        print(f"3. 如出现异常立即回滚")

if __name__ == "__main__":
    main()