#!/bin/bash
# 源码分批替换脚本

set -e

echo "🔧 UUID替换系统 - 源码分批替换"
echo "================================="

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 参数
MAPPING_FILE=${1:-$(ls uuid_map_*.json | sort | tail -n 1)}
BATCH_SIZE=${2:-20}

if [ -z "$MAPPING_FILE" ] || [ ! -f "$MAPPING_FILE" ]; then
    echo -e "${RED}❌ 映射文件不存在: $MAPPING_FILE${NC}"
    echo "用法: $0 [mapping_file] [batch_size]"
    echo "示例: $0 uuid_map_20250925_162504.json 20"
    exit 1
fi

echo -e "${BLUE}📋 使用映射文件: $MAPPING_FILE${NC}"
echo -e "${BLUE}📦 批次大小: $BATCH_SIZE${NC}"

# 检查剩余UUID数量
echo -e "${YELLOW}🔍 检查待处理UUID数量...${NC}"
node scan_uuid.js ./assets "$MAPPING_FILE" --old-uuids > scan_temp.txt

REMAINING=$(cat scan_temp.txt | grep "总匹配数:" | awk '{print $2}' || echo "0")
rm -f scan_temp.txt

echo -e "${BLUE}📊 当前剩余待处理UUID: $REMAINING 处${NC}"

if [ "$REMAINING" -eq 0 ]; then
    echo -e "${GREEN}🎉 所有UUID已处理完成！${NC}"
    exit 0
fi

# 确认执行
echo ""
echo -e "${YELLOW}⚠️  注意事项：${NC}"
echo "1. 此操作将修改源码文件"
echo "2. 会自动创建源码快照备份"
echo "3. 完成后需要重启Cocos Creator"
echo "4. 建议先关闭Creator再执行"
echo ""

read -p "是否继续执行源码替换？(y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "操作已取消"
    exit 0
fi

# 执行替换
echo -e "${YELLOW}🔧 开始分批替换UUID...${NC}"
node replace_uuids_in_source.js . "$MAPPING_FILE" "$BATCH_SIZE"

# 检查结果
echo -e "${YELLOW}🔍 检查替换结果...${NC}"
node scan_uuid.js ./assets "$MAPPING_FILE" --old-uuids > scan_result.txt

NEW_REMAINING=$(cat scan_result.txt | grep "总匹配数:" | awk '{print $2}' || echo "0")
PROCESSED=$((REMAINING - NEW_REMAINING))

echo ""
echo -e "${GREEN}📊 替换统计：${NC}"
echo -e "  处理前: $REMAINING 处UUID"
echo -e "  处理后: $NEW_REMAINING 处UUID"
echo -e "  本次处理: $PROCESSED 处UUID"

rm -f scan_result.txt

if [ "$NEW_REMAINING" -gt 0 ]; then
    echo ""
    echo -e "${YELLOW}📋 下一步操作：${NC}"
    echo "1. 重启Cocos Creator"
    echo "2. 等待项目重新导入完成"
    echo "3. 测试游戏功能是否正常"
    echo "4. 如果正常，继续下一批："
    echo "   $0 $MAPPING_FILE $BATCH_SIZE"
    echo ""
    echo -e "${BLUE}📈 整体进度: $(echo "scale=1; ($REMAINING - $NEW_REMAINING) * 100 / $REMAINING" | bc)% 完成${NC}"
else
    echo ""
    echo -e "${GREEN}🎉 所有源码UUID替换完成！${NC}"
    echo -e "${GREEN}✅ 开发环境已100%原创化${NC}"
    echo ""
    echo "📋 最终操作："
    echo "1. 重启Cocos Creator"
    echo "2. 全面测试游戏功能"
    echo "3. 删除备份快照（如果一切正常）"
fi

echo ""
echo -e "${GREEN}✅ 本批次替换完成！${NC}"