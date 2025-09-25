# UUID替换系统 - 使用指南

## 方案概述

本系统采用**双轨制策略**，实现开发环境稳定 + 审核包差异化：

1. **构建后替换**：生成100%原创的审核包
2. **源码分批替换**：逐步清理开发环境，降低风险

## 🛠️ 工具清单

| 工具 | 文件名 | 功能 |
|------|--------|------|
| 映射生成器 | `generate_uuid_mapping.py` | 生成238个UUID的映射表 |
| 构建后替换 | `post_build_uuid_replace.js` | 在构建包中替换UUID |
| 源码分批替换 | `replace_uuids_in_source.js` | 在源码中分批替换UUID |
| 扫描验证器 | `scan_uuid.js` | 验证UUID替换结果 |

## 📋 完整流程

### 步骤1：生成UUID映射表

```bash
# 生成映射表
python3 generate_uuid_mapping.py

# 输出文件：
# - uuid_map_YYYYMMDD_HHMMSS.json         # 核心映射表
# - uuid_mapping_detail_YYYYMMDD_HHMMSS.json  # 详细信息
# - uuid_mapping_stats_YYYYMMDD_HHMMSS.json   # 统计报告
```

### 步骤2：构建后替换（生成审核包）

```bash
# 1. 先正常构建项目
# 在Cocos Creator中: 项目 -> 构建发布 -> 微信小游戏

# 2. 在构建产物中替换UUID
node post_build_uuid_replace.js ./build/wechat-game uuid_map_20250925_162504.json

# 输出：
# - 审核包（build/wechat-game/）中所有旧UUID -> 新UUID
# - uuid_replace_report_YYYYMMDD_HHMMSS.json（替换报告）
# - build/wechat-game_backup_YYYYMMDD_HHMMSS/（构建备份）
```

### 步骤3：验证审核包

```bash
# 验证是否还有旧UUID残留
node scan_uuid.js ./build/wechat-game uuid_map_20250925_162504.json --old-uuids

# 期望结果：0 处旧UUID残留
```

### 步骤4：上传审核

如果验证通过，直接上传 `build/wechat-game/` 作为审核包。

### 步骤5：源码分批替换（开发环境清理）

```bash
# 第一批：替换20个安全UUID
node replace_uuids_in_source.js . uuid_map_20250925_162504.json 20

# 重启Cocos Creator，测试功能
# 如果正常，继续下一批

# 第二批：再替换20个
node replace_uuids_in_source.js . uuid_map_20250925_162504.json 20

# 重复直到全部完成
```

## 🎯 使用示例

### 示例1：快速生成审核包

```bash
# 1. 生成映射
python3 generate_uuid_mapping.py

# 2. 构建项目（在Creator中）

# 3. 替换UUID
node post_build_uuid_replace.js ./build/wechat-game uuid_map_20250925_162504.json

# 4. 验证结果
node scan_uuid.js ./build/wechat-game uuid_map_20250925_162504.json --old-uuids

# 5. 上传审核包
```

### 示例2：源码分批清理

```bash
# 创建指定UUID列表
echo "uuid-1-here" > batch1_uuids.txt
echo "uuid-2-here" >> batch1_uuids.txt

# 替换指定UUID
node replace_uuids_in_source.js . uuid_map_20250925_162504.json 0 batch1_uuids.txt

# 重启Creator测试
```

### 示例3：验证和排错

```bash
# 检查源码中还有多少旧UUID
node scan_uuid.js ./assets uuid_map_20250925_162504.json --old-uuids

# 检查构建包中新UUID分布
node scan_uuid.js ./build/wechat-game uuid_map_20250925_162504.json --new-uuids
```

## 📊 文件说明

### 映射表格式 (`uuid_map_*.json`)
```json
{
  "old-uuid-1": "new-uuid-1",
  "old-uuid-2": "new-uuid-2"
}
```

### 详细信息格式 (`uuid_mapping_detail_*.json`)
```json
{
  "timestamp": "2025-09-25T16:25:04.123Z",
  "total_conflicts": 238,
  "mapping": {
    "old-uuid-1": {
      "new_uuid": "new-uuid-1",
      "file_path": "res/ui/Sprite/item.meta",
      "file_type": "ui_resource"
    }
  }
}
```

## ⚠️ 重要注意事项

### 构建后替换
- ✅ **优点**：不影响开发环境，审核包100%原创
- ⚠️ **注意**：每次构建后都需要重新替换

### 源码替换
- ✅ **优点**：一次修改，永久生效
- ⚠️ **风险**：可能破坏项目，需要分批测试

### 安全建议
1. **始终备份**：所有工具都会自动创建备份
2. **分批测试**：源码替换建议每批20个UUID
3. **验证功能**：每次替换后充分测试游戏
4. **保留快照**：替换前的源码快照要保留

## 🚨 故障恢复

### 构建包问题
```bash
# 恢复构建备份
rm -rf ./build/wechat-game
mv ./build/wechat-game_backup_YYYYMMDD_HHMMSS ./build/wechat-game
```

### 源码问题
```bash
# 恢复源码快照
rm -rf ./assets
cp -r ./source_snapshot_YYYYMMDD_HHMMSS/assets ./assets

# 清理缓存
rm -rf library temp

# 重启Cocos Creator
```

## 📈 进度追踪

使用扫描工具监控进度：

```bash
# 查看还需要替换多少UUID
node scan_uuid.js ./assets uuid_map_20250925_162504.json --old-uuids

# 示例输出：
# 扫描统计:
#   总匹配数: 150    # 还有150处旧UUID待替换
#   找到UUID: 75/238 # 238个UUID中还有75个未处理
```

## 🎉 验收标准

- ✅ 审核包中0个旧UUID残留
- ✅ 审核包在微信小游戏正常运行
- ✅ 源码逐步完成替换（可选）
- ✅ 项目在Creator中正常编辑运行