#!/usr/bin/env python3
"""
极度保守UUID替换工具 - 只修改100%确认安全的文件
"""
import os
import json
import uuid
import shutil
from typing import List
from datetime import datetime

class MinimalSafeUUIDReplacer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

        # 100%确认安全的文件白名单（已经验证过的）
        self.absolutely_safe_files = [
            # 第一批成功的7个文件
            "res/particles/star.plist.meta",
            "res/particles/background.plist.meta",
            "res/particles/particle_falling.plist.meta",
            "res/particles/map_light_3.plist.meta",
            "res/particles/streak.plist.meta",
            "res/particles/stars.png.meta",
            "res/font/AguBlack.ttf.meta",

            # 工具文件（100%安全）
            "compressPng.bat.meta",
            "pngquant.exe.meta",

            # 旧版UI资源（不影响当前UI）
            "res/oldui/wxagency/age.png.meta",
            "res/oldui/wxagency/helthreport.png.meta",

            # 目录级别meta文件（相对安全）
            "res.meta",
            "resources.meta",
            "scene.meta",
            "script.meta",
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

            old_uuid = data.get('uuid')
            data['uuid'] = new_uuid

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

            print(f"    ✅ {os.path.basename(file_path)}")
            return True
        except Exception as e:
            print(f"    ❌ 失败: {file_path} - {e}")
            return False

    def find_minimal_safe_conflicts(self) -> List[dict]:
        """找到100%安全的冲突文件"""
        print("🔍 极度保守分析：只查找100%确认安全的文件...")

        # 收集冲突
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

        # 只查找白名单中的冲突
        safe_conflicts = []
        for safe_file in self.absolutely_safe_files:
            if safe_file in source_uuids and safe_file in current_uuids:
                if current_uuids[safe_file]['uuid'] == source_uuids[safe_file]:
                    safe_conflicts.append({
                        'path': safe_file,
                        'full_path': current_uuids[safe_file]['full_path'],
                        'uuid': current_uuids[safe_file]['uuid']
                    })

        return safe_conflicts

    def replace_minimal_safe_uuids(self) -> int:
        """替换100%安全的UUID"""
        safe_conflicts = self.find_minimal_safe_conflicts()

        if not safe_conflicts:
            print("😊 白名单中的文件已经全部处理过了")
            return 0

        print(f"\n🔧 修改100%安全文件 ({len(safe_conflicts)}个)")

        # 创建备份
        backup_dir = f"uuid_backup_minimal_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份: {backup_dir}")

        success_count = 0
        for conflict in safe_conflicts:
            new_uuid = str(uuid.uuid4())
            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1

        return success_count

def main():
    replacer = MinimalSafeUUIDReplacer()

    print("🛡️ 极度保守UUID替换工具")
    print("=" * 60)
    print("只修改100%验证过的安全文件")

    safe_conflicts = replacer.find_minimal_safe_conflicts()

    print(f"\n📊 100%安全文件统计:")
    print(f"  白名单文件: {len(replacer.absolutely_safe_files)}个")
    print(f"  需要修改: {len(safe_conflicts)}个")

    if len(safe_conflicts) == 0:
        print("\n✅ 白名单中的文件都已处理完成")

        # 如果白名单都完成了，谨慎建议下一步
        print(f"\n💡 下一步建议:")
        print("1. 当前策略已经极度保守")
        print("2. 可考虑手动添加更多确认安全的文件到白名单")
        print("3. 或者接受当前的去重程度，停止修改")
        return

    print(f"\n📋 待修改文件:")
    for i, conflict in enumerate(safe_conflicts):
        print(f"   {i+1}. {conflict['path']}")

    # 执行修改
    success_count = replacer.replace_minimal_safe_uuids()

    print(f"\n✅ 极度保守修改完成: {success_count}个")
    print("🧪 请测试游戏，确认一切正常")

if __name__ == "__main__":
    main()