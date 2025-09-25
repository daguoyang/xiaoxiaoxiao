#!/usr/bin/env python3
"""
UUID 替换工具
用于批量替换项目中与源码冲突的 UUID
"""

import os
import json
import uuid
import shutil
from pathlib import Path

class UUIDReplacer:
    def __init__(self, project_dir='.', source_dir='糖果消消乐-经典三消3.8 5'):
        self.project_dir = project_dir
        self.source_dir = source_dir
        self.conflicts = []
        self.uuid_mapping = {}

    def generate_new_uuid(self):
        """生成新的UUID"""
        return str(uuid.uuid4())

    def extract_uuids(self, directory):
        """提取目录中所有的UUID"""
        uuids = {}
        script_dir = os.path.join(directory, 'assets/script')
        if not os.path.exists(script_dir):
            return uuids

        for root, dirs, files in os.walk(script_dir):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            data = json.load(f)
                            if 'uuid' in data:
                                relative_path = os.path.relpath(file_path, script_dir)
                                uuids[relative_path] = data['uuid']
                    except Exception as e:
                        print(f"警告: 无法读取 {file_path}: {e}")
                        continue
        return uuids

    def find_conflicts(self):
        """找出UUID冲突"""
        print("🔍 分析UUID冲突...")
        current_uuids = self.extract_uuids(self.project_dir)
        source_uuids = self.extract_uuids(self.source_dir)

        self.conflicts = []
        for current_file, current_uuid in current_uuids.items():
            for source_file, source_uuid in source_uuids.items():
                if current_uuid == source_uuid:
                    self.conflicts.append({
                        'uuid': current_uuid,
                        'current_file': current_file,
                        'source_file': source_file,
                        'full_path': os.path.join(self.project_dir, 'assets/script', current_file)
                    })

        print(f"📊 发现 {len(self.conflicts)} 个UUID冲突")
        return self.conflicts

    def generate_uuid_mapping(self):
        """为所有冲突的UUID生成新的映射"""
        print("🔧 生成新的UUID映射...")
        unique_uuids = set(conflict['uuid'] for conflict in self.conflicts)

        for old_uuid in unique_uuids:
            new_uuid = self.generate_new_uuid()
            self.uuid_mapping[old_uuid] = new_uuid

        print(f"✅ 生成了 {len(self.uuid_mapping)} 个新UUID")
        return self.uuid_mapping

    def backup_files(self):
        """备份原始文件"""
        backup_dir = f"{self.project_dir}/uuid_backup"
        if not os.path.exists(backup_dir):
            os.makedirs(backup_dir)

        for conflict in self.conflicts:
            src_path = conflict['full_path']
            if os.path.exists(src_path):
                backup_path = os.path.join(backup_dir, conflict['current_file'])
                os.makedirs(os.path.dirname(backup_path), exist_ok=True)
                shutil.copy2(src_path, backup_path)

        print(f"💾 备份完成: {backup_dir}")

    def replace_uuids_in_meta_files(self):
        """替换.meta文件中的UUID"""
        print("🔄 替换meta文件中的UUID...")
        replaced_count = 0

        for conflict in self.conflicts:
            file_path = conflict['full_path']
            old_uuid = conflict['uuid']
            new_uuid = self.uuid_mapping.get(old_uuid)

            if not new_uuid or not os.path.exists(file_path):
                continue

            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)

                if data.get('uuid') == old_uuid:
                    data['uuid'] = new_uuid

                    with open(file_path, 'w', encoding='utf-8') as f:
                        json.dump(data, f, ensure_ascii=False, indent=2)

                    replaced_count += 1
                    print(f"✅ 替换: {conflict['current_file']}")

            except Exception as e:
                print(f"❌ 错误: {file_path}: {e}")

        print(f"🎉 成功替换 {replaced_count} 个文件")

    def find_scene_and_prefab_references(self):
        """查找场景和预制体文件中的UUID引用"""
        print("🔍 查找场景和预制体中的UUID引用...")
        references = []

        # 搜索场景文件
        scenes_dir = os.path.join(self.project_dir, 'assets/scene')
        if os.path.exists(scenes_dir):
            for file in os.listdir(scenes_dir):
                if file.endswith('.scene'):
                    file_path = os.path.join(scenes_dir, file)
                    references.extend(self._find_uuid_in_file(file_path))

        # 搜索预制体文件
        resources_dir = os.path.join(self.project_dir, 'assets/resources')
        if os.path.exists(resources_dir):
            for root, dirs, files in os.walk(resources_dir):
                for file in files:
                    if file.endswith('.prefab'):
                        file_path = os.path.join(root, file)
                        references.extend(self._find_uuid_in_file(file_path))

        return references

    def _find_uuid_in_file(self, file_path):
        """在文件中查找UUID引用"""
        references = []
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()

            for old_uuid, new_uuid in self.uuid_mapping.items():
                if old_uuid in content:
                    references.append({
                        'file': file_path,
                        'old_uuid': old_uuid,
                        'new_uuid': new_uuid
                    })
        except Exception as e:
            print(f"警告: 无法读取 {file_path}: {e}")

        return references

    def replace_uuid_references(self):
        """替换场景和预制体文件中的UUID引用"""
        print("🔄 替换场景和预制体中的UUID引用...")
        references = self.find_scene_and_prefab_references()

        files_to_update = {}
        for ref in references:
            file_path = ref['file']
            if file_path not in files_to_update:
                files_to_update[file_path] = []
            files_to_update[file_path].append(ref)

        updated_count = 0
        for file_path, refs in files_to_update.items():
            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                for ref in refs:
                    content = content.replace(ref['old_uuid'], ref['new_uuid'])

                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(content)

                updated_count += 1
                print(f"✅ 更新引用: {os.path.basename(file_path)} ({len(refs)}处)")

            except Exception as e:
                print(f"❌ 错误: {file_path}: {e}")

        print(f"🎉 成功更新 {updated_count} 个文件中的UUID引用")

    def execute(self, backup=True):
        """执行完整的UUID替换流程"""
        print("🚀 开始UUID替换流程...")
        print("=" * 50)

        # 1. 分析冲突
        conflicts = self.find_conflicts()
        if not conflicts:
            print("✅ 没有发现UUID冲突")
            return

        # 2. 生成新UUID映射
        self.generate_uuid_mapping()

        # 3. 备份文件
        if backup:
            self.backup_files()

        # 4. 替换meta文件中的UUID
        self.replace_uuids_in_meta_files()

        # 5. 替换场景和预制体中的UUID引用
        self.replace_uuid_references()

        print("=" * 50)
        print("🎉 UUID替换完成!")
        print(f"📊 统计:")
        print(f"   - 发现冲突: {len(conflicts)} 个")
        print(f"   - 生成新UUID: {len(self.uuid_mapping)} 个")
        print(f"   - 备份目录: uuid_backup/")

def main():
    replacer = UUIDReplacer()
    replacer.execute(backup=True)

if __name__ == "__main__":
    main()