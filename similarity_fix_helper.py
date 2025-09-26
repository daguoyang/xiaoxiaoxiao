#!/usr/bin/env python3
"""
相似性问题修复助手 - 帮助处理发现的相似性问题
"""
import os
import json
import shutil
from datetime import datetime

class SimilarityFixHelper:
    def __init__(self):
        self.current_project = "assets/"

        # 从检查结果中发现的问题文件
        self.identical_code = [
            "script/game/ui/item/blockCmpt.ts"
        ]

        self.identical_prefabs = [
            "resources/prefab/anim/exchange.prefab",
            "resources/prefab/ui/challengeView.prefab",
            "resources/prefab/ui/loadingView.prefab",
            # 这里可能还有更多
        ]

    def analyze_code_file(self, relative_path: str):
        """分析代码文件的功能和依赖"""
        file_path = os.path.join(self.current_project, relative_path)

        if not os.path.exists(file_path):
            return None

        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()

            analysis = {
                'path': relative_path,
                'lines': len(content.split('\n')),
                'imports': [],
                'exports': [],
                'classes': [],
                'functions': []
            }

            # 简单的代码分析
            lines = content.split('\n')
            for line in lines:
                line = line.strip()
                if line.startswith('import'):
                    analysis['imports'].append(line)
                elif line.startswith('export'):
                    analysis['exports'].append(line)
                elif 'class ' in line and '{' in line:
                    analysis['classes'].append(line)
                elif 'function ' in line or '=>' in line:
                    analysis['functions'].append(line[:50] + '...' if len(line) > 50 else line)

            return analysis

        except Exception as e:
            return {'error': str(e)}

    def suggest_code_modifications(self, file_analysis: dict):
        """建议代码修改策略"""
        if not file_analysis or 'error' in file_analysis:
            return ["文件分析失败，建议手动检查"]

        suggestions = []

        # 基于文件特征给出建议
        if 'blockCmpt' in file_analysis['path']:
            suggestions.extend([
                "重命名类名: blockCmpt -> CustomBlockComponent",
                "修改变量命名风格: 使用不同的命名约定",
                "重构算法逻辑: 改变实现方式但保持功能",
                "添加自定义注释和文档说明",
                "调整代码结构和方法顺序"
            ])

        # 通用建议
        suggestions.extend([
            "修改函数名和变量名",
            "重构代码结构",
            "添加自定义功能或优化",
            "改变实现算法但保持接口一致"
        ])

        return suggestions

    def analyze_prefab_file(self, relative_path: str):
        """分析预制件文件"""
        file_path = os.path.join(self.current_project, relative_path)

        if not os.path.exists(file_path):
            return None

        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
                data = json.loads(content)

            analysis = {
                'path': relative_path,
                'node_count': 0,
                'component_count': 0,
                'asset_references': 0
            }

            # 统计节点和组件数量
            if isinstance(data, list):
                analysis['node_count'] = len([item for item in data if item.get('__type__') == 'cc.Node'])
                analysis['component_count'] = len([item for item in data if '__type__' in item and item['__type__'] != 'cc.Node'])

            return analysis

        except Exception as e:
            return {'error': str(e)}

    def suggest_prefab_modifications(self, prefab_analysis: dict):
        """建议预制件修改策略"""
        if not prefab_analysis or 'error' in prefab_analysis:
            return ["预制件分析失败，建议在Creator中手动修改"]

        suggestions = []

        path = prefab_analysis['path']

        if 'exchange.prefab' in path:
            suggestions.extend([
                "重新设计交换动画效果",
                "修改粒子系统参数",
                "调整UI布局和尺寸",
                "替换动画资源"
            ])
        elif 'challengeView.prefab' in path:
            suggestions.extend([
                "重新设计挑战界面布局",
                "修改按钮样式和位置",
                "调整文字和图标资源",
                "改变颜色主题"
            ])
        elif 'loadingView.prefab' in path:
            suggestions.extend([
                "重新设计加载界面",
                "替换加载动画效果",
                "修改背景和UI元素",
                "调整布局结构"
            ])

        # 通用建议
        suggestions.extend([
            "在Creator中重新编辑节点结构",
            "修改组件参数和属性",
            "替换引用的资源文件",
            "调整节点层级和命名"
        ])

        return suggestions

    def create_modification_plan(self):
        """创建修改计划"""
        print("📋 生成相似性问题修改计划")
        print("=" * 60)

        plan = {
            'timestamp': datetime.now().isoformat(),
            'code_files': [],
            'prefab_files': [],
            'priority': 'high',
            'estimated_time': '2-4 hours'
        }

        # 分析代码文件
        print("🔍 分析代码文件...")
        for code_file in self.identical_code:
            analysis = self.analyze_code_file(code_file)
            suggestions = self.suggest_code_modifications(analysis)

            plan['code_files'].append({
                'file': code_file,
                'analysis': analysis,
                'suggestions': suggestions
            })

            print(f"  📄 {code_file}")
            for suggestion in suggestions[:3]:
                print(f"    • {suggestion}")

        # 分析预制件文件
        print("\n🔍 分析预制件文件...")
        for prefab_file in self.identical_prefabs:
            analysis = self.analyze_prefab_file(prefab_file)
            suggestions = self.suggest_prefab_modifications(analysis)

            plan['prefab_files'].append({
                'file': prefab_file,
                'analysis': analysis,
                'suggestions': suggestions
            })

            print(f"  🧩 {prefab_file}")
            for suggestion in suggestions[:2]:
                print(f"    • {suggestion}")

        return plan

    def generate_step_by_step_guide(self, plan):
        """生成分步骤指南"""
        guide_content = f"""# 相似性问题修复指南

## 概述
发现 {len(plan['code_files'])} 个相同代码文件和 {len(plan['prefab_files'])} 个相同预制件需要处理。

## ⚠️ 重要提醒
1. 修改前先备份项目
2. 每修改一个文件就测试一次
3. 保持功能不变，只改变实现方式

## 步骤1: 处理代码文件 (优先级1)

"""

        for i, code_item in enumerate(plan['code_files'], 1):
            file_path = code_item['file']
            suggestions = code_item['suggestions']

            guide_content += f"""### {i}. 修改 {file_path}

**建议修改方式:**
"""
            for suggestion in suggestions:
                guide_content += f"- {suggestion}\n"

            guide_content += f"""
**修改步骤:**
1. 在VS Code中打开 `assets/{file_path}`
2. 重命名类名、函数名和变量名
3. 重构算法逻辑但保持功能一致
4. 添加自定义注释和优化
5. 测试功能是否正常

---

"""

        guide_content += """## 步骤2: 处理预制件文件 (优先级2)

"""

        for i, prefab_item in enumerate(plan['prefab_files'], 1):
            file_path = prefab_item['file']
            suggestions = prefab_item['suggestions']

            guide_content += f"""### {i}. 修改 {file_path}

**建议修改方式:**
"""
            for suggestion in suggestions:
                guide_content += f"- {suggestion}\n"

            guide_content += f"""
**修改步骤:**
1. 在Cocos Creator中打开预制件
2. 调整节点结构和布局
3. 修改组件参数
4. 替换资源引用
5. 保存并测试

---

"""

        guide_content += """## 步骤3: 运行UUID替换系统

完成上述修改后，运行UUID替换系统：

```bash
# 生成审核包
./quick_audit_package.sh

# (可选) 清理源码环境
./batch_source_replace.sh
```

## 验证完成

- [ ] 所有标识的文件已修改
- [ ] 游戏功能正常
- [ ] UUID系统已运行
- [ ] 审核包已生成
"""

        return guide_content

    def create_modification_guide(self):
        """创建修改指南"""
        plan = self.create_modification_plan()
        guide_content = self.generate_step_by_step_guide(plan)

        # 保存指南文件
        guide_file = f"SIMILARITY_FIX_GUIDE_{datetime.now().strftime('%Y%m%d_%H%M%S')}.md"
        with open(guide_file, 'w', encoding='utf-8') as f:
            f.write(guide_content)

        # 保存详细计划
        plan_file = f"similarity_fix_plan_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(plan_file, 'w', encoding='utf-8') as f:
            json.dump(plan, f, indent=2, ensure_ascii=False)

        print(f"\n📋 修改指南已生成:")
        print(f"  📖 详细指南: {guide_file}")
        print(f"  📊 修改计划: {plan_file}")

        print(f"\n🎯 下一步操作:")
        print(f"1. 查看 {guide_file} 了解详细修改步骤")
        print(f"2. 按优先级处理相似文件")
        print(f"3. 每次修改后测试功能")
        print(f"4. 完成后运行 ./quick_audit_package.sh")

        return guide_file, plan_file

def main():
    helper = SimilarityFixHelper()

    print("🔧 相似性问题修复助手")
    print("=" * 60)

    guide_file, plan_file = helper.create_modification_guide()

    print(f"\n✅ 修复计划已准备就绪！")
    print(f"📚 请查看 {guide_file} 开始修复工作")

if __name__ == "__main__":
    main()