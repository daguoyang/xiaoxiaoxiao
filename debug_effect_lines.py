#!/usr/bin/env python3
"""
调试特效线问题 - 检查代码中的特效线实现
"""
import os
import re

def analyze_effect_line_code():
    """分析特效线相关代码"""

    game_view_path = "assets/script/game/ui/gameViewCmpt.ts"

    if not os.path.exists(game_view_path):
        print("❌ gameViewCmpt.ts 文件不存在")
        return

    with open(game_view_path, 'r', encoding='utf-8') as f:
        content = f.read()
        lines = content.split('\n')

    print("🔍 分析特效线相关代码...")
    print("=" * 60)

    # 查找所有使用 particlePre 的地方
    print("📋 所有使用 particlePre 的地方:")
    particle_uses = []
    for i, line in enumerate(lines, 1):
        if 'particlePre' in line:
            particle_uses.append((i, line.strip()))

    for line_num, line_content in particle_uses:
        print(f"  第{line_num}行: {line_content}")

    print(f"\n📊 总共找到 {len(particle_uses)} 处 particlePre 的使用")

    # 查找特效线相关的关键代码模式
    print("\n🎯 查找特效线关键模式:")

    # 模式1: 五消特效线 - 从某位置发出到所有元素
    pattern1 = r'for.*element.*allElements.*particle.*instantiate.*particlePre'
    matches1 = re.findall(pattern1, content, re.DOTALL | re.MULTILINE)

    if matches1:
        print("  ✅ 找到五消特效线模式")
        # 找到具体的代码段
        for i, line in enumerate(lines, 1):
            if 'for (let element of allElements)' in line:
                print(f"    第{i}行开始: 五消特效线代码")
                for j in range(10):
                    if i + j < len(lines):
                        print(f"      {i+j}: {lines[i+j-1].strip()}")
                break
    else:
        print("  ❌ 未找到五消特效线模式")

    # 模式2: 剩余步数转换特效 - throwTools函数
    print("\n  🔍 剩余步数转换特效 (throwTools):")
    for i, line in enumerate(lines, 1):
        if 'throwTools(' in line and 'function' not in line.lower():
            print(f"    第{i}行: {line.strip()}")
            # 显示throwTools函数内容
            if 'throwTools(bombType' in line:
                print("      throwTools函数发现，显示关键部分:")
                for j in range(20):
                    if i + j < len(lines):
                        func_line = lines[i+j-1].strip()
                        if 'particle = instantiate(this.particlePre)' in func_line:
                            print(f"        {i+j}: {func_line}")
                        elif 'item.active = item.name == "move"' in func_line:
                            print(f"        {i+j}: {func_line}")
                        elif 'tween(particle).to(' in func_line:
                            print(f"        {i+j}: {func_line}")

    # 模式3: 道具选择特效线 - 检查道具点击处理
    print("\n  🔍 道具选择特效线:")
    tool_click_found = False
    for i, line in enumerate(lines, 1):
        if 'onToolBtnClick' in line or 'throwTools(type, pos)' in line:
            tool_click_found = True
            print(f"    第{i}行: {line.strip()}")

    if not tool_click_found:
        print("    ⚠️  未找到明确的道具点击特效线代码")

    # 检查 particlePre 的加载
    print("\n🔍 检查 particlePre 加载:")
    for i, line in enumerate(lines, 1):
        if 'particlePre' in line and ('loadPieces' in line or 'ResLoadHelper' in line):
            print(f"  第{i}行: {line.strip()}")

    # 检查move子节点的激活
    print("\n🔍 检查move子节点激活:")
    move_activations = []
    for i, line in enumerate(lines, 1):
        if 'item.name == "move"' in line or "item.name === 'move'" in line:
            move_activations.append((i, line.strip()))

    for line_num, line_content in move_activations:
        print(f"  第{line_num}行: {line_content}")

    print(f"\n📊 总共找到 {len(move_activations)} 处move节点激活")

    return particle_uses, move_activations

def check_particle_prefab_structure():
    """检查particle预制件结构"""
    print("\n🔍 检查particle预制件结构:")

    particle_path = "assets/resources/prefab/pieces/particle.prefab"
    if not os.path.exists(particle_path):
        print("  ❌ particle.prefab 不存在")
        return

    with open(particle_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # 检查move节点
    move_count = content.count('"_name": "move"')
    print(f"  📊 找到 {move_count} 个move节点")

    # 检查节点结构
    if '"_name": "move"' in content:
        print("  ✅ move节点存在")
    else:
        print("  ❌ move节点缺失")

    # 检查粒子系统组件
    particle_system_count = content.count('cc.ParticleSystem')
    print(f"  📊 找到 {particle_system_count} 个粒子系统组件")

    return move_count > 0

if __name__ == "__main__":
    print("🐛 特效线问题调试工具")
    print("=" * 60)

    # 分析代码
    particle_uses, move_activations = analyze_effect_line_code()

    # 检查预制件
    has_move_node = check_particle_prefab_structure()

    print("\n" + "=" * 60)
    print("🎯 调试结论:")

    if particle_uses:
        print(f"✅ 代码中有 {len(particle_uses)} 处使用particlePre")
    else:
        print("❌ 代码中没有使用particlePre")

    if move_activations:
        print(f"✅ 代码中有 {len(move_activations)} 处激活move节点")
    else:
        print("❌ 代码中没有激活move节点的代码")

    if has_move_node:
        print("✅ particle预制件包含move节点")
    else:
        print("❌ particle预制件缺少move节点")

    print("\n💡 可能的问题:")
    if not particle_uses:
        print("- particlePre可能未正确初始化")
    if not move_activations:
        print("- move节点激活代码可能有问题")
    if not has_move_node:
        print("- particle预制件结构损坏")

    if particle_uses and move_activations and has_move_node:
        print("- 代码和资源看起来正常，问题可能在运行时")
        print("- 建议检查资源加载是否成功")
        print("- 建议检查effNode是否正确设置")