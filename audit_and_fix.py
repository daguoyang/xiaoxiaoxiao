#!/usr/bin/env python3
"""
侵权自检与去指纹一键执行脚本
One-Click Audit and Fix Script

完整的相似性检测与自动修复流程
"""

import os
import sys
import json
import argparse
import subprocess
from pathlib import Path
from datetime import datetime

# 路径配置
BASE_SOURCE = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5"
TARGET_PROJECT = "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本"
TOOLS_DIR = Path(TARGET_PROJECT) / "tools"

def run_command(cmd: list, description: str) -> dict:
    """执行命令并返回结果"""
    print(f"🔧 {description}...")

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, cwd=TARGET_PROJECT)

        if result.returncode == 0:
            print(f"   ✅ 成功")
            return {'success': True, 'output': result.stdout}
        else:
            print(f"   ❌ 失败: {result.stderr}")
            return {'success': False, 'error': result.stderr}

    except Exception as e:
        print(f"   ❌ 执行失败: {str(e)}")
        return {'success': False, 'error': str(e)}

def check_dependencies():
    """检查必要的依赖"""
    print("🔍 检查依赖环境...")

    dependencies = [
        ('python3', 'Python 3'),
        ('pip', 'Python 包管理器'),
    ]

    missing = []
    for cmd, desc in dependencies:
        try:
            subprocess.run([cmd, '--version'], capture_output=True, check=True)
            print(f"   ✅ {desc}")
        except:
            missing.append(desc)
            print(f"   ❌ 缺少 {desc}")

    if missing:
        print(f"\n❌ 缺少依赖: {', '.join(missing)}")
        return False

    # 检查可选依赖
    optional_deps = [
        ('ffmpeg', '音频处理 (可选)'),
    ]

    for cmd, desc in optional_deps:
        try:
            subprocess.run([cmd, '-version'], capture_output=True, check=True)
            print(f"   ✅ {desc}")
        except:
            print(f"   ⚠️  {desc} 未安装，部分功能受限")

    return True

def install_python_dependencies():
    """安装Python依赖"""
    print("📦 安装Python依赖...")

    try:
        # 尝试安装常用的图像处理库
        subprocess.run([sys.executable, '-m', 'pip', 'install', 'Pillow', 'numpy'],
                      capture_output=True, check=True)
        print("   ✅ 图像处理依赖安装成功")
    except:
        print("   ⚠️  图像处理依赖安装失败，将使用基础功能")

def full_audit_flow(args):
    """完整审计流程"""
    print("🎯 开始完整侵权自检与去指纹流程")
    print("=" * 80)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    session_dir = Path(TARGET_PROJECT) / "out" / f"session_{timestamp}"
    session_dir.mkdir(parents=True, exist_ok=True)

    results = {
        'session_id': timestamp,
        'start_time': datetime.now().isoformat(),
        'phases': {},
        'overall_status': 'RUNNING'
    }

    # Phase 1: 主审计
    print("\n📊 Phase 1: 执行主审计")
    audit_cmd = [
        sys.executable,
        str(TOOLS_DIR / "integrity-audit" / "master_audit.py"),
        "--base", BASE_SOURCE,
        "--target", TARGET_PROJECT,
        "--output", str(session_dir)
    ]

    if args.limit:
        audit_cmd.extend(["--limit", str(args.limit)])

    audit_result = run_command(audit_cmd, "主审计扫描")
    results['phases']['main_audit'] = audit_result

    if not audit_result['success']:
        print("❌ 主审计失败，终止流程")
        results['overall_status'] = 'FAILED'
        return results

    # Phase 2: UUID冲突检测
    print("\n🔍 Phase 2: UUID冲突检测")
    uuid_cmd = [
        sys.executable,
        str(TOOLS_DIR / "integrity-audit" / "uuid_conflict_detector.py"),
        "--base", BASE_SOURCE,
        "--target", TARGET_PROJECT,
        "--output", str(session_dir)
    ]

    if args.fix:
        uuid_cmd.append("--fix")

    if args.dry_run:
        uuid_cmd.append("--dry-run")

    uuid_result = run_command(uuid_cmd, "UUID冲突检测")
    results['phases']['uuid_check'] = uuid_result

    # Phase 3: 资源指纹检测
    print("\n🖼️  Phase 3: 资源指纹检测")
    asset_cmd = [
        sys.executable,
        str(TOOLS_DIR / "integrity-audit" / "asset_fingerprint_detector.py"),
        "--base", BASE_SOURCE,
        "--target", TARGET_PROJECT,
        "--output", str(session_dir)
    ]

    asset_result = run_command(asset_cmd, "资源指纹检测")
    results['phases']['asset_check'] = asset_result

    # Phase 4: 标识符重命名 (如果需要修复)
    if args.fix:
        print("\n🔤 Phase 4: 标识符重命名")

        # 生成重命名策略
        rename_gen_cmd = [
            sys.executable,
            str(TOOLS_DIR / "defingerprint" / "identifier_renamer.py"),
            "--project", TARGET_PROJECT,
            "--output", str(session_dir),
            "--generate"
        ]

        rename_gen_result = run_command(rename_gen_cmd, "生成重命名策略")

        # 应用重命名
        if rename_gen_result['success']:
            rename_apply_cmd = [
                sys.executable,
                str(TOOLS_DIR / "defingerprint" / "identifier_renamer.py"),
                "--project", TARGET_PROJECT,
                "--output", str(session_dir),
                "--apply"
            ]

            if args.dry_run:
                rename_apply_cmd.append("--dry-run")

            rename_apply_result = run_command(rename_apply_cmd, "应用标识符重命名")
            results['phases']['identifier_rename'] = rename_apply_result
        else:
            results['phases']['identifier_rename'] = rename_gen_result

    # Phase 5: 资源去指纹 (如果需要修复)
    if args.fix:
        print("\n🎨 Phase 5: 资源去指纹处理")
        asset_fix_cmd = [
            sys.executable,
            str(TOOLS_DIR / "defingerprint" / "asset_defingerprinter.py"),
            "--project", TARGET_PROJECT,
            "--output", str(session_dir),
            "--types", "image", "audio"
        ]

        if args.dry_run:
            asset_fix_cmd.append("--dry-run")

        asset_fix_result = run_command(asset_fix_cmd, "资源去指纹处理")
        results['phases']['asset_fix'] = asset_fix_result

    # 生成最终报告
    print("\n📋 生成最终报告...")
    results['end_time'] = datetime.now().isoformat()
    results['overall_status'] = 'COMPLETED'

    # 保存会话结果
    session_report = session_dir / "SESSION_REPORT.json"
    with open(session_report, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, ensure_ascii=False)

    print(f"📊 完整报告已保存至: {session_report}")

    return results

def generate_final_summary(results: dict):
    """生成最终摘要"""
    print("\n" + "=" * 80)
    print("🎯 侵权自检与去指纹执行摘要")
    print("=" * 80)

    # 分析结果
    has_critical_issues = False
    has_high_issues = False

    for phase, result in results['phases'].items():
        if not result.get('success', False):
            print(f"❌ {phase}: 执行失败")
            has_critical_issues = True
        else:
            print(f"✅ {phase}: 执行成功")

    # 风险评估
    print(f"\n📊 风险评估:")
    if has_critical_issues:
        print("🔴 存在致命问题，需要立即处理")
    elif has_high_issues:
        print("🟡 存在高危问题，建议优先处理")
    else:
        print("🟢 风险在可控范围内")

    # 下一步建议
    print(f"\n💡 下一步建议:")
    print("1. 查看详细报告文件")
    print("2. 处理高危问题")
    if not results.get('dry_run', True):
        print("3. 测试修改后的项目")
        print("4. 重新运行审计确认修复效果")

def main():
    """主函数"""
    parser = argparse.ArgumentParser(
        description="侵权自检与去指纹一键执行脚本",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
使用示例:
  # 仅检测不修复
  python audit_and_fix.py --dry-run

  # 检测并自动修复
  python audit_and_fix.py --fix

  # 完整流程
  python audit_and_fix.py --fix --install-deps
        """
    )

    parser.add_argument("--dry-run", action="store_true",
                       help="仅检测预览，不实际修改文件")
    parser.add_argument("--fix", action="store_true",
                       help="自动应用修复")
    parser.add_argument("--install-deps", action="store_true",
                       help="自动安装Python依赖")
    parser.add_argument("--limit", type=int,
                       help="限制扫描文件数量 (测试用)")
    parser.add_argument("--skip-deps", action="store_true",
                       help="跳过依赖检查")

    args = parser.parse_args()

    print("🚀 侵权自检与去指纹系统")
    print("=" * 50)
    print(f"基准源码: {BASE_SOURCE}")
    print(f"目标项目: {TARGET_PROJECT}")
    print(f"执行模式: {'检测+修复' if args.fix else '仅检测'}")
    print(f"运行模式: {'DRY RUN (预览)' if args.dry_run else '实际执行'}")

    # 检查路径
    if not Path(BASE_SOURCE).exists():
        print(f"❌ 基准源码路径不存在: {BASE_SOURCE}")
        sys.exit(1)

    if not Path(TARGET_PROJECT).exists():
        print(f"❌ 目标项目路径不存在: {TARGET_PROJECT}")
        sys.exit(1)

    # 检查依赖
    if not args.skip_deps:
        if not check_dependencies():
            if args.install_deps:
                install_python_dependencies()
            else:
                print("使用 --install-deps 自动安装依赖，或 --skip-deps 跳过检查")
                sys.exit(1)

    # 执行完整流程
    try:
        results = full_audit_flow(args)
        generate_final_summary(results)

        # 根据结果决定退出状态
        if results['overall_status'] == 'FAILED':
            sys.exit(1)
        elif any(not phase.get('success', False) for phase in results['phases'].values()):
            sys.exit(1)
        else:
            sys.exit(0)

    except KeyboardInterrupt:
        print("\n⚠️  用户中断执行")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ 执行过程中发生错误: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()