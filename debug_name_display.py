#!/usr/bin/env python3
"""
调试名字显示问题 - 检查相关节点和初始化
"""
import os

class NameDisplayDebugger:
    def __init__(self):
        pass

    def check_user_info_initialization(self):
        """检查用户信息初始化"""
        print("🔍 检查用户信息初始化...")

        userinfo_path = "assets/script/core/userInfo.ts"
        if os.path.exists(userinfo_path):
            with open(userinfo_path, 'r', encoding='utf-8') as f:
                content = f.read()

            print("📋 UserInfo.ts 关键信息:")
            lines = content.split('\n')
            for i, line in enumerate(lines):
                if 'Summer' in line or 'name' in line.lower():
                    print(f"  第{i+1}行: {line.strip()}")

    def check_setting_view_nodes(self):
        """检查设置界面节点结构"""
        print("\n🔍 检查设置界面预制件...")

        setting_prefab = "assets/resources/prefab/ui/settingView.prefab"
        if os.path.exists(setting_prefab):
            print("✅ settingView.prefab 存在")

            # 检查预制件中是否有lbName节点的引用
            with open(setting_prefab, 'r', encoding='utf-8') as f:
                content = f.read()

            if 'lbName' in content:
                print("✅ 预制件包含 lbName 节点引用")
            else:
                print("❌ 预制件未找到 lbName 节点引用")

            if '"Summer"' in content or 'summer' in content.lower():
                print("✅ 预制件中有Summer相关内容")
            else:
                print("❌ 预制件中无Summer相关内容")
        else:
            print("❌ settingView.prefab 不存在")

    def check_app_initialization(self):
        """检查App初始化顺序"""
        print("\n🔍 检查App初始化...")

        app_path = "assets/script/core/app.ts"
        if os.path.exists(app_path):
            with open(app_path, 'r', encoding='utf-8') as f:
                content = f.read()

            print("📋 App.ts 初始化相关:")
            lines = content.split('\n')
            for i, line in enumerate(lines):
                if 'user' in line.lower() or 'init' in line.lower():
                    if not line.strip().startswith('//'):
                        print(f"  第{i+1}行: {line.strip()}")

    def suggest_fixes(self):
        """建议修复方案"""
        print("\n💡 可能的修复方案:")
        print("1. 检查游戏初始化顺序 - UserInfo.init() 是否在UI加载前调用")
        print("2. 检查lbName节点绑定 - settingView预制件中的节点结构")
        print("3. 检查微信登录逻辑 - wxManager中的名字设置")
        print("4. 强制刷新名字显示 - 在设置界面打开时重新设置名字")

def main():
    debugger = NameDisplayDebugger()

    print("🐛 名字显示问题调试")
    print("=" * 60)

    debugger.check_user_info_initialization()
    debugger.check_setting_view_nodes()
    debugger.check_app_initialization()
    debugger.suggest_fixes()

    print("\n🎯 快速修复建议:")
    print("如果其他功能正常，名字不显示可能是:")
    print("- 节点绑定问题（lbName节点未找到）")
    print("- 初始化时序问题（UserInfo.init在UI之后）")
    print("- 缓存问题（需要清理游戏数据重新进入）")

if __name__ == "__main__":
    main()