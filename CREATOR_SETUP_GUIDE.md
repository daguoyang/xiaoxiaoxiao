# 在 Cocos Creator 中设置 LoadingRing 圆环

## 📌 目标

在 `startLoading.prefab` 中手动创建圆环节点，这样你可以在 Creator 编辑器中直接调整：
- ✅ 位置
- ✅ 大小
- ✅ 颜色
- ✅ 线宽
- ✅ 所有参数都可视化调整

## 🎯 步骤详解

### 步骤 1：打开 Prefab

1. 在 Cocos Creator 中
2. 资源管理器 → `assets/resources/prefab/ui2/startLoading.prefab`
3. **双击打开**

### 步骤 2：创建节点结构

在**层级管理器**中，找到 `startLoading` 根节点，按以下结构创建节点：

```
startLoading (根节点)
├── BG_Home (已存在)
├── lbPro (已存在 - 文本)
├── spPro (已存在 - 进度条)
├── L001 (已存在)
└── loadingRing (新建 - 圆环) ⭐
    ├── ringBg (新建 - 背景圆环)
    └── ringFg (新建 - 进度圆环)
```

### 步骤 3：创建 loadingRing 主节点

1. **右键** `startLoading` 根节点
2. 选择 **创建节点 → 创建空节点**
3. 重命名为 `loadingRing`（⚠️ 名字必须准确）

#### 设置 loadingRing 属性

在**属性检查器**中：

**Node 组件**：
- Position: `X=0, Y=150, Z=0`（先用这个，稍后可以微调）
- Rotation: `X=0, Y=0, Z=0`
- Scale: `X=1, Y=1, Z=1`

**UITransform 组件**：
- Width: `300`
- Height: `300`
- Anchor X: `0.5`
- Anchor Y: `0.5`

### 步骤 4：添加 LoadingRing 组件

选中 `loadingRing` 节点：

1. 点击**属性检查器**下方的 **添加组件** 按钮
2. 选择 **自定义脚本 → LoadingRing**
3. 组件会被添加，但先不要设置属性（等创建完子节点）

### 步骤 5：创建 ringBg 子节点（背景圆环）

1. **右键** `loadingRing` 节点
2. 选择 **创建节点 → 创建空节点**
3. 重命名为 `ringBg`（⚠️ 名字必须准确）

#### 设置 ringBg 属性

**Node 组件**：
- Position: `X=0, Y=0, Z=0`（相对于父节点）
- Rotation: `X=0, Y=0, Z=0`
- Scale: `X=1, Y=1, Z=1`

**UITransform 组件**：
- Width: `300`
- Height: `300`
- Anchor X: `0.5`
- Anchor Y: `0.5`

#### 添加 Graphics 组件

选中 `ringBg` 节点：

1. 点击 **添加组件**
2. 选择 **渲染组件 → Graphics**
3. Graphics 组件会被添加（暂时不用设置参数）

### 步骤 6：创建 ringFg 子节点（进度圆环）

1. **右键** `loadingRing` 节点
2. 选择 **创建节点 → 创建空节点**
3. 重命名为 `ringFg`（⚠️ 名字必须准确）

#### 设置 ringFg 属性

**Node 组件**：
- Position: `X=0, Y=0, Z=0`
- Rotation: `X=0, Y=0, Z=0`
- Scale: `X=1, Y=1, Z=1`

**UITransform 组件**：
- Width: `300`
- Height: `300`
- Anchor X: `0.5`
- Anchor Y: `0.5`

#### 添加 Graphics 组件

选中 `ringFg` 节点：

1. 点击 **添加组件**
2. 选择 **渲染组件 → Graphics**
3. Graphics 组件会被添加

### 步骤 7：配置 LoadingRing 组件

现在回到 `loadingRing` 节点，配置 LoadingRing 组件：

#### 必须绑定的引用

1. **Ring Bg**（背景 Graphics）：
   - 点击属性右侧的 **○** 按钮
   - 在弹出的选择框中，选择 `ringBg` 节点
   - 然后选择它的 **Graphics** 组件

2. **Ring Fg**（进度 Graphics）：
   - 点击属性右侧的 **○** 按钮
   - 选择 `ringFg` 节点的 **Graphics** 组件

#### 可调整的参数

**Radius**（半径）：
- 默认值：`80`
- 推荐范围：`60-150`
- 这个值决定圆环的大小

**Thickness**（线宽）：
- 默认值：`20`
- 推荐范围：`10-30`
- 这个值决定圆环的粗细

**Segments**（段数）：
- 默认值：`60`
- 这个参数现在不用了（实线模式），但保留字段

**Dot Radius**（点半径）：
- 默认值：`6`
- 这个参数现在不用了（实线模式），但保留字段

**Color Progress**（进度颜色）：
- 点击颜色框，会打开颜色选择器
- 默认：`#00E0B8`（薄荷青）
- 你可以调整为任何颜色
- **Alpha**：控制透明度（0-255）

**Color Bg**（背景颜色）：
- 默认：`#C9D4E0`（灰色）
- Alpha 约 200（半透明）

### 步骤 8：保存并测试

1. **Ctrl+S** 或 **Cmd+S** 保存 prefab
2. 回到主场景
3. 点击 **运行** 按钮测试

## 🎨 微调参数指南

### 调整位置

选中 `loadingRing` 节点，修改 Position：

**参考坐标**：
- 进度条位置：`Y ≈ 149.417`
- 文本位置：`Y ≈ 204.372`

**建议位置**：
- `Y = 150`：与进度条同高度
- `Y = 100`：稍微靠下
- `Y = 200`：靠近文本

### 调整大小

在 LoadingRing 组件中修改：

**小圆环**（精致）：
```
Radius: 60
Thickness: 12
```

**中圆环**（平衡）：
```
Radius: 100
Thickness: 15
```

**大圆环**（醒目）：
```
Radius: 130
Thickness: 20
```

**超大圆环**（超级醒目）：
```
Radius: 180
Thickness: 25
```

### 调整颜色

点击颜色框，使用**颜色选择器**：

**推荐配色方案**：

**方案1：薄荷青（清新）**
```
Progress: #00E0B8 (薄荷青)
Background: #C9D4E0 (灰色，Alpha=200)
```

**方案2：活力橙（活泼）**
```
Progress: #FF9800 (橙色)
Background: #E0E0E0 (浅灰，Alpha=200)
```

**方案3：天空蓝（冷静）**
```
Progress: #2196F3 (蓝色)
Background: #BDBDBD (灰色，Alpha=200)
```

**方案4：森林绿（自然）**
```
Progress: #4CAF50 (绿色)
Background: #D7E3D9 (浅绿，Alpha=200)
```

**方案5：甜蜜粉（可爱）**
```
Progress: #E91E63 (粉色)
Background: #F3E5F5 (淡紫，Alpha=200)
```

### 调整线宽

在 LoadingRing 组件中修改 **Thickness**：

**细环**（优雅）：
```
Radius: 100
Thickness: 10
```

**中等**（平衡）：
```
Radius: 100
Thickness: 15
```

**粗环**（醒目）：
```
Radius: 100
Thickness: 25
```

## 🔧 容器尺寸调整

如果圆环被裁剪，需要增大容器：

选中 `loadingRing`、`ringBg`、`ringFg` 节点，修改 **UITransform**：

**容器尺寸计算公式**：
```
容器尺寸 ≥ 2 × (Radius + Thickness / 2) + 边距
```

**示例**：
- `Radius = 100, Thickness = 15`
- 最小容器 = `2 × (100 + 7.5) = 215`
- 推荐容器 = `250` 或 `300`（留点边距）

## 📍 层级顺序调整

如果圆环被背景遮挡：

在**层级管理器**中，拖动节点调整顺序：

**正确顺序**（从上到下）：
```
startLoading
├── BG_Home (背景，最底层)
├── L001 (进度条框)
├── spPro (进度条)
├── loadingRing (圆环) ← 应该在上层
└── lbPro (文字，最顶层)
```

节点越靠下，渲染层级越高（显示在上层）。

## 🎭 隐藏原进度条（可选）

如果只想显示圆环：

### 方法1：在 Creator 中隐藏

选中 `spPro` 和 `L001` 节点，取消勾选左上角的 **激活**（Active）复选框。

### 方法2：在代码中隐藏

编辑 `loadingViewCmpt.ts`，在 onLoad 中添加：
```typescript
if (this.spPro) {
  this.spPro.active = false;
}

const progressBg = this.viewList.get('L001');
if (progressBg) {
  progressBg.active = false;
}
```

## ⚠️ 常见问题

### 问题1：找不到 LoadingRing 组件

**解决方法**：
1. 菜单 → **开发者 → 重新编译脚本**
2. 等待编译完成
3. 重新尝试添加组件

### 问题2：Graphics 绑定不上

**解决方法**：
1. 确保 `ringBg` 和 `ringFg` 节点已经添加了 **Graphics 组件**
2. 在 LoadingRing 组件的属性中，点击 **○** 按钮
3. 选择节点 **后**，再选择它的 Graphics 组件（两步操作）

### 问题3：圆环不显示

**检查清单**：
- ✅ 节点名称正确：`loadingRing`、`ringBg`、`ringFg`
- ✅ Graphics 组件已添加
- ✅ LoadingRing 组件的引用已绑定
- ✅ 节点处于激活状态
- ✅ 位置在屏幕可见区域
- ✅ Radius 和 Thickness 值合理

### 问题4：圆环被裁剪

**解决方法**：
- 增大 UITransform 的 Width 和 Height
- 确保容器尺寸 ≥ `2 × (Radius + Thickness / 2)`

### 问题5：圆环被遮挡

**解决方法**：
- 在层级管理器中，将 `loadingRing` 拖到更靠下的位置
- 或者调整其他节点的顺序

## 📸 预览效果

**编辑模式**：
- ⚠️ Graphics 在编辑模式下看不到
- 你只能看到节点框线

**运行模式**：
- ✅ 运行游戏后才能看到实际效果
- 点击 **运行** 按钮测试

## 🚀 快速测试流程

1. 创建节点结构（10-15分钟）
2. 添加组件并绑定引用（5分钟）
3. 保存 prefab
4. 运行游戏查看效果
5. 调整参数（位置、大小、颜色）
6. 保存并重新运行
7. 重复 5-6 直到满意

## 💡 调试技巧

### 查看节点是否创建成功

运行游戏，打开控制台（F12），查找：
```
[LoadingView] LoadingRing found from prefab: true
[LoadingView] LoadingRing from prefab initialized
```

如果看到这两行，说明 prefab 中的圆环被正确识别了！

### 查看绘制日志

控制台应该显示：
```
[LoadingRing] Drawing background ring (solid arc)...
[LoadingRing] Background ring drawn: solid circle at radius=100, thickness=15
[LoadingRing] Drawing foreground arc, progress=20.0%
[LoadingRing] Foreground arc drawn: 72.0° at radius=100
```

### 实时调整参数

1. 在 Creator 中修改参数
2. 保存 prefab（Ctrl+S）
3. 在浏览器中刷新页面（F5）
4. 立即看到效果

不需要重新编译脚本，只需要刷新页面！

## 🎉 完成检查

设置完成后，检查以下项：

- [ ] `loadingRing` 节点已创建
- [ ] `ringBg` 和 `ringFg` 子节点已创建
- [ ] 三个节点都有正确的 UITransform 设置
- [ ] `ringBg` 和 `ringFg` 都有 Graphics 组件
- [ ] `loadingRing` 有 LoadingRing 组件
- [ ] LoadingRing 组件的 Ring Bg 和 Ring Fg 已绑定
- [ ] Radius 和 Thickness 参数已设置
- [ ] 颜色已按喜好调整
- [ ] Prefab 已保存
- [ ] 运行测试正常显示

全部完成后，你就可以随时在 Creator 中可视化调整圆环的所有参数了！🎨
