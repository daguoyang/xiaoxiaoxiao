# UUID 冲突分析报告

## 概要
- **当前项目 UUID 数量**: 137
- **源码项目 UUID 数量**: 85
- **发现冲突数量**: 75个
- **冲突率**: 88.2% (75/85)

## 风险评估
🔴 **高风险**: 几乎所有与源码对应的文件都有相同的UUID，这会导致：
1. 版权检测工具可能识别为相同项目
2. Cocos Creator 可能产生资源引用混乱
3. 发布时可能被识别为侵权内容

## 主要冲突类型

### 1. 目录级别冲突 (5个)
- `dy.meta` - ef3e430e-8bb1-4f9d-a955-33035f325ec2
- `net.meta` - c99c8ae8-1466-4553-af20-9609e7a8165b
- `core.meta` - 19c25c98-cab3-453e-bc46-4b92dc71d90b
- `game.meta` - ff2aad2d-7917-458e-8b5c-49f7f71803c7
- `wx.meta` - 78fde705-5c06-47cb-a89b-ffc2e4302857

### 2. 网络模块冲突 (6个)
- `net/util.ts.meta` - 0c812cea-9c33-4fdc-998d-1bfdce5a92a8
- `net/net.ts.meta` - 0f80701e-bfd7-4461-93d3-f3a8e34b3e8b
- `net/err.ts.meta` - e337648f-0939-4e21-ab87-e672ecf12050
- `net/globalUtils.ts.meta` - 9675c996-966d-4d80-b89a-c1b91d095ff9
- `net/dataviewUtils.ts.meta` - 8496ba28-94f1-4d8c-9228-4aa89a381a9e
- `net/routers.ts.meta` - 8ceb687b-c8a9-488f-9a30-599403552ceb

### 3. 核心模块冲突 (约20个)
- 包括 app.ts, singletonClass.ts, viewManager.ts 等核心文件

### 4. 游戏逻辑冲突 (约30个)
- 包括所有UI组件、游戏逻辑、工具类等

### 5. 微信相关冲突 (约14个)
- 包括 wxManager.ts 及相关微信API文件

## 修改优先级

### 🔴 最高优先级 - 立即修改
1. **场景文件引用的脚本** (防止构建失败)
2. **核心系统文件** (app.ts, mainCmpt.ts 等)
3. **目录级别 meta 文件**

### 🟡 高优先级 - 重要但非紧急
4. **UI组件文件**
5. **游戏逻辑文件**

### 🟢 中等优先级 - 可批量处理
6. **工具类和助手文件**
7. **网络相关文件**
8. **微信相关文件**