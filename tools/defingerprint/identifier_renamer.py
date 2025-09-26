#!/usr/bin/env python3
"""
标识符重命名工具
Identifier Renaming Tool

批量重命名类名、函数名、变量名、枚举等，自动更新引用关系
"""

import os
import re
import json
import shutil
from pathlib import Path
from typing import Dict, List, Set, Tuple, Optional
from datetime import datetime
import random
import string

class IdentifierRenamer:
    """标识符重命名器"""

    def __init__(self, project_path: str):
        self.project_path = Path(project_path)
        self.rename_mappings: Dict[str, str] = {}
        self.processed_files: Set[str] = set()

        # 预定义的危险标识符清单
        self.high_risk_patterns = {
            # 游戏相关
            'gameView', 'GameView', 'gameViewCmpt',
            'gridCmpt', 'gridManager', 'GridManager',
            'blockCmpt', 'Block', 'Grid',
            'match', 'Match', 'eliminate',
            'score', 'Score', 'combo',
            'level', 'Level', 'stage',

            # 工具类
            'ToolsHelper', 'toolsHelper',
            'CocosHelper', 'cocosHelper',
            'StorageHelper', 'storageHelper',
            'ResLoadHelper', 'resLoadHelper',

            # 管理器类
            'AudioManager', 'audioManager',
            'NoticeManager', 'noticeManager',
            'PlatformManager', 'platformManager',
            'TimeManager', 'timeManager',
            'SubGameManager', 'subGameManager',

            # 视图组件
            'BaseViewCmpt', 'baseViewCmpt',
            'BaseNodeCmpt', 'baseNodeCmpt',
            'ScrollViewCmpt', 'scrollViewCmpt',

            # 枚举常量
            'PowerUpType', 'Bomb', 'WindowType',
            'PlatFormType', 'SoundType',

            # 函数名
            'checkMatch', 'handleMatch', 'eliminateBlocks',
            'dropDown', 'fillEmpty', 'calculateScore',
            'playEffect', 'showDialog', 'hideDialog',
        }

    def generate_rename_strategy(self) -> Dict[str, str]:
        """生成重命名策略"""
        print("🎯 生成标识符重命名策略...")

        # 扫描TypeScript文件
        ts_files = list(self.project_path.glob("**/*.ts"))
        js_files = list(self.project_path.glob("**/*.js"))
        all_files = ts_files + js_files

        print(f"   扫描文件数: {len(all_files)}")

        # 提取所有标识符
        all_identifiers = set()
        for file_path in all_files:
            identifiers = self._extract_identifiers(file_path)
            all_identifiers.update(identifiers)

        print(f"   发现标识符: {len(all_identifiers)} 个")

        # 识别高危标识符
        high_risk_identifiers = set()
        for identifier in all_identifiers:
            if self._is_high_risk_identifier(identifier):
                high_risk_identifiers.add(identifier)

        print(f"   高危标识符: {len(high_risk_identifiers)} 个")

        # 生成重命名映射
        rename_mappings = {}
        for identifier in high_risk_identifiers:
            new_name = self._generate_safe_name(identifier, rename_mappings.values())
            rename_mappings[identifier] = new_name

        self.rename_mappings = rename_mappings
        print(f"   生成重命名映射: {len(rename_mappings)} 个")

        return rename_mappings

    def _extract_identifiers(self, file_path: Path) -> Set[str]:
        """从文件中提取标识符"""
        identifiers = set()

        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()

            # 提取各种类型的标识符
            patterns = [
                # 类名
                r'\bclass\s+(\w+)',
                r'\binterface\s+(\w+)',
                r'\benum\s+(\w+)',

                # 函数名
                r'\bfunction\s+(\w+)',
                r'\b(\w+)\s*\([^)]*\)\s*{',
                r'\b(\w+)\s*:\s*\([^)]*\)\s*=>',
                r'\basync\s+(\w+)\s*\(',

                # 变量名 (限制性提取，避免过多噪音)
                r'\b(?:let|const|var)\s+(\w+)',
                r'\bprivate\s+(\w+)\s*:',
                r'\bpublic\s+(\w+)\s*:',
                r'\bprotected\s+(\w+)\s*:',

                # 属性名
                r'@property\([^)]*\)\s*(\w+)',
                r'@ccclass\([^)]*\)\s*export\s+class\s+(\w+)',
            ]

            for pattern in patterns:
                matches = re.findall(pattern, content, re.MULTILINE)
                identifiers.update(matches)

            # 过滤掉内置关键字和单字符标识符
            identifiers = {id for id in identifiers
                         if len(id) > 2 and not self._is_builtin_keyword(id)}

        except Exception as e:
            print(f"     警告: 无法解析 {file_path}: {e}")

        return identifiers

    def _is_high_risk_identifier(self, identifier: str) -> bool:
        """判断是否为高危标识符"""
        # 直接匹配
        if identifier in self.high_risk_patterns:
            return True

        # 模糊匹配
        identifier_lower = identifier.lower()
        for pattern in self.high_risk_patterns:
            if pattern.lower() in identifier_lower:
                return True

        # 特定模式
        high_risk_suffixes = ['Cmpt', 'Manager', 'Helper', 'Ctrl', 'Component']
        for suffix in high_risk_suffixes:
            if identifier.endswith(suffix):
                return True

        # 游戏逻辑相关词汇
        game_keywords = ['match', 'block', 'grid', 'score', 'combo', 'level', 'bomb', 'power']
        for keyword in game_keywords:
            if keyword.lower() in identifier_lower:
                return True

        return False

    def _is_builtin_keyword(self, identifier: str) -> bool:
        """检查是否为内置关键字"""
        keywords = {
            'function', 'class', 'interface', 'enum', 'let', 'const', 'var',
            'if', 'else', 'for', 'while', 'return', 'import', 'export',
            'public', 'private', 'protected', 'static', 'async', 'await',
            'true', 'false', 'null', 'undefined', 'this', 'super',
            'Number', 'String', 'Boolean', 'Array', 'Object', 'Date',
            'console', 'window', 'document'
        }
        return identifier in keywords

    def _generate_safe_name(self, original: str, existing_names: List[str]) -> str:
        """生成安全的新名称"""
        # 分析原名称的命名风格
        naming_style = self._detect_naming_style(original)

        # 生成候选名称
        candidates = []

        # 策略1: 添加前缀/后缀
        prefixes = ['App', 'Game', 'Core', 'Base', 'Main', 'Custom']
        suffixes = ['Impl', 'Core', 'Base', 'Util', 'Handler', 'Provider']

        for prefix in prefixes:
            candidate = self._apply_naming_style(f"{prefix}{original}", naming_style)
            if candidate not in existing_names:
                candidates.append(candidate)

        for suffix in suffixes:
            candidate = self._apply_naming_style(f"{original}{suffix}", naming_style)
            if candidate not in existing_names:
                candidates.append(candidate)

        # 策略2: 语义替换
        semantic_replacements = {
            'game': 'app', 'Game': 'App',
            'match': 'check', 'Match': 'Check',
            'block': 'item', 'Block': 'Item',
            'grid': 'cell', 'Grid': 'Cell',
            'score': 'point', 'Score': 'Point',
            'level': 'stage', 'Level': 'Stage',
            'helper': 'util', 'Helper': 'Util',
            'manager': 'service', 'Manager': 'Service',
        }

        modified = original
        for old, new in semantic_replacements.items():
            if old in modified:
                modified = modified.replace(old, new)
                candidate = self._apply_naming_style(modified, naming_style)
                if candidate not in existing_names:
                    candidates.append(candidate)
                break

        # 策略3: 随机化 (最后手段)
        if not candidates:
            for i in range(5):
                suffix = ''.join(random.choices(string.ascii_uppercase, k=2))
                candidate = self._apply_naming_style(f"{original}{suffix}", naming_style)
                if candidate not in existing_names:
                    candidates.append(candidate)

        # 选择第一个候选名称
        return candidates[0] if candidates else f"{original}_RENAMED"

    def _detect_naming_style(self, name: str) -> str:
        """检测命名风格"""
        if name[0].isupper() and any(c.isupper() for c in name[1:]):
            return 'PascalCase'
        elif name[0].islower() and any(c.isupper() for c in name[1:]):
            return 'camelCase'
        elif '_' in name and name.islower():
            return 'snake_case'
        elif '_' in name and name.isupper():
            return 'SCREAMING_SNAKE_CASE'
        else:
            return 'camelCase'  # 默认

    def _apply_naming_style(self, name: str, style: str) -> str:
        """应用命名风格"""
        if style == 'PascalCase':
            return ''.join(word.capitalize() for word in re.split(r'[_\s]+', name))
        elif style == 'camelCase':
            words = re.split(r'[_\s]+', name)
            return words[0].lower() + ''.join(word.capitalize() for word in words[1:])
        elif style == 'snake_case':
            return '_'.join(re.split(r'[_\s]+', name)).lower()
        elif style == 'SCREAMING_SNAKE_CASE':
            return '_'.join(re.split(r'[_\s]+', name)).upper()
        else:
            return name

    def apply_renames(self, dry_run: bool = True) -> Dict[str, any]:
        """应用重命名操作"""
        print(f"{'🔍 [DRY RUN]' if dry_run else '🔧'} 应用标识符重命名...")

        if not self.rename_mappings:
            print("   ⚠️  没有重命名映射，请先生成策略")
            return {'error': 'No rename mappings available'}

        results = {
            'files_modified': 0,
            'identifiers_renamed': 0,
            'errors': [],
            'backup_path': None,
            'renames_applied': []
        }

        if not dry_run:
            # 创建备份
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_path = self.project_path.parent / f"identifier_backup_{timestamp}"
            shutil.copytree(self.project_path, backup_path, ignore=shutil.ignore_patterns('node_modules', 'build', 'dist'))
            results['backup_path'] = str(backup_path)
            print(f"   ✅ 已创建备份: {backup_path}")

        # 处理TypeScript/JavaScript文件
        ts_js_files = list(self.project_path.glob("**/*.ts")) + list(self.project_path.glob("**/*.js"))

        for file_path in ts_js_files:
            try:
                if self._apply_renames_to_file(file_path, dry_run):
                    results['files_modified'] += 1
            except Exception as e:
                results['errors'].append(f"处理 {file_path} 失败: {str(e)}")

        results['identifiers_renamed'] = len(self.rename_mappings)
        results['renames_applied'] = list(self.rename_mappings.items())

        print(f"   {'预计修改' if dry_run else '实际修改'}: {results['files_modified']} 个文件")
        print(f"   {'预计重命名' if dry_run else '实际重命名'}: {results['identifiers_renamed']} 个标识符")

        return results

    def _apply_renames_to_file(self, file_path: Path, dry_run: bool) -> bool:
        """对单个文件应用重命名"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()

            original_content = content
            modified = False

            # 应用重命名 (按长度降序，避免子串问题)
            sorted_mappings = sorted(self.rename_mappings.items(), key=lambda x: len(x[0]), reverse=True)

            for old_name, new_name in sorted_mappings:
                # 使用词边界匹配，避免部分匹配
                pattern = r'\b' + re.escape(old_name) + r'\b'

                if re.search(pattern, content):
                    content = re.sub(pattern, new_name, content)
                    modified = True

            # 如果有修改且不是dry run，则写入文件
            if modified and not dry_run:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(content)

            return modified

        except Exception as e:
            raise Exception(f"处理文件 {file_path} 时出错: {str(e)}")

    def save_rename_report(self, results: Dict, output_dir: Path):
        """保存重命名报告"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # 保存重命名映射
        mapping_path = output_dir / f"RENAME_MAPPINGS_{timestamp}.json"
        with open(mapping_path, 'w', encoding='utf-8') as f:
            json.dump({
                'timestamp': datetime.now().isoformat(),
                'total_renames': len(self.rename_mappings),
                'mappings': self.rename_mappings,
                'results': results
            }, f, indent=2, ensure_ascii=False)

        # Markdown报告
        md_path = output_dir / f"RENAME_APPLIED_{timestamp}.md"
        with open(md_path, 'w', encoding='utf-8') as f:
            f.write(f"""# 标识符重命名报告

## 执行概要

- **执行时间**: {datetime.now().isoformat()}
- **重命名数量**: {len(self.rename_mappings)}
- **修改文件数**: {results.get('files_modified', 0)}

## 重命名映射

| 原名称 | 新名称 |
|--------|--------|
""")

            for old_name, new_name in sorted(self.rename_mappings.items()):
                f.write(f"| `{old_name}` | `{new_name}` |\n")

            if results.get('errors'):
                f.write(f"""

## 处理错误

""")
                for error in results['errors']:
                    f.write(f"- {error}\n")

        print(f"📊 重命名报告已保存:")
        print(f"   📋 映射文件: {mapping_path}")
        print(f"   📝 执行报告: {md_path}")

def main():
    """主函数"""
    import argparse

    parser = argparse.ArgumentParser(description="标识符重命名工具")
    parser.add_argument("--project", required=True, help="项目路径")
    parser.add_argument("--output", default="out/fixes", help="输出目录")
    parser.add_argument("--generate", action="store_true", help="生成重命名策略")
    parser.add_argument("--apply", action="store_true", help="应用重命名")
    parser.add_argument("--dry-run", action="store_true", help="仅预览不实际修改")

    args = parser.parse_args()

    # 初始化重命名器
    renamer = IdentifierRenamer(args.project)

    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    if args.generate:
        # 生成重命名策略
        mappings = renamer.generate_rename_strategy()

        if mappings:
            print(f"\n✅ 生成了 {len(mappings)} 个重命名映射")

            # 显示前10个示例
            print("\n📝 重命名示例 (前10个):")
            for i, (old, new) in enumerate(list(mappings.items())[:10]):
                print(f"   {old} → {new}")

            if len(mappings) > 10:
                print(f"   ... 还有 {len(mappings) - 10} 个")
        else:
            print("✅ 未发现需要重命名的高危标识符")

    if args.apply:
        if not renamer.rename_mappings:
            print("❌ 请先使用 --generate 生成重命名策略")
            exit(1)

        # 应用重命名
        results = renamer.apply_renames(dry_run=args.dry_run)

        # 保存报告
        renamer.save_rename_report(results, output_dir)

        if results.get('errors'):
            print(f"⚠️  处理过程中发生 {len(results['errors'])} 个错误")
            exit(1)
        else:
            print("✅ 标识符重命名完成")

if __name__ == "__main__":
    main()