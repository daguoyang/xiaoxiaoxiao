#!/usr/bin/env python3
"""
安全的UUID替换工具
基于深入分析loading机制后的设计
"""
import os
import json
import uuid
import re
import shutil
from typing import Dict, List, Set
from datetime import datetime

class SafeUUIDReplacer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"
        self.backup_dir = f"uuid_backup_safe_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # 分类文件，按风险等级
        self.risk_levels = {
            'safe': [],      # 纯资源文件，无prefab引用
            'medium': [],    # 脚本文件，但非关键系统
            'high': [],      # 关键系统脚本文件
            'critical': []   # 有prefab引用的脚本文件
        }

    def extract_uuid_from_meta(self, file_path: str) -> str:
        """从meta文件中提取UUID"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def update_uuid_in_meta(self, file_path: str, new_uuid: str) -> bool:
        """更新meta文件中的UUID"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)

            old_uuid = data.get('uuid')
            data['uuid'] = new_uuid

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

            print(f"    UUID更新: {os.path.basename(file_path)}")
            print(f"      {old_uuid} -> {new_uuid}")
            return True
        except Exception as e:
            print(f"    ❌ 更新失败: {file_path} - {e}")
            return False

    def analyze_conflicts(self):
        """分析UUID冲突并按风险分类"""
        print("🔍 分析UUID冲突和风险等级...")

        # 收集当前项目的UUID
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

        # 收集源码项目的UUID
        source_uuids = {}
        for root, dirs, files in os.walk(self.source_project):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.source_project)
                    uuid_val = self.extract_uuid_from_meta(file_path)
                    if uuid_val:
                        source_uuids[relative_path] = uuid_val

        # 找出冲突文件
        conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    conflicts.append({
                        'path': relative_path,
                        'full_path': current_uuids[relative_path]['full_path'],
                        'uuid': current_uuids[relative_path]['uuid']
                    })

        # 按风险等级分类
        prefab_references = self.find_prefab_script_references()

        for conflict in conflicts:
            path = conflict['path']

            if path.endswith('.ts.meta'):
                # 检查是否被prefab引用
                script_name = path.replace('.meta', '')
                has_prefab_ref = any(script_name in refs for refs in prefab_references.values())

                if has_prefab_ref:
                    # 检查是否是关键系统文件
                    if any(keyword in path for keyword in ['loading', 'main', 'app.ts', 'view']):
                        self.risk_levels['critical'].append(conflict)
                    else:
                        self.risk_levels['critical'].append(conflict)
                else:
                    # 检查是否是关键系统文件
                    if any(keyword in path for keyword in ['core/', 'app.ts', 'main']):
                        self.risk_levels['high'].append(conflict)
                    else:
                        self.risk_levels['medium'].append(conflict)
            else:
                # 纯资源文件
                self.risk_levels['safe'].append(conflict)

        return len(conflicts)

    def find_prefab_script_references(self) -> Dict[str, List[str]]:
        """找出prefab文件对脚本的引用关系"""
        references = {}

        for root, dirs, files in os.walk('assets/'):
            for file in files:
                if file.endswith('.prefab'):
                    file_path = os.path.join(root, file)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()

                        # 查找脚本引用
                        script_refs = re.findall(r'"__type__":\s*"([a-f0-9]{5}[A-Za-z0-9+/]+)"', content)
                        if script_refs:
                            references[file_path] = script_refs
                    except:
                        continue

        return references

    def create_backup(self):
        """创建备份"""
        if os.path.exists(self.backup_dir):
            shutil.rmtree(self.backup_dir)

        print(f"📦 创建备份到: {self.backup_dir}")

        # 只备份可能修改的文件
        backup_paths = ['assets/']
        for backup_path in backup_paths:
            if os.path.exists(backup_path):
                dest_path = os.path.join(self.backup_dir, backup_path)
                shutil.copytree(backup_path, dest_path)

        print("✅ 备份完成")

    def replace_uuids_by_level(self, level: str, limit: int = 50):
        """按风险等级替换UUID"""
        if level not in self.risk_levels:
            print(f"❌ 无效的风险等级: {level}")
            return 0

        conflicts = self.risk_levels[level][:limit]
        if not conflicts:
            print(f"✅ {level}级别没有需要修改的文件")
            return 0

        print(f"\n🔧 开始修改{level}级别的UUID ({len(conflicts)}个文件)")

        success_count = 0
        for conflict in conflicts:
            new_uuid = str(uuid.uuid4())
            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1

        print(f"✅ {level}级别修改完成: {success_count}/{len(conflicts)}")
        return success_count

    def test_loading(self):
        """提醒测试loading功能"""
        print("\n🧪 请测试loading功能:")
        print("1. 在Cocos Creator中打开项目")
        print("2. 运行项目查看loading页面是否正常")
        print("3. 如有问题，立即从备份恢复")
        print("4. 确认无问题后继续下一批次")

def main():
    replacer = SafeUUIDReplacer()

    print("🛡️ 安全UUID替换工具")
    print("=" * 50)

    # 分析冲突
    total_conflicts = replacer.analyze_conflicts()

    print(f"\n📊 风险等级统计:")
    for level, conflicts in replacer.risk_levels.items():
        risk_desc = {
            'safe': '安全(纯资源)',
            'medium': '中等(一般脚本)',
            'high': '高危(核心脚本)',
            'critical': '极危(prefab引用)'
        }
        print(f"  {risk_desc[level]}: {len(conflicts)}个")

    print(f"\n💡 推荐修改策略:")
    print("1. 先修改'safe'级别(纯资源文件)")
    print("2. 然后修改'medium'级别(一般脚本)")
    print("3. 最后谨慎修改'high'和'critical'级别")

    # 创建备份
    replacer.create_backup()

    # 自动开始修改safe级别
    print("\n🚀 开始修改safe级别的UUID...")
    replacer.replace_uuids_by_level('safe', 20)
    replacer.test_loading()

if __name__ == "__main__":
    main()