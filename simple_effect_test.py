#!/usr/bin/env python3
"""
简单特效线测试 - 验证问题
"""
import os

def analyze_effect_visibility_issues():
    """分析特效线可见性问题"""
    print("🔍 分析特效线可见性问题")
    print("=" * 50)

    # 检查可能影响特效线显示的因素
    issues = []

    # 1. 检查move节点的粒子系统配置
    particle_path = "assets/resources/prefab/pieces/particle.prefab"
    if os.path.exists(particle_path):
        with open(particle_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # 查找move节点相关的配置
        if '"_name": "move"' in content:
            print("✅ move节点存在")

            # 检查move节点是否有ParticleSystem组件
            move_node_start = content.find('"_name": "move"')
            if move_node_start != -1:
                # 获取move节点后的1000字符来查看其配置
                move_config = content[move_node_start:move_node_start+1000]

                if 'cc.ParticleSystem2D' in move_config:
                    print("✅ move节点包含粒子系统组件")
                else:
                    print("❌ move节点缺少粒子系统组件")
                    issues.append("move节点没有粒子系统组件")

                # 检查初始是否激活
                if '"_active": true' in move_config:
                    print("⚠️  move节点默认激活（应该由代码控制）")
                elif '"_active": false' in move_config:
                    print("✅ move节点默认未激活")
        else:
            print("❌ move节点不存在")
            issues.append("particle预制件缺少move节点")

    # 2. 检查spriteFrame资源引用
    sprite_frame_uuids = [
        '5eab384d-2e45-4f46-a24f-94e9422fd5ec'
    ]

    print(f"\n🔍 检查spriteFrame资源:")
    for uuid in sprite_frame_uuids:
        # 查找对应的资源文件
        meta_files = []
        for root, dirs, files in os.walk("assets"):
            for file in files:
                if file.endswith('.meta'):
                    meta_path = os.path.join(root, file)
                    try:
                        with open(meta_path, 'r') as f:
                            meta_content = f.read()
                        if uuid in meta_content:
                            meta_files.append(meta_path)
                    except:
                        continue

        if meta_files:
            print(f"  ✅ UUID {uuid[:8]}... 找到对应资源: {len(meta_files)} 个")
        else:
            print(f"  ❌ UUID {uuid[:8]}... 未找到对应资源")
            issues.append(f"spriteFrame资源 {uuid[:8]}... 缺失")

    # 3. 检查可能的透明度问题
    print(f"\n🔍 检查粒子系统配置:")

    # 查找move节点内的透明度相关配置
    move_node_start = content.find('"_name": "move"')
    if move_node_start != -1:
        # 获取move节点后的整个ParticleSystem2D配置（约2000字符）
        move_section = content[move_node_start:move_node_start+2000]

        if '_startColor' in move_section:
            print("  ✅ 找到move节点的startColor配置")
            # 检查alpha值 - 查找_startColor部分的a值
            import re
            alpha_match = re.search(r'"_startColor"[^}]+"a":\s*(\d+)', move_section)
            if alpha_match:
                alpha_value = int(alpha_match.group(1))
                if alpha_value == 0:
                    print(f"  ❌ move节点alpha为{alpha_value}（完全透明）")
                    issues.append("move节点粒子系统alpha为0，导致不可见")
                else:
                    print(f"  ✅ move节点alpha为{alpha_value}（不透明）")
            else:
                print("  ⚠️  无法解析move节点的alpha值")
        else:
            print("  ❌ move节点缺少startColor配置")
    else:
        print("  ❌ 找不到move节点")

    # 检查粒子数量
    if '_totalParticles": 0' in content:
        print("  ❌ 粒子数量为0")
        issues.append("粒子数量为0")
    else:
        print("  ✅ 粒子数量正常")

    return issues

def suggest_solutions(issues):
    """根据发现的问题提供解决方案"""
    print(f"\n💡 问题诊断:")

    if not issues:
        print("  ✅ 未发现明显的配置问题")
        print("  🤔 问题可能在于:")
        print("    - 特效线确实在播放，但太快看不到")
        print("    - 粒子大小太小，不易察觉")
        print("    - 颜色与背景相近，难以区分")
        print("    - 运行时effNode或particlePre未正确初始化")

        print(f"\n🔧 建议解决方案:")
        print("  1. 增加特效线持续时间（将tween时间从0.5秒改为2秒测试）")
        print("  2. 增加粒子大小和对比度")
        print("  3. 添加console.log来确认代码是否执行")
        print("  4. 检查特效线是否被其他UI元素遮挡")

    else:
        print(f"  发现 {len(issues)} 个问题:")
        for i, issue in enumerate(issues, 1):
            print(f"    {i}. {issue}")

        print(f"\n🔧 针对性解决方案:")
        for issue in issues:
            if "move节点" in issue:
                print("  - 检查并修复particle预制件中的move节点配置")
            elif "spriteFrame" in issue:
                print("  - 检查并修复缺失的spriteFrame资源引用")
            elif "alpha" in issue:
                print("  - 修改粒子系统的alpha值为255")
            elif "粒子数量" in issue:
                print("  - 设置合适的粒子数量")

if __name__ == "__main__":
    print("🐛 简单特效线测试")
    print("=" * 50)

    issues = analyze_effect_visibility_issues()
    suggest_solutions(issues)

    print(f"\n" + "=" * 50)
    print("🎯 下一步测试建议:")
    print("1. 手动触发五消道具看是否有任何视觉效果")
    print("2. 临时修改tween时间为5秒，看是否能看到移动")
    print("3. 添加console.log确认代码执行")
    print("4. 检查游戏运行时是否有错误信息")