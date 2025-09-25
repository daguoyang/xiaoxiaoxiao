#!/usr/bin/env python3
"""
扩展的超级保守UUID替换工具
"""
import os
import json
import uuid
import re
import shutil
from typing import Dict, List, Set
from datetime import datetime

class ExpandedSafeUUIDReplacer:
    def __init__(self):
        self.current_project = "assets/"
        self.source_project = "糖果消消乐-经典三消3.8 5/assets/"
        self.backup_dir = f"uuid_backup_expanded_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # 扩展的安全文件模式
        self.safe_patterns = [
            # 确认安全的资源
            'res/particles/',    # 粒子效果
            'res/anim/',        # 动画文件
            'res/font/',        # 字体文件
            'res/oldui/wxagency/', # 微信代理相关旧UI
            'compressPng.bat',   # 工具脚本
            'pngquant.exe',     # 工具脚本

            # 新增的相对安全模式
            '.anim',            # 动画文件
            '.plist',           # 粒子配置文件
            '.ttf',             # 字体文件
            '.bat',             # 批处理文件
            '.exe',             # 可执行文件
        ]

        # 严格禁止模式（微信小游戏敏感）
        self.forbidden_patterns = [
            '/ui/',           # UI路径下的所有文件
            '/script/',       # 脚本文件
            '/prefab/',       # 预制体
            '/scene/',        # 场景
            'Sprite/',        # UI精灵
            'Btn',            # 按钮
            'Panel',          # 面板
            'close',          # 关闭
            'frame',          # 框架
            'loading',        # 加载
            'home/',          # 主页
            'game/',          # 游戏
            '.png.meta',      # PNG图片（可能被UI引用）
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
            print(f"       {old_uuid[:8]}...{old_uuid[-8:]} -> {new_uuid[:8]}...{new_uuid[-8:]}")
            return True
        except Exception as e:
            print(f"    ❌ 失败: {file_path} - {e}")
            return False

    def is_expanded_safe(self, relative_path: str) -> bool:
        """扩展的安全检查"""
        # 必须匹配安全模式之一
        safe_match = any(pattern in relative_path for pattern in self.safe_patterns)
        if not safe_match:
            return False

        # 绝对不能匹配禁止模式
        forbidden_match = any(pattern in relative_path for pattern in self.forbidden_patterns)
        if forbidden_match:
            return False

        return True

    def analyze_expanded_safe_conflicts(self):
        """分析扩展安全的冲突文件"""
        print("🔍 扩展安全分析：寻找更多确认安全的资源文件...")

        # 收集冲突文件的逻辑（复用之前的代码）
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

        # 找出冲突
        conflicts = []
        for relative_path in source_uuids:
            if relative_path in current_uuids:
                if current_uuids[relative_path]['uuid'] == source_uuids[relative_path]:
                    conflicts.append({
                        'path': relative_path,
                        'full_path': current_uuids[relative_path]['full_path'],
                        'uuid': current_uuids[relative_path]['uuid']
                    })

        # 筛选扩展安全文件
        safe_conflicts = []
        for conflict in conflicts:
            if self.is_expanded_safe(conflict['path']):
                safe_conflicts.append(conflict)

        return safe_conflicts

    def replace_expanded_safe_uuids(self, limit: int = 20):
        """替换扩展安全的UUID"""
        safe_conflicts = self.analyze_expanded_safe_conflicts()

        if not safe_conflicts:
            print("😊 没有发现更多安全文件")
            return 0

        conflicts_to_process = safe_conflicts[:limit]
        print(f"\n🔧 修改扩展安全文件 ({len(conflicts_to_process)}个)")

        success_count = 0
        for conflict in conflicts_to_process:
            new_uuid = str(uuid.uuid4())
            if self.update_uuid_in_meta(conflict['full_path'], new_uuid):
                success_count += 1

        return success_count

def main():
    replacer = ExpandedSafeUUIDReplacer()

    print("🛡️ 扩展超级保守UUID替换工具")
    print("=" * 60)

    safe_conflicts = replacer.analyze_expanded_safe_conflicts()

    print(f"\n📊 扩展安全文件统计:")
    print(f"  安全资源文件: {len(safe_conflicts)}个")

    if len(safe_conflicts) == 0:
        print("\n✅ 没有找到更多安全文件，当前策略已经很保守了")
        return

    print(f"\n📋 安全文件预览:")
    for i, conflict in enumerate(safe_conflicts[:15]):
        print(f"   {i+1}. {conflict['path']}")

    # 创建备份
    if os.path.exists(replacer.backup_dir):
        shutil.rmtree(replacer.backup_dir)

    print(f"\n📦 创建备份: {replacer.backup_dir}")
    shutil.copytree('assets/', os.path.join(replacer.backup_dir, 'assets'))

    # 执行修改
    success_count = replacer.replace_expanded_safe_uuids(20)

    print(f"\n✅ 完成修改: {success_count}个文件")
    print(f"📊 当前总进度: 已修改约{20+7+success_count}个UUID")

if __name__ == "__main__":
    main()