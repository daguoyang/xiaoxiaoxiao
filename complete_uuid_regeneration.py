#!/usr/bin/env python3
"""
完整UUID重生系统 - 100%原创UUID生成
基于方法一：重生 + 映射替换
"""
import os
import json
import uuid
import re
import shutil
from typing import Dict, Set, List
from datetime import datetime
import threading
from concurrent.futures import ThreadPoolExecutor
import time

class CompleteUUIDRegenerator:
    def __init__(self):
        self.project_root = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本"
        self.assets_dir = "assets"
        self.backup_dir = f"uuid_backup_complete_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # UUID映射表：旧UUID -> 新UUID
        self.uuid_mapping: Dict[str, str] = {}

        # 需要处理引用的文件扩展名
        self.reference_extensions = {'.prefab', '.scene', '.json', '.anim'}

        # 统计信息
        self.stats = {
            'meta_files_processed': 0,
            'reference_files_processed': 0,
            'uuids_generated': 0,
            'references_replaced': 0,
            'errors': []
        }

    def create_full_backup(self):
        """创建完整项目备份"""
        print("📦 创建完整项目备份...")
        backup_path = os.path.join(self.project_root, self.backup_dir)

        # 备份关键目录
        dirs_to_backup = ['assets', 'library', 'temp', 'settings']

        for dir_name in dirs_to_backup:
            src_path = os.path.join(self.project_root, dir_name)
            if os.path.exists(src_path):
                dst_path = os.path.join(backup_path, dir_name)
                shutil.copytree(src_path, dst_path, ignore_errors=True)
                print(f"  ✅ {dir_name}")

        print(f"✅ 备份完成: {self.backup_dir}")
        return backup_path

    def collect_all_uuids(self) -> Dict[str, str]:
        """收集所有现有的UUID"""
        print("🔍 收集所有现有UUID...")
        all_uuids = {}

        assets_path = os.path.join(self.project_root, self.assets_dir)

        for root, dirs, files in os.walk(assets_path):
            for file in files:
                if file.endswith('.meta'):
                    file_path = os.path.join(root, file)
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            data = json.load(f)
                            old_uuid = data.get('uuid')
                            if old_uuid:
                                all_uuids[old_uuid] = file_path
                    except Exception as e:
                        self.stats['errors'].append(f"读取UUID失败: {file_path} - {e}")

        print(f"📊 发现 {len(all_uuids)} 个UUID")
        return all_uuids

    def generate_uuid_mapping(self, existing_uuids: Dict[str, str]) -> Dict[str, str]:
        """为所有UUID生成映射表"""
        print("🎲 生成UUID映射表...")

        mapping = {}
        for old_uuid in existing_uuids.keys():
            new_uuid = str(uuid.uuid4())
            mapping[old_uuid] = new_uuid
            self.stats['uuids_generated'] += 1

        print(f"✅ 生成 {len(mapping)} 个UUID映射")
        return mapping

    def update_meta_files(self, uuid_mapping: Dict[str, str]):
        """更新所有.meta文件中的UUID"""
        print("🔧 更新.meta文件...")

        assets_path = os.path.join(self.project_root, self.assets_dir)

        def process_meta_file(file_path: str):
            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)

                old_uuid = data.get('uuid')
                if old_uuid in uuid_mapping:
                    data['uuid'] = uuid_mapping[old_uuid]

                    with open(file_path, 'w', encoding='utf-8') as f:
                        json.dump(data, f, indent=2, ensure_ascii=False)

                    self.stats['meta_files_processed'] += 1
                    if self.stats['meta_files_processed'] % 100 == 0:
                        print(f"  处理进度: {self.stats['meta_files_processed']} 个meta文件")

            except Exception as e:
                self.stats['errors'].append(f"更新meta文件失败: {file_path} - {e}")

        # 多线程处理meta文件
        meta_files = []
        for root, dirs, files in os.walk(assets_path):
            for file in files:
                if file.endswith('.meta'):
                    meta_files.append(os.path.join(root, file))

        with ThreadPoolExecutor(max_workers=4) as executor:
            executor.map(process_meta_file, meta_files)

        print(f"✅ 更新了 {self.stats['meta_files_processed']} 个meta文件")

    def update_reference_files(self, uuid_mapping: Dict[str, str]):
        """更新所有引用文件中的UUID引用"""
        print("🔗 更新引用文件...")

        assets_path = os.path.join(self.project_root, self.assets_dir)

        def process_reference_file(file_path: str):
            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                original_content = content
                replacements = 0

                # 替换所有UUID引用
                for old_uuid, new_uuid in uuid_mapping.items():
                    if old_uuid in content:
                        content = content.replace(old_uuid, new_uuid)
                        replacements += 1

                if replacements > 0:
                    with open(file_path, 'w', encoding='utf-8') as f:
                        f.write(content)

                    self.stats['reference_files_processed'] += 1
                    self.stats['references_replaced'] += replacements

                    if self.stats['reference_files_processed'] % 50 == 0:
                        print(f"  处理进度: {self.stats['reference_files_processed']} 个引用文件")

            except Exception as e:
                self.stats['errors'].append(f"更新引用文件失败: {file_path} - {e}")

        # 收集需要处理的引用文件
        reference_files = []
        for root, dirs, files in os.walk(assets_path):
            for file in files:
                file_ext = os.path.splitext(file)[1]
                if file_ext in self.reference_extensions:
                    reference_files.append(os.path.join(root, file))

        print(f"📋 找到 {len(reference_files)} 个引用文件")

        # 多线程处理引用文件
        with ThreadPoolExecutor(max_workers=4) as executor:
            executor.map(process_reference_file, reference_files)

        print(f"✅ 更新了 {self.stats['reference_files_processed']} 个引用文件")
        print(f"🔄 替换了 {self.stats['references_replaced']} 个UUID引用")

    def clean_caches(self):
        """清理Cocos Creator缓存"""
        print("🧹 清理缓存...")

        cache_dirs = ['library', 'temp']
        for cache_dir in cache_dirs:
            cache_path = os.path.join(self.project_root, cache_dir)
            if os.path.exists(cache_path):
                shutil.rmtree(cache_path)
                print(f"  ✅ 删除 {cache_dir}")

        print("✅ 缓存清理完成")

    def save_mapping_log(self, uuid_mapping: Dict[str, str]):
        """保存UUID映射日志"""
        log_path = os.path.join(self.project_root, f"uuid_mapping_log_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json")

        with open(log_path, 'w', encoding='utf-8') as f:
            json.dump(uuid_mapping, f, indent=2, ensure_ascii=False)

        print(f"📝 映射日志已保存: {os.path.basename(log_path)}")

    def regenerate_all_uuids(self):
        """执行完整的UUID重生流程"""
        print("🚀 开始完整UUID重生流程")
        print("=" * 80)

        start_time = time.time()

        try:
            # 1. 创建完整备份
            backup_path = self.create_full_backup()

            # 2. 收集现有UUID
            existing_uuids = self.collect_all_uuids()

            # 3. 生成映射表
            self.uuid_mapping = self.generate_uuid_mapping(existing_uuids)

            # 4. 更新meta文件
            self.update_meta_files(self.uuid_mapping)

            # 5. 更新引用文件
            self.update_reference_files(self.uuid_mapping)

            # 6. 保存映射日志
            self.save_mapping_log(self.uuid_mapping)

            # 7. 清理缓存
            self.clean_caches()

            end_time = time.time()
            duration = end_time - start_time

            # 输出统计结果
            self.print_final_stats(duration)

            return True

        except Exception as e:
            print(f"❌ 重生流程失败: {e}")
            self.stats['errors'].append(f"主流程错误: {e}")
            return False

    def print_final_stats(self, duration: float):
        """输出最终统计结果"""
        print("\n" + "=" * 80)
        print("🎉 UUID重生完成！")
        print("=" * 80)

        print(f"⏱️  执行时间: {duration:.2f} 秒")
        print(f"🎲 生成UUID: {self.stats['uuids_generated']} 个")
        print(f"📁 处理meta文件: {self.stats['meta_files_processed']} 个")
        print(f"🔗 处理引用文件: {self.stats['reference_files_processed']} 个")
        print(f"🔄 替换引用: {self.stats['references_replaced']} 个")

        if self.stats['errors']:
            print(f"⚠️  错误数量: {len(self.stats['errors'])}")
            print("前5个错误:")
            for error in self.stats['errors'][:5]:
                print(f"  - {error}")
        else:
            print("✅ 无错误")

        print(f"\n📦 备份位置: {self.backup_dir}")
        print(f"📝 映射日志: uuid_mapping_log_*.json")

        print("\n🚨 下一步操作:")
        print("1. 在Cocos Creator中重新打开项目")
        print("2. 等待重新导入和编译完成")
        print("3. 测试所有功能是否正常")
        print("4. 如有问题，从备份中恢复")

def main():
    print("🛡️ 完整UUID重生系统")
    print("=" * 80)
    print("⚠️  警告: 此操作将修改所有UUID，请确保已备份项目！")

    regenerator = CompleteUUIDRegenerator()

    # 确认执行
    print(f"\n📂 项目路径: {regenerator.project_root}")
    print(f"📦 备份将保存到: {regenerator.backup_dir}")

    # 直接执行（在脚本环境中）
    print("\n🚀 开始执行...")
    success = regenerator.regenerate_all_uuids()

    if success:
        print("\n🎉 UUID重生成功完成！")
        print("现在所有UUID都是100%原创的！")
    else:
        print("\n❌ UUID重生失败，请检查错误信息")

if __name__ == "__main__":
    main()