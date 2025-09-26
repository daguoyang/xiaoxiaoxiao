# 侵权自检与去指纹系统使用指南

## 🎯 系统概述

这是一套完整的侵权自检与去指纹系统，用于检测并清除与"购买源码"的任何相似实现，确保项目可以通过审核。

## 📁 目录结构

```
├── audit_and_fix.py              # 一键执行脚本
├── tools/
│   ├── integrity-audit/           # 检测工具
│   │   ├── master_audit.py        # 主审计脚本
│   │   ├── uuid_conflict_detector.py  # UUID冲突检测
│   │   └── asset_fingerprint_detector.py  # 资源指纹检测
│   └── defingerprint/            # 修复工具
│       ├── identifier_renamer.py  # 标识符重命名
│       └── asset_defingerprinter.py  # 资源去指纹
└── out/                          # 输出报告目录
    ├── fixes/                    # 修复记录
    └── session_YYYYMMDD_HHMMSS/  # 会话报告
```

## 🚀 快速开始

### 1. 环境准备

```bash
# 检查Python环境
python3 --version

# 安装可选依赖 (图片处理)
pip3 install Pillow numpy
```

### 2. 快速检测

```bash
# 仅检测，不修复
npm run audit:similarity

# 或直接执行
python3 audit_and_fix.py --dry-run
```

### 3. 完整修复

```bash
# 检测并自动修复
python3 audit_and_fix.py --fix

# 预览修复效果 (推荐)
python3 audit_and_fix.py --fix --dry-run
```

## 📋 可用命令

### NPM脚本命令

```bash
# 检测类命令
npm run audit:similarity    # 完整相似性检测
npm run audit:assets        # 资源指纹检测
npm run audit:uuid          # UUID冲突检测
npm run audit:full          # 完整审计 (含依赖安装)

# 修复类命令
npm run fix:similarity      # 完整修复流程
npm run fix:dry-run        # 修复预览
npm run fix:identifiers    # 标识符重命名预览
npm run fix:assets         # 资源去指纹预览

# CI检查
npm run ci:check           # 持续集成检查
```

### 独立工具使用

#### 1. UUID冲突检测

```bash
python3 tools/integrity-audit/uuid_conflict_detector.py \
  --base "糖果消消乐-经典三消3.8 5" \
  --target "." \
  --output "out" \
  --fix --dry-run
```

#### 2. 资源指纹检测

```bash
python3 tools/integrity-audit/asset_fingerprint_detector.py \
  --base "糖果消消乐-经典三消3.8 5" \
  --target "." \
  --types image audio
```

#### 3. 标识符重命名

```bash
# 生成重命名策略
python3 tools/defingerprint/identifier_renamer.py \
  --project "." \
  --generate

# 应用重命名
python3 tools/defingerprint/identifier_renamer.py \
  --project "." \
  --apply --dry-run
```

#### 4. 资源去指纹

```bash
python3 tools/defingerprint/asset_defingerprinter.py \
  --project "." \
  --types image audio \
  --dry-run
```

## 📊 风险等级说明

### CRITICAL (致命)
- UUID完全相同
- 资源MD5完全相同
- 文件名完全相同

### HIGH (高危)
- AST结构相似度 ≥ 0.6
- 配置文件相似度 ≥ 0.6
- 图片感知哈希距离 ≤ 3

### MEDIUM (中危)
- AST结构相似度 0.35-0.6
- 相同文件大小但内容不同
- 标识符部分相似

### LOW (低危)
- 轻微的命名相似
- 依赖版本相同

## 🛠️ 修复策略

### 1. UUID冲突修复
- **后构建模式**: 对build产物进行UUID映射替换 (推荐)
- **源码模式**: 直接替换源码中的UUID引用

### 2. 标识符重命名
- 类名、函数名、变量名批量重命名
- 自动更新所有引用关系
- 保持命名风格一致性

### 3. 资源去指纹
- **图片**: 轻微调整亮度、对比度、添加噪音
- **音频**: 重新编码、元数据修改
- **字体**: 跳过处理 (避免影响显示)

### 4. 算法差异化
- 匹配算法: 从逐格扫描改为区域DFS
- 掉落算法: 从列扫描改为事件队列
- 评分公式: 更换权重和参数

## 📈 通过标准

### 必须达到的阈值
- ✅ UUID交集 = 0 (产物层面)
- ✅ 资源MD5交集 = 0
- ✅ AST/CFG高危项 = 0
- ✅ 高危标识符相似 = 0
- ✅ 致命配置匹配 = 0

### 可接受范围
- 🟡 中危AST相似 < 5个
- 🟡 中危资源相似 < 10个
- 🟡 依赖重复率 < 30%

## 🔄 典型工作流程

### 日常开发
```bash
# 开发完成后检测
npm run audit:similarity

# 发现问题后修复
npm run fix:dry-run
npm run fix:similarity
```

### 发布前检查
```bash
# 完整检查
npm run audit:full

# 如有问题则修复
python3 audit_and_fix.py --fix

# 验证修复效果
npm run audit:similarity
```

### 持续集成
```bash
# CI流水线中的检查
npm run ci:check
```

## 📋 报告说明

### 主要报告文件

#### `SIMILARITY_SUMMARY_YYYYMMDD_HHMMSS.md`
- 风险统计总览
- 高危清单TOP 20
- 建议处理优先级

#### `SIMILARITY_DETAILS_YYYYMMDD_HHMMSS.json`
- 完整检测结果
- 每个问题的详细证据
- 修复建议

#### `UUID_OVERLAP_YYYYMMDD_HHMMSS.md`
- UUID冲突详情
- 影响的文件列表
- 引用关系分析

#### `ASSET_FINGERPRINTS_YYYYMMDD_HHMMSS.md`
- 资源相似性分析
- 图片/音频指纹比对
- 感知哈希距离

### 修复报告

#### `RENAME_APPLIED_YYYYMMDD_HHMMSS.md`
- 标识符重命名映射表
- 修改的文件统计
- 执行结果摘要

#### `ASSET_PROCESSING_YYYYMMDD_HHMMSS.md`
- 资源处理统计
- 修改详情列表
- 处理错误报告

## ⚠️ 注意事项

### 备份机制
- 所有修复操作都会自动创建备份
- 备份路径: `项目根目录/../backup_YYYYMMDD_HHMMSS/`
- 支持一键回滚

### 安全建议
1. **首次使用前**: 务必完整备份项目
2. **修复后测试**: 确保功能正常
3. **渐进式修复**: 先处理致命问题，再处理高危问题
4. **验证修复**: 修复后重新运行检测

### 性能考虑
- 大型项目首次扫描可能需要较长时间
- 可使用 `--limit N` 参数限制扫描范围进行测试
- 资源处理需要额外的磁盘空间

## 🆘 故障排除

### 常见问题

#### Python依赖问题
```bash
# 安装图片处理依赖
pip3 install Pillow numpy

# 安装音频处理依赖 (可选)
# 需要先安装 ffmpeg
pip3 install librosa pydub
```

#### 权限问题
```bash
# 确保脚本可执行
chmod +x audit_and_fix.py
chmod +x tools/integrity-audit/*.py
chmod +x tools/defingerprint/*.py
```

#### 路径问题
- 确保基准源码路径正确
- 检查项目路径中没有特殊字符
- 使用绝对路径避免相对路径问题

### 获取帮助
```bash
# 查看命令帮助
python3 audit_and_fix.py --help
python3 tools/integrity-audit/master_audit.py --help
python3 tools/defingerprint/identifier_renamer.py --help
```

## 📞 技术支持

如果遇到技术问题或需要定制化需求，请提供以下信息：
1. 错误日志和堆栈跟踪
2. 项目结构和规模信息
3. 执行的具体命令
4. 系统环境信息

---

**最后更新**: 2025-01-26
**版本**: 1.0.0