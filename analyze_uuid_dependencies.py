#!/usr/bin/env python3
import os
import json
import re
import base64
from typing import Dict, List, Set

def extract_uuid_from_meta(file_path: str) -> str:
    """从meta文件中提取UUID"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data.get('uuid', None)
    except:
        return None

def uuid_to_cocos_ref(uuid_str: str) -> str:
    """将UUID转换为Cocos Creator内部引用格式 - 这是推测的转换方式"""
    try:
        # 移除连字符
        uuid_hex = uuid_str.replace('-', '')
        # 验证是否为有效的hex字符串
        if len(uuid_hex) != 32 or not all(c in '0123456789abcdefABCDEF' for c in uuid_hex):
            return "invalid_uuid"
        # 转换为字节
        uuid_bytes = bytes.fromhex(uuid_hex)
        # 使用标准base64编码并移除padding
        b64_str = base64.b64encode(uuid_bytes).decode().rstrip('=')
        return b64_str
    except Exception as e:
        return f"error_{str(e)[:10]}"

def find_script_references_in_prefabs() -> Dict[str, List[str]]:
    """查找prefab文件中的脚本引用"""
    script_refs = {}

    # 收集所有脚本文件的UUID
    script_uuids = {}
    for root, dirs, files in os.walk('assets/script/'):
        for file in files:
            if file.endswith('.ts.meta'):
                file_path = os.path.join(root, file)
                uuid = extract_uuid_from_meta(file_path)
                if uuid:
                    # 计算可能的Cocos引用格式
                    cocos_ref = uuid_to_cocos_ref(uuid)
                    script_uuids[uuid] = {
                        'path': file_path,
                        'cocos_ref': cocos_ref,
                        'uuid_prefix': uuid[:5]  # UUID前5位
                    }

    # 在prefab文件中搜索引用
    prefab_references = {}
    for root, dirs, files in os.walk('assets/'):
        for file in files:
            if file.endswith('.prefab'):
                file_path = os.path.join(root, file)
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        content = f.read()

                    # 查找所有可能的脚本引用
                    found_refs = []
                    for uuid, info in script_uuids.items():
                        # 检查UUID前缀
                        if info['uuid_prefix'] in content:
                            # 使用正则表达式精确查找
                            pattern = rf'"__type__":\s*"({info["uuid_prefix"]}\w+)"'
                            matches = re.findall(pattern, content)
                            for match in matches:
                                found_refs.append({
                                    'script_path': info['path'],
                                    'script_uuid': uuid,
                                    'prefab_reference': match,
                                    'expected_cocos_ref': info['cocos_ref']
                                })

                    if found_refs:
                        prefab_references[file_path] = found_refs

                except Exception as e:
                    continue

    return prefab_references

def main():
    print("🔍 分析Prefab文件中的脚本依赖关系")
    print("=" * 60)

    dependencies = find_script_references_in_prefabs()

    if not dependencies:
        print("❌ 未找到任何prefab中的脚本引用")
        return

    print(f"📊 找到 {len(dependencies)} 个包含脚本引用的prefab文件")
    print()

    critical_prefabs = []
    for prefab_path, refs in dependencies.items():
        prefab_name = os.path.basename(prefab_path)
        print(f"📁 {prefab_name}")
        print(f"   路径: {prefab_path}")

        for ref in refs:
            script_name = os.path.basename(ref['script_path']).replace('.meta', '')
            print(f"   └── 引用脚本: {script_name}")
            print(f"       UUID: {ref['script_uuid']}")
            print(f"       Prefab引用: {ref['prefab_reference']}")
            print(f"       期望引用: {ref['expected_cocos_ref']}")
            print(f"       匹配状态: {'✅' if ref['prefab_reference'] == ref['expected_cocos_ref'] else '❌'}")

            # 检查是否是关键文件
            if any(key in prefab_path.lower() for key in ['loading', 'home', 'game', 'main']):
                critical_prefabs.append(prefab_path)
        print()

    if critical_prefabs:
        print("🔴 关键Prefab文件 (需要特别注意):")
        for prefab in set(critical_prefabs):
            print(f"   - {os.path.basename(prefab)}")

    print("\n💡 UUID修改建议:")
    print("1. 修改脚本的.ts.meta文件中的UUID时")
    print("2. 必须同时更新所有引用该脚本的prefab文件")
    print("3. prefab中的引用格式需要从新UUID重新计算")
    print("4. 建议先修改非关键文件，再修改关键系统文件")

if __name__ == "__main__":
    main()