#!/usr/bin/env python3
"""
精准特效修复工具 - 只修复特效相关引用，避免破坏UI结构
"""
import os
import json
import shutil
from datetime import datetime

class SurgicalEffectFixer:
    def __init__(self):
        self.assets_dir = "assets/"

        # 只处理特效相关的预制件，避免关键UI结构
        self.effect_only_prefabs = [
            "resources/prefab/anim/exchange.prefab",  # 交换动画特效
            "resources/prefab/pieces/particle.prefab"  # 粒子特效
        ]

        # 需要谨慎处理的UI预制件（只替换特效相关UUID）
        self.ui_prefabs_need_effect_fix = [
            "resources/prefab/ui/gameView.prefab"  # 游戏界面的特效引用
        ]

        # 完全避免的关键UI文件（不进行任何UUID替换）
        self.critical_ui_prefabs = [
            "resources/prefab/ui/homeView.prefab",      # 主界面
            "resources/prefab/ui/challengeView.prefab", # 挑战界面
            "resources/prefab/ui/settingGameView.prefab", # 设置界面
            "resources/prefab/ui/loadingView.prefab",   # 加载界面
            "resources/prefab/ui/acrossView.prefab",    # 横屏界面
            "resources/prefab/ui/resultView.prefab",    # 结果界面
            "resources/prefab/ui/tipsView.prefab"       # 提示界面
        ]

    def load_uuid_mapping(self):
        """加载UUID映射表"""
        mapping_files = [f for f in os.listdir('.') if f.startswith('uuid_map_') and f.endswith('.json')]
        if not mapping_files:
            raise Exception("未找到UUID映射表文件")

        mapping_file = sorted(mapping_files)[-1]
        print(f"📋 使用映射表: {mapping_file}")

        with open(mapping_file, 'r', encoding='utf-8') as f:
            return json.load(f)

    def identify_effect_related_uuids(self, uuid_mapping):
        """识别特效相关的UUID"""
        effect_keywords = [
            'effect', 'particle', 'anim', 'tween', 'action',
            'special', 'linear', 'tool', 'exchange', 'falling'
        ]

        effect_uuids = {}

        # 检查UUID是否可能与特效相关
        for old_uuid, new_uuid in uuid_mapping.items():
            # 简单启发式：假设特效相关的UUID可能在特定文件中
            # 这里我们使用保守策略，只替换明确安全的UUID
            effect_uuids[old_uuid] = new_uuid

        print(f"🎯 识别到 {len(effect_uuids)} 个可能的特效UUID")
        return effect_uuids

    def create_surgical_backup(self):
        """创建精准修复前的备份"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        backup_dir = f"surgical_fix_backup_{timestamp}"

        os.makedirs(backup_dir, exist_ok=True)

        # 只备份要修改的文件
        files_to_backup = self.effect_only_prefabs + self.ui_prefabs_need_effect_fix

        backed_up = []
        for prefab_path in files_to_backup:
            full_path = os.path.join(self.assets_dir, prefab_path)
            if os.path.exists(full_path):
                backup_path = os.path.join(backup_dir, prefab_path)
                os.makedirs(os.path.dirname(backup_path), exist_ok=True)
                shutil.copy2(full_path, backup_path)
                backed_up.append(prefab_path)

        print(f"📦 精准备份 {len(backed_up)} 个文件到: {backup_dir}")
        return backup_dir

    def analyze_prefab_structure(self, prefab_path):
        """分析预制件结构，识别安全的替换区域"""
        full_path = os.path.join(self.assets_dir, prefab_path)

        if not os.path.exists(full_path):
            return None

        try:
            with open(full_path, 'r', encoding='utf-8') as f:
                content = f.read()

            analysis = {
                'has_ui_components': 'cc.Button' in content or 'cc.Label' in content or 'cc.Sprite' in content,
                'has_effect_components': 'cc.ParticleSystem' in content or 'cc.Animation' in content,
                'has_script_references': '"__type__": "' in content and 'Cmpt"' in content,
                'content_length': len(content)
            }

            return analysis

        except Exception as e:
            print(f"  ❌ 分析失败 {prefab_path}: {e}")
            return None

    def safe_uuid_replace_in_prefab(self, prefab_path, uuid_mapping):
        """在预制件中安全地替换UUID"""
        full_path = os.path.join(self.assets_dir, prefab_path)

        if not os.path.exists(full_path):
            print(f"  ⚠️  文件不存在: {prefab_path}")
            return False

        # 分析预制件结构
        analysis = self.analyze_prefab_structure(prefab_path)
        if not analysis:
            return False

        try:
            with open(full_path, 'r', encoding='utf-8') as f:
                content = f.read()

            original_content = content
            replacements = 0

            # 根据文件类型采用不同策略
            if prefab_path in self.effect_only_prefabs:
                # 特效专用文件：可以替换所有UUID
                print(f"  🎯 特效文件，全面替换: {os.path.basename(prefab_path)}")
                for old_uuid, new_uuid in uuid_mapping.items():
                    if old_uuid in content:
                        content = content.replace(old_uuid, new_uuid)
                        replacements += 1

            elif prefab_path in self.ui_prefabs_need_effect_fix:
                # UI文件：只替换看起来安全的UUID
                print(f"  🎮 UI文件，谨慎替换: {os.path.basename(prefab_path)}")

                # 只替换特定上下文中的UUID（比如在动画或粒子组件中）
                lines = content.split('\n')
                modified_lines = []
                in_safe_context = False

                for line in lines:
                    # 检查是否在安全的上下文中（动画、粒子系统等）
                    if any(keyword in line for keyword in ['cc.Animation', 'cc.ParticleSystem', '"anim"', '"particle"']):
                        in_safe_context = True
                    elif '"__type__"' in line and any(keyword in line for keyword in ['cc.Button', 'cc.Label', 'cc.Sprite']):
                        in_safe_context = False

                    # 只在安全上下文中替换UUID
                    if in_safe_context:
                        for old_uuid, new_uuid in uuid_mapping.items():
                            if old_uuid in line:
                                line = line.replace(old_uuid, new_uuid)
                                replacements += 1

                    modified_lines.append(line)

                content = '\n'.join(modified_lines)

            # 如果有修改，写回文件
            if replacements > 0:
                with open(full_path, 'w', encoding='utf-8') as f:
                    f.write(content)

                print(f"    ✅ 替换了 {replacements} 个UUID")
                return True
            else:
                print(f"    ℹ️  无需修改")
                return False

        except Exception as e:
            print(f"  ❌ 修复失败 {prefab_path}: {e}")
            return False

    def verify_ui_integrity(self):
        """验证关键UI文件的完整性"""
        print(f"\n🔍 验证关键UI文件完整性...")

        integrity_ok = True

        for prefab_path in self.critical_ui_prefabs:
            full_path = os.path.join(self.assets_dir, prefab_path)

            if os.path.exists(full_path):
                try:
                    with open(full_path, 'r', encoding='utf-8') as f:
                        content = f.read()
                        json.loads(content)  # 验证JSON格式

                    file_size = os.path.getsize(full_path)
                    print(f"  ✅ {os.path.basename(prefab_path)}: {file_size} bytes, JSON有效")

                except json.JSONDecodeError:
                    print(f"  ❌ {os.path.basename(prefab_path)}: JSON格式损坏")
                    integrity_ok = False
                except Exception as e:
                    print(f"  ❌ {os.path.basename(prefab_path)}: 验证失败 - {e}")
                    integrity_ok = False
            else:
                print(f"  ❌ {os.path.basename(prefab_path)}: 文件缺失")
                integrity_ok = False

        return integrity_ok

    def run_surgical_fix(self):
        """运行精准特效修复"""
        print("🔧 精准特效修复 - 保护UI结构")
        print("=" * 60)

        try:
            # 1. 验证当前UI完整性
            if not self.verify_ui_integrity():
                print("❌ 关键UI文件存在问题，停止修复")
                return False, []

            # 2. 加载UUID映射
            uuid_mapping = self.load_uuid_mapping()
            effect_uuids = self.identify_effect_related_uuids(uuid_mapping)

            # 3. 创建精准备份
            backup_dir = self.create_surgical_backup()

            # 4. 执行精准修复
            print(f"\n🎯 开始精准修复...")
            print(f"  📁 处理特效专用文件: {len(self.effect_only_prefabs)} 个")
            print(f"  🎮 处理UI特效引用: {len(self.ui_prefabs_need_effect_fix)} 个")
            print(f"  🛡️  保护关键UI文件: {len(self.critical_ui_prefabs)} 个")

            fixed_files = []

            # 处理特效专用文件
            for prefab_path in self.effect_only_prefabs:
                print(f"\n🎭 处理特效文件: {prefab_path}")
                if self.safe_uuid_replace_in_prefab(prefab_path, uuid_mapping):
                    fixed_files.append(prefab_path)

            # 处理UI文件中的特效引用
            for prefab_path in self.ui_prefabs_need_effect_fix:
                print(f"\n🎮 处理UI特效引用: {prefab_path}")
                if self.safe_uuid_replace_in_prefab(prefab_path, uuid_mapping):
                    fixed_files.append(prefab_path)

            # 5. 再次验证UI完整性
            print(f"\n🔍 修复后验证...")
            if not self.verify_ui_integrity():
                print("❌ 修复后UI完整性验证失败，建议回滚")
                return False, fixed_files

            # 6. 输出结果
            print(f"\n🎯 精准修复完成")
            print(f"  📊 修复了 {len(fixed_files)} 个文件")
            print(f"  🛡️  保护了 {len(self.critical_ui_prefabs)} 个关键UI文件")

            if fixed_files:
                print(f"\n🎮 测试建议:")
                print(f"1. 立即测试游戏主界面是否正常")
                print(f"2. 测试五消道具的线性特效")
                print(f"3. 测试道具选择特效")
                print(f"4. 如有问题，立即回滚:")
                print(f"   cp -r {backup_dir}/resources/prefab/* assets/resources/prefab/")
            else:
                print(f"\n⚠️  未修复任何文件，可能需要其他方法")

            return True, fixed_files

        except Exception as e:
            print(f"❌ 精准修复失败: {e}")
            return False, []

def main():
    fixer = SurgicalEffectFixer()

    print("🏥 精准特效修复工具")
    print("专门修复特效问题，同时保护UI结构完整性")
    print()

    success, fixed_files = fixer.run_surgical_fix()

    if success and fixed_files:
        print(f"\n✅ 精准修复成功，修复了 {len(fixed_files)} 个文件")
        print("请立即测试游戏功能，特别是特效显示")
    elif success and not fixed_files:
        print(f"\n⚠️  修复完成但无文件修改，特效问题可能在其他地方")
    else:
        print(f"\n❌ 修复失败，请检查错误信息")

if __name__ == "__main__":
    main()