#!/usr/bin/env python3
"""
改进的UUID分析工具 - 修复分类错误
"""
import os
import json
import uuid
import re
import shutil
from typing import Dict, List, Set
from datetime import datetime

class ImprovedUUIDAnalyzer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"

    def extract_uuid_from_meta(self, file_path: str) -> str:
        """从meta文件中提取UUID"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return data.get('uuid', None)
        except:
            return None

    def find_all_prefab_references(self) -> Dict[str, Set[str]]:
        """查找所有prefab文件中的资源引用"""
        all_refs = {}

        for root, dirs, files in os.walk('assets/'):
            for file in files:
                if file.endswith('.prefab'):
                    file_path = os.path.join(root, file)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            content = f.read()

                        # 查找所有UUID引用
                        uuid_refs = re.findall(r'"uuid":\s*"([a-f0-9-]{36})"', content)
                        if uuid_refs:
                            all_refs[file_path] = set(uuid_refs)
                    except:
                        continue

        return all_refs

    def analyze_conflicts_improved(self):
        """改进的冲突分析"""
        print("🔍 改进的UUID冲突分析...")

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

        # 获取所有prefab引用
        prefab_refs = self.find_all_prefab_references()
        all_referenced_uuids = set()
        for refs in prefab_refs.values():
            all_referenced_uuids.update(refs)

        # 改进分类
        risk_levels = {
            'truly_safe': [],      # 真正安全：无任何引用的纯资源
            'image_referenced': [], # 被prefab引用的图片资源
            'script_safe': [],     # 无prefab引用的脚本文件
            'script_dangerous': [], # 被prefab引用的脚本文件
            'critical_system': []  # 关键系统文件
        }

        for conflict in conflicts:
            uuid_val = conflict['uuid']
            path = conflict['path']

            # 检查是否被prefab引用
            is_referenced = uuid_val in all_referenced_uuids

            if path.endswith('.ts.meta'):
                # 脚本文件
                if is_referenced:
                    risk_levels['script_dangerous'].append(conflict)
                elif any(keyword in path for keyword in ['core/', 'app.ts', 'main', 'loading']):
                    risk_levels['critical_system'].append(conflict)
                else:
                    risk_levels['script_safe'].append(conflict)
            else:
                # 资源文件
                if is_referenced:
                    risk_levels['image_referenced'].append(conflict)
                else:
                    risk_levels['truly_safe'].append(conflict)

        return risk_levels, len(conflicts)

def main():
    analyzer = ImprovedUUIDAnalyzer()

    print("🛡️ 改进的UUID冲突分析")
    print("=" * 60)

    risk_levels, total_conflicts = analyzer.analyze_conflicts_improved()

    print(f"\n📊 改进后的风险分级:")
    print(f"  🟢 真正安全(无引用资源): {len(risk_levels['truly_safe'])}个")
    print(f"  🟡 图片被引用: {len(risk_levels['image_referenced'])}个")
    print(f"  🟠 脚本安全: {len(risk_levels['script_safe'])}个")
    print(f"  🔴 脚本危险: {len(risk_levels['script_dangerous'])}个")
    print(f"  ⚫ 系统关键: {len(risk_levels['critical_system'])}个")

    print(f"\n💡 修改建议:")
    print("1. 只修改'真正安全'级别 - 零风险")
    print("2. '图片被引用'级别需要同步更新prefab")
    print("3. '脚本'级别需要检查组件引用")
    print("4. 系统关键文件谨慎修改")

    # 显示第2批次的问题文件
    problem_files = ['Btn3.png.meta', 'Btn2.png.meta', 'Panel1.png.meta', 'close.png.meta', 'close2.png.meta']
    print(f"\n🚨 第2批次问题分析:")
    for file in problem_files:
        for level, conflicts in risk_levels.items():
            if any(file in c['path'] for c in conflicts):
                print(f"  {file} -> {level}")
                break

if __name__ == "__main__":
    main()