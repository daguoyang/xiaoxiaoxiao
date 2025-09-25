#!/usr/bin/env python3
"""
完整的UUID替换工具
同时处理.meta文件和.prefab文件中的脚本组件引用
"""

import os
import json
import uuid
import shutil
import base64
import re
from pathlib import Path

class ComprehensiveUUIDReplacer:
    def __init__(self, project_dir='.', source_dir='糖果消消乐-经典三消3.8 5'):
        self.project_dir = project_dir
        self.source_dir = source_dir
        self.conflicts = []
        self.uuid_mapping = {}
        self.encoding_mapping = {}  # 存储UUID到Base64编码的映射

    def generate_new_uuid(self):
        """生成新的UUID"""
        return str(uuid.uuid4())

    def uuid_to_base64(self, uuid_str):
        """将UUID转换为Cocos Creator的Base64编码格式"""
        hex_str = uuid_str.replace('-', '')
        uuid_bytes = bytes.fromhex(hex_str)
        encoded = base64.b64encode(uuid_bytes).decode('ascii').rstrip('=')
        return encoded

    def base64_to_uuid(self, encoded_str):
        """将Base64编码转换回UUID格式"""
        try:
            # 添加必要的填充
            while len(encoded_str) % 4 != 0:
                encoded_str += '='
            decoded_bytes = base64.b64decode(encoded_str)
            decoded_hex = decoded_bytes.hex()
            uuid_format = f'{decoded_hex[:8]}-{decoded_hex[8:12]}-{decoded_hex[12:16]}-{decoded_hex[16:20]}-{decoded_hex[20:32]}'
            return uuid_format
        except:
            return None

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
        print("🔧 生成新的UUID映射和编码映射...")
        unique_uuids = set(conflict['uuid'] for conflict in self.conflicts)

        for old_uuid in unique_uuids:
            new_uuid = self.generate_new_uuid()
            self.uuid_mapping[old_uuid] = new_uuid

            # 同时生成编码映射
            old_encoding = self.uuid_to_base64(old_uuid)
            new_encoding = self.uuid_to_base64(new_uuid)
            self.encoding_mapping[old_encoding] = new_encoding

        print(f"✅ 生成了 {len(self.uuid_mapping)} 个新UUID")
        print(f"✅ 生成了 {len(self.encoding_mapping)} 个编码映射")
        return self.uuid_mapping

    def backup_files(self):
        """备份原始文件"""
        backup_dir = f"{self.project_dir}/uuid_backup_comprehensive"
        if not os.path.exists(backup_dir):
            os.makedirs(backup_dir)

        # 备份meta文件
        for conflict in self.conflicts:
            src_path = conflict['full_path']
            if os.path.exists(src_path):
                backup_path = os.path.join(backup_dir, 'meta', conflict['current_file'])
                os.makedirs(os.path.dirname(backup_path), exist_ok=True)
                shutil.copy2(src_path, backup_path)

        # 备份所有预制体文件
        prefab_dir = os.path.join(self.project_dir, 'assets/resources/prefab')
        if os.path.exists(prefab_dir):
            backup_prefab_dir = os.path.join(backup_dir, 'prefab')
            os.makedirs(backup_prefab_dir, exist_ok=True)
            for root, dirs, files in os.walk(prefab_dir):
                for file in files:
                    if file.endswith('.prefab'):
                        src_file = os.path.join(root, file)
                        rel_path = os.path.relpath(src_file, prefab_dir)
                        backup_file = os.path.join(backup_prefab_dir, rel_path)
                        os.makedirs(os.path.dirname(backup_file), exist_ok=True)
                        shutil.copy2(src_file, backup_file)

        # 备份场景文件
        scene_dir = os.path.join(self.project_dir, 'assets/scene')
        if os.path.exists(scene_dir):
            backup_scene_dir = os.path.join(backup_dir, 'scene')
            os.makedirs(backup_scene_dir, exist_ok=True)
            for file in os.listdir(scene_dir):
                if file.endswith('.scene'):
                    src_file = os.path.join(scene_dir, file)
                    backup_file = os.path.join(backup_scene_dir, file)
                    shutil.copy2(src_file, backup_file)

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

        print(f"🎉 成功替换 {replaced_count} 个meta文件")

    def fix_prefab_script_references(self):
        """修复预制体文件中的脚本组件引用"""
        print("🔧 修复预制体文件中的脚本组件引用...")

        prefab_files = []
        prefab_dir = os.path.join(self.project_dir, 'assets/resources/prefab')
        if os.path.exists(prefab_dir):
            for root, dirs, files in os.walk(prefab_dir):
                for file in files:
                    if file.endswith('.prefab'):
                        prefab_files.append(os.path.join(root, file))

        fixed_count = 0
        for prefab_path in prefab_files:
            try:
                with open(prefab_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                original_content = content
                replacements = 0

                # 替换所有的编码映射
                for old_encoding, new_encoding in self.encoding_mapping.items():
                    if old_encoding in content:
                        content = content.replace(old_encoding, new_encoding)
                        replacements += 1
                        print(f"   📝 替换编码: {old_encoding} -> {new_encoding}")

                if replacements > 0:
                    with open(prefab_path, 'w', encoding='utf-8') as f:
                        f.write(content)
                    print(f"✅ 修复: {os.path.basename(prefab_path)} ({replacements}处)")
                    fixed_count += 1

            except Exception as e:
                print(f"❌ 处理 {prefab_path} 失败: {e}")

        print(f"🎉 修复了 {fixed_count} 个预制体文件")

    def fix_scene_script_references(self):
        """修复场景文件中的脚本组件引用"""
        print("🔧 修复场景文件中的脚本组件引用...")

        scene_files = []
        scene_dir = os.path.join(self.project_dir, 'assets/scene')
        if os.path.exists(scene_dir):
            for file in os.listdir(scene_dir):
                if file.endswith('.scene'):
                    scene_files.append(os.path.join(scene_dir, file))

        fixed_count = 0
        for scene_path in scene_files:
            try:
                with open(scene_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                original_content = content
                replacements = 0

                # 替换UUID引用
                for old_uuid, new_uuid in self.uuid_mapping.items():
                    if old_uuid in content:
                        content = content.replace(old_uuid, new_uuid)
                        replacements += 1

                if replacements > 0:
                    with open(scene_path, 'w', encoding='utf-8') as f:
                        f.write(content)
                    print(f"✅ 修复: {os.path.basename(scene_path)} ({replacements}处)")
                    fixed_count += 1

            except Exception as e:
                print(f"❌ 处理 {scene_path} 失败: {e}")

        print(f"🎉 修复了 {fixed_count} 个场景文件")

    def verify_loading_components(self):
        """特别验证loading相关组件的正确性"""
        print("🔍 验证loading组件的正确性...")

        # 检查loadingViewCmpt.ts.meta
        loading_meta_path = os.path.join(self.project_dir, 'assets/script/game/ui/loadingViewCmpt.ts.meta')
        if os.path.exists(loading_meta_path):
            with open(loading_meta_path, 'r', encoding='utf-8') as f:
                meta_data = json.load(f)
                loading_uuid = meta_data.get('uuid')
                loading_encoding = self.uuid_to_base64(loading_uuid)
                print(f"✅ LoadingViewCmpt UUID: {loading_uuid}")
                print(f"✅ LoadingViewCmpt 编码: {loading_encoding}")

                # 检查loadingView.prefab中是否有对应的引用
                loading_prefab_path = os.path.join(self.project_dir, 'assets/resources/prefab/ui/loadingView.prefab')
                if os.path.exists(loading_prefab_path):
                    with open(loading_prefab_path, 'r', encoding='utf-8') as f:
                        prefab_content = f.read()

                    if loading_encoding in prefab_content:
                        print("✅ Loading预制体中包含正确的脚本组件引用")
                    else:
                        print("❌ Loading预制体中缺少脚本组件引用，需要手动添加")
                        return False

        return True

    def execute(self, backup=True):
        """执行完整的UUID替换流程"""
        print("🚀 开始完整的UUID替换流程...")
        print("=" * 60)

        # 1. 分析冲突
        conflicts = self.find_conflicts()
        if not conflicts:
            print("✅ 没有发现UUID冲突")
            return

        # 2. 生成新UUID映射和编码映射
        self.generate_uuid_mapping()

        # 3. 备份文件
        if backup:
            self.backup_files()

        # 4. 替换meta文件中的UUID
        self.replace_uuids_in_meta_files()

        # 5. 修复预制体中的脚本组件引用
        self.fix_prefab_script_references()

        # 6. 修复场景文件中的脚本组件引用
        self.fix_scene_script_references()

        # 7. 验证loading组件
        loading_ok = self.verify_loading_components()

        print("=" * 60)
        print("🎉 完整UUID替换完成!")
        print(f"📊 统计:")
        print(f"   - 发现冲突: {len(conflicts)} 个")
        print(f"   - 生成新UUID: {len(self.uuid_mapping)} 个")
        print(f"   - 生成编码映射: {len(self.encoding_mapping)} 个")
        print(f"   - 备份目录: uuid_backup_comprehensive/")
        print(f"   - Loading组件: {'✅ 正常' if loading_ok else '❌ 需要检查'}")

def main():
    replacer = ComprehensiveUUIDReplacer()
    replacer.execute(backup=True)

if __name__ == "__main__":
    main()