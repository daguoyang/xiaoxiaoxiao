#!/usr/bin/env python3
import base64
import re
from typing import Dict, List

def analyze_cocos_uuid_pattern():
    """分析Cocos Creator的UUID编码规律"""

    # 从分析结果中提取的样本数据
    samples = [
        {
            'uuid': '6e08ec29-a7e7-437c-92a2-6734ec3ca877',
            'cocos_ref': '6e08ewpp+dDfJKiZzTsPKh3'
        },
        {
            'uuid': '13d654fb-533a-4ccd-9e67-2c9f7b12ad5b',
            'cocos_ref': '13d65T7UzpMzZ5nLJ97Eq1b'
        },
        {
            'uuid': 'eb22ce72-cfa9-4cac-9ae8-85ae891af61a',
            'cocos_ref': 'eb22c5yz6lMrJroha6JGvYa'
        },
        {
            'uuid': '788eccb5-a065-470f-bf16-ab44d25ba379',
            'cocos_ref': '788ecy1oGVHD78Wq0TSW6N5'
        },
        {
            'uuid': 'af448645-2e91-491e-a17b-29ef78cb24f1',
            'cocos_ref': 'af448ZFLpFJHqF7Ke94yyTx'
        }
    ]

    print("🔍 分析Cocos Creator的UUID编码规律")
    print("=" * 60)

    for i, sample in enumerate(samples, 1):
        uuid = sample['uuid']
        cocos_ref = sample['cocos_ref']

        print(f"\n📝 样本 {i}:")
        print(f"   原始UUID: {uuid}")
        print(f"   Cocos引用: {cocos_ref}")

        # 分析前缀
        uuid_prefix = uuid.replace('-', '')[:5]
        cocos_prefix = cocos_ref[:5]
        print(f"   UUID前缀: {uuid_prefix}")
        print(f"   Cocos前缀: {cocos_prefix}")
        print(f"   前缀匹配: {'✅' if uuid_prefix == cocos_prefix else '❌'}")

        # 分析后缀部分
        uuid_suffix = uuid.replace('-', '')[5:]
        cocos_suffix = cocos_ref[5:]
        print(f"   UUID后缀: {uuid_suffix}")
        print(f"   Cocos后缀: {cocos_suffix}")

        # 尝试各种编码方式
        print("   编码尝试:")

        # 1. 直接base64
        try:
            suffix_bytes = bytes.fromhex(uuid_suffix)
            b64_encode = base64.b64encode(suffix_bytes).decode().rstrip('=')
            print(f"      标准Base64: {b64_encode}")
            print(f"      匹配度: {'✅' if b64_encode == cocos_suffix else '❌'}")
        except:
            print("      标准Base64: 失败")

        # 2. URL安全base64
        try:
            suffix_bytes = bytes.fromhex(uuid_suffix)
            urlsafe_b64 = base64.urlsafe_b64encode(suffix_bytes).decode().rstrip('=')
            print(f"      URL安全Base64: {urlsafe_b64}")
            print(f"      匹配度: {'✅' if urlsafe_b64 == cocos_suffix else '❌'}")
        except:
            print("      URL安全Base64: 失败")

        # 3. 自定义字符集编码？
        print(f"      长度对比: UUID后缀{len(uuid_suffix)} vs Cocos后缀{len(cocos_suffix)}")

    print("\n💡 规律总结:")
    print("1. Cocos引用 = UUID前5位 + 特殊编码的UUID后27位")
    print("2. 特殊编码可能不是标准的Base64")
    print("3. 需要找到Cocos Creator的具体编码算法")

if __name__ == "__main__":
    analyze_cocos_uuid_pattern()