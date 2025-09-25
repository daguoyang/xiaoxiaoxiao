#!/bin/bash
# 快速生成审核包脚本

set -e

echo "🚀 UUID替换系统 - 快速审核包生成"
echo "===================================="

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查必要文件
if [ ! -f "generate_uuid_mapping.py" ]; then
    echo -e "${RED}❌ 找不到 generate_uuid_mapping.py${NC}"
    exit 1
fi

if [ ! -f "post_build_uuid_replace.js" ]; then
    echo -e "${RED}❌ 找不到 post_build_uuid_replace.js${NC}"
    exit 1
fi

if [ ! -f "scan_uuid.js" ]; then
    echo -e "${RED}❌ 找不到 scan_uuid.js${NC}"
    exit 1
fi

# 步骤1：生成UUID映射表
echo -e "${YELLOW}步骤1: 生成UUID映射表...${NC}"
python3 generate_uuid_mapping.py

# 获取最新的映射文件
MAPPING_FILE=$(ls uuid_map_*.json | sort | tail -n 1)
echo -e "${GREEN}✅ 映射表生成: $MAPPING_FILE${NC}"

# 检查构建目录
BUILD_DIR="build/wechat-game"
if [ ! -d "$BUILD_DIR" ]; then
    echo -e "${RED}❌ 构建目录不存在: $BUILD_DIR${NC}"
    echo "请先在Cocos Creator中构建项目："
    echo "项目 -> 构建发布 -> 微信小游戏"
    exit 1
fi

# 步骤2：构建后UUID替换
echo -e "${YELLOW}步骤2: 构建后UUID替换...${NC}"
node post_build_uuid_replace.js "$BUILD_DIR" "$MAPPING_FILE"

# 步骤3：验证结果
echo -e "${YELLOW}步骤3: 验证替换结果...${NC}"
node scan_uuid.js "$BUILD_DIR" "$MAPPING_FILE" --old-uuids

# 检查验证结果
SCAN_REPORT=$(ls uuid_scan_report_*.json | sort | tail -n 1)
REMAINING=$(cat "$SCAN_REPORT" | python3 -c "import sys, json; data=json.load(sys.stdin); print(data['statistics']['totalOccurrences'])")

if [ "$REMAINING" -eq 0 ]; then
    echo -e "${GREEN}🎉 验证成功：所有旧UUID已清理！${NC}"
    echo -e "${GREEN}✅ 审核包已准备就绪: $BUILD_DIR${NC}"

    # 显示下一步操作
    echo ""
    echo "📋 下一步操作："
    echo "1. 上传 $BUILD_DIR 目录到微信小游戏后台"
    echo "2. 提交审核"
    echo "3. (可选) 运行源码分批替换清理开发环境"
    echo ""
    echo "🔧 源码清理命令："
    echo "node replace_uuids_in_source.js . $MAPPING_FILE 20"

else
    echo -e "${RED}⚠️  警告：仍有 $REMAINING 处旧UUID残留${NC}"
    echo "请检查 $SCAN_REPORT 了解详情"
fi

echo ""
echo -e "${GREEN}✅ 审核包生成流程完成！${NC}"