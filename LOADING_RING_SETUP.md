# 加载圆环进度条设置指南

## ✅ 已完成的代码修改

1. ✅ 创建 `LoadingRing.ts` 组件
2. ✅ 更新 `loadingViewCmpt.ts` 集成圆环
3. ✅ 添加 PathMap 路径配置

## 🎯 在 Creator 中的设置步骤

### 1. 打开 startLoading.prefab

在 Cocos Creator 中：
- 资源管理器 → `assets/resources/prefab/ui2/startLoading.prefab`
- 双击打开

### 2. 创建 loadingRing 节点结构

在层级管理器中，找到 `startLoading` 根节点，添加：

```
startLoading
├── lbPro (已存在)
├── spPro (已存在 - 可以隐藏或删除)
└── loadingRing (新建)
    ├── ringBg (新建)
    └── ringFg (新建)
```

#### 创建步骤：

**A. 创建 loadingRing 节点**
1. 右键 `startLoading` → 创建节点 → 空节点
2. 命名为 `loadingRing`
3. 设置属性：
   - Position: (0, -50, 0) - 根据截图中进度条位置调整
   - UITransform Size: (200, 200)
   - Anchor: (0.5, 0.5)

**B. 添加 LoadingRing 组件**
1. 选中 `loadingRing` 节点
2. 添加组件 → 自定义脚本 → **LoadingRing**
3. 先不设置属性，等子节点创建完成

**C. 创建 ringBg 子节点**
1. 右键 `loadingRing` → 创建节点 → 空节点
2. 命名为 `ringBg`
3. 添加组件 → 渲染组件 → **Graphics**
4. 设置 UITransform:
   - Size: (200, 200)
   - Anchor: (0.5, 0.5)
   - Position: (0, 0, 0)

**D. 创建 ringFg 子节点**
1. 右键 `loadingRing` → 创建节点 → 空节点
2. 命名为 `ringFg`
3. 添加组件 → 渲染组件 → **Graphics**
4. 设置 UITransform:
   - Size: (200, 200)
   - Anchor: (0.5, 0.5)
   - Position: (0, 0, 0)

### 3. 配置 LoadingRing 组件

选中 `loadingRing` 节点，在 LoadingRing 组件中设置：

#### 必须绑定：
- **Ring Bg**: 拖入 `ringBg` 节点的 Graphics 组件
- **Ring Fg**: 拖入 `ringFg` 节点的 Graphics 组件

#### 可调整参数：
- **Radius**: 80 (圆环半径，根据需要调整)
- **Thickness**: 12 (环厚度，暂未使用)
- **Segments**: 60 (总段数，越多越平滑)
- **Dot Radius**: 6 (圆点半径，控制视觉粗细)
- **Color Progress**: #00E0B8 (薄荷青色)
- **Color Bg**: #C9D4E0 (透明度约 70%)

### 4. 调整位置和大小

根据你的截图，进度条在屏幕中央偏下。调整 `loadingRing` 的位置：

- 如果进度条背景框高度约 140px，圆环中心应该在框的中心
- Position Y 调整到与原进度条对齐
- 可以先隐藏 `spPro` 节点来测试圆环效果

### 5. 可选：隐藏原进度条

如果只想用圆环：
- 选中 `spPro` 节点
- 取消勾选左上角的 **激活**（Active）复选框

### 6. 测试

1. 保存 prefab
2. 运行游戏
3. 观察加载场景的圆环进度：
   - 应该从 12 点方向开始
   - 顺时针填充
   - 100% 时完成整圆

## 🎨 可调整的视觉参数

### 圆环大小
```
Radius: 60-100 (推荐 80)
Dot Radius: 4-8 (推荐 6)
```

### 圆环位置
```typescript
// 在 startLoading.prefab 中调整 loadingRing 节点的 Position
Position: (0, Y, 0)  // Y 根据进度条框位置调整
```

### 颜色方案
```
进度色: #00E0B8 (薄荷青) - 可改为其他颜色
背景色: #C9D4E0 (冷灰，带透明)
```

### 分段数量
```
Segments: 60 (平滑) 或 24 (明显分段)
```

## 📝 注意事项

1. **Graphics 只在运行时可见**，编辑模式下看不到圆环
2. 确保 ringBg 和 ringFg 的 **z-index** 正确（ringFg 在上层）
3. 如果看不到圆环，检查：
   - Graphics 组件是否已绑定
   - 节点是否激活
   - Radius 和 Dot Radius 是否合理
   - 控制台是否有错误

## 🔧 故障排查

### 问题：看不到圆环
- 检查控制台日志，确认 `[LoadingRing]` 开头的日志
- 确认 `loadingRing` 节点已正确添加到 prefab
- 确认 PathMap 配置正确

### 问题：圆环不更新
- 检查 `loadingViewCmpt.ts` 是否正确导入
- 重新编译脚本（开发者 → 重新编译脚本）

### 问题：圆环位置不对
- 调整 `loadingRing` 节点的 Position
- 确保 UITransform 的 Anchor 是 (0.5, 0.5)
