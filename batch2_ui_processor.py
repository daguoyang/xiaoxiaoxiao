#!/usr/bin/env python3
"""
第二批UI处理工具 - 挑选最独立的40-50个UI资源
"""
import os
import json
import uuid
import shutil
from typing import Dict, List
from datetime import datetime

class Batch2UIProcessor:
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

    def get_ui_conflicts(self):
        """获取所有UI冲突文件"""
        print("🔍 获取UI冲突列表...")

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

        # 找出UI相关冲突
        ui_conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    if '/ui/' in relative_path and not '/prefab/' in relative_path:
                        ui_conflicts.append({
                            'path': relative_path,
                            'full_path': current_uuids[relative_path]['full_path'],
                            'uuid': current_uuids[relative_path]['uuid'],
                            'independence_score': self.calculate_independence_score(relative_path)
                        })

        # 按独立性评分排序
        ui_conflicts.sort(key=lambda x: x['independence_score'], reverse=True)

        return ui_conflicts

    def calculate_independence_score(self, path: str) -> int:
        """计算UI文件的独立性评分（越高越安全）"""
        score = 0

        # 基础图片资源 (+5)
        if path.endswith('.png.meta') or path.endswith('.jpg.meta'):
            score += 5

        # 安全目录 (+3)
        safe_dirs = ['/bg/', '/icon/', '/texture/', '/particle/']
        if any(safe_dir in path for safe_dir in safe_dirs):
            score += 3

        # 背景相关 (+2)
        if any(keyword in path.lower() for keyword in ['bg_', 'background', 'texture']):
            score += 2

        # 图标相关 (+2)
        if any(keyword in path.lower() for keyword in ['icon_', 'ico_', 'btn_']):
            score += 2

        # 装饰性元素 (+1)
        if any(keyword in path.lower() for keyword in ['star', 'light', 'glow', 'effect']):
            score += 1

        # 危险信号 (-2)
        if any(keyword in path.lower() for keyword in ['main', 'game', 'ui', 'panel', 'view']):
            score -= 2

        # 非常危险 (-5)
        if any(keyword in path.lower() for keyword in ['loading', 'start', 'home']):
            score -= 5

        return max(0, score)  # 确保不为负数

    def select_safest_ui_files(self, ui_conflicts: List[dict], target_count: int = 45) -> List[dict]:
        """选择最安全的UI文件"""
        print(f"🎯 从 {len(ui_conflicts)} 个UI冲突中选择最安全的 {target_count} 个...")

        # 显示前10个最安全的文件
        print(f"\n📊 独立性评分排行 (前10):")
        for i, conflict in enumerate(ui_conflicts[:10]):
            score = conflict['independence_score']
            filename = os.path.basename(conflict['path'])
            print(f"  {i+1}. {filename} (评分: {score})")

        # 只选择评分>=2的文件，并限制数量
        safe_files = [c for c in ui_conflicts if c['independence_score'] >= 2][:target_count]

        print(f"\n✅ 选中 {len(safe_files)} 个文件 (评分>=2)")
        return safe_files

    def process_batch2(self, selected_files: List[dict]) -> int:
        """处理第二批UI文件"""
        if not selected_files:
            print(f"📭 第二批: 无文件需要处理")
            return 0

        print(f"\n🔧 第二批 - 独立UI资源 ({len(selected_files)}个文件)")

        # 创建备份
        backup_dir = f"uuid_backup_batch2_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        shutil.copytree('assets/', os.path.join(backup_dir, 'assets'))
        print(f"📦 备份: {backup_dir}")

        success_count = 0
        for i, conflict in enumerate(selected_files):
            new_uuid = str(uuid.uuid4())
            filename = os.path.basename(conflict['path'])
            score = conflict['independence_score']

            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1
                print(f"    ✅ {i+1}/{len(selected_files)} {filename} (评分:{score})")
            else:
                print(f"    ❌ {i+1}/{len(selected_files)} {filename} (评分:{score})")

        print(f"✅ 第二批完成: {success_count}/{len(selected_files)}")
        return success_count

def main():
    processor = Batch2UIProcessor()

    print("🚀 第二批：处理最独立的UI资源")
    print("=" * 60)

    # 获取UI冲突并智能选择
    ui_conflicts = processor.get_ui_conflicts()
    selected_files = processor.select_safest_ui_files(ui_conflicts, target_count=45)

    if not selected_files:
        print("😊 没有找到足够安全的UI文件")
        return

    print(f"\n📋 即将处理的文件类型分析:")
    png_count = sum(1 for f in selected_files if f['path'].endswith('.png.meta'))
    jpg_count = sum(1 for f in selected_files if f['path'].endswith('.jpg.meta'))
    other_count = len(selected_files) - png_count - jpg_count

    print(f"  PNG图片: {png_count} 个")
    print(f"  JPG图片: {jpg_count} 个")
    print(f"  其他文件: {other_count} 个")

    # 执行处理
    processor.process_batch2(selected_files)

    print(f"\n📋 接下来的步骤:")
    print(f"1. 测试游戏UI显示是否正常")
    print(f"2. 特别注意背景、图标、按钮等元素")
    print(f"3. 如果正常，继续第三批处理")

if __name__ == "__main__":
    main()