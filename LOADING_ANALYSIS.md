# 加载场景实现方式分析

## 问题："L001" 是什么？

**答案**：`L001` 是你在截图中看到的文本节点的内部名称。这个节点在代码中被称为 `lbPro`（label progress的缩写）。

## Prefab 结构分析

根据 `assets/resources/prefab/ui2/startLoading.prefab` 的内容，加载场景有以下节点：

```
startLoading (根节点)
├── BG_Home (背景图)
├── lbPro (文本节点，显示"Loading... X%")
│   位置: (0, 204.372, 0)
│   组件: UITransform, Label
│
├── L001 (另一个Sprite节点？位置在进度条附近)
│   位置: (-0.786, 149.417, 0)
│   大小: 619.3 x 50
│   组件: UITransform, Sprite
│
├── spPro (进度条节点)
│   位置: (-303.497, 149.417, 0)
│   大小: 606.275 x 38
│   锚点: (0, 0.5) - 左对齐
│   组件: UITransform, Sprite (使用NewProgressBar精灵)
│
└── ... (其他节点)
```

## 关键发现

### 1. 有两个节点在同一位置！

- **L001**: 位于 `(-0.786, 149.417, 0)`，大小 `619.3 x 50`
- **spPro**: 位于 `(-303.497, 149.417, 0)`，大小 `606.275 x 38`

它们的 Y 坐标相同（149.417），说明它们在同一水平线上。

### 2. L001 可能是进度条的背景框

从名字和位置来看：
- `L001` 很可能是进度条的背景框（那个棕色/橙色的框）
- `spPro` 是实际的进度条（绿色填充部分）

### 3. 当前代码的问题

在 `loadingViewCmpt.ts` 第46行：
```typescript
this.spPro.getComponent(UITransform).width = 0;
```

**这一行将进度条的宽度设为0了！** 所以你看不到绿色的进度条。

## 进度条的工作原理

### 原始实现（条形进度条）

1. **初始化**（第44-49行）：
   ```typescript
   if (this.spPro) {
     this.barMaxWidth = this.spPro.getComponent(UITransform).width; // 保存最大宽度 606.275
     this.spPro.getComponent(UITransform).width = 0;  // 设为0
   }
   ```

2. **更新进度**（第141-143行）：
   ```typescript
   if (this.spPro) {
     this.spPro.getComponent(UITransform).width = ratio * this.barMaxWidth;
     // 例如：50% 加载 = 0.5 * 606.275 = 303.1375px
   }
   ```

3. **视觉效果**：
   - spPro 使用 `NewProgressBar` 精灵（绿色）
   - 通过改变宽度来实现从左到右的填充效果
   - 锚点设为 (0, 0.5) 确保从左边开始增长

### 为什么你看不到圆环？

**原因1：动态创建可能失败**
- 检查控制台是否有错误日志
- LoadingRing 组件可能没有被正确编译

**原因2：位置问题**
```typescript
ringNode.setPosition(0, -50, 0);
```
这个位置是相对于父节点（startLoading）的：
- X=0: 屏幕中央
- Y=-50: 在原点下方50像素

而进度条的 Y 位置是 149.417，所以圆环在 -50，它们相距约 200 像素！

**原因3：圆环可能在背景图后面**
- 节点的绘制顺序取决于它们在层级中的顺序
- 动态创建的节点可能被添加在最后，导致被其他元素遮挡

## 正确的解决方案

### 方案1：使用与进度条相同的位置

修改 `loadingViewCmpt.ts` 第67行：

```typescript
// 旧代码
ringNode.setPosition(0, -50, 0);

// 新代码：使用与 L001 相同的位置
ringNode.setPosition(0, 149.417, 0);  // 与进度条背景框相同的 Y 坐标
```

### 方案2：在 prefab 中手动创建节点

根据 `LOADING_RING_SETUP.md` 的说明，在 Creator 中手动添加 `loadingRing` 节点，这样可以：
1. 精确控制位置
2. 调整层级顺序（确保在背景之上）
3. 在编辑器中直接看到效果

### 方案3：完全替换进度条（推荐）

如果你想用圆环代替条形进度条：

1. **隐藏 L001 背景框**：
   ```typescript
   const progressBg = this.viewList.get('L001');  // 或其他名字
   if (progressBg) progressBg.active = false;
   ```

2. **隐藏 spPro 进度条**：
   ```typescript
   if (this.spPro) {
     this.spPro.active = false;  // 完全隐藏，不仅是宽度=0
   }
   ```

3. **调整圆环位置到合适的位置**：
   ```typescript
   ringNode.setPosition(0, 100, 0);  // 靠近文字下方
   ```

## 下一步建议

### 立即测试：修改圆环位置

在 `loadingViewCmpt.ts` 第67行，改为：

```typescript
ringNode.setPosition(0, 149.417, 0);  // 与进度条相同高度
```

或者试试这个更显眼的位置：

```typescript
ringNode.setPosition(0, 0, 0);  // 屏幕正中央
```

同时增大圆环尺寸（第98-100行）：

```typescript
this.loadingRing.radius = 150;      // 从80改为150
this.loadingRing.dotRadius = 10;    // 从6改为10
this.loadingRing.segments = 40;     // 从60改为40（更明显的段）
```

### 检查控制台日志

运行游戏后，查看控制台是否有：
- `[LoadingView] LoadingRing created dynamically - SUCCESS`
- `[LoadingRing] onLoad`
- `[LoadingRing] Drawing background ring...`

如果没有这些日志，说明组件创建或初始化失败了。

### 调试步骤

1. **先让圆环显示出来**（调整位置和大小）
2. **再调整美观度**（颜色、位置、段数）
3. **最后隐藏原进度条**（如果需要）

## 关于"L001"

你在截图中看到的"L001"文本，很可能是：
1. `lbPro` Label 组件显示的内容出错了
2. 或者 `L001` 节点本身有一个 Label 组件显示了自己的名字

检查一下代码第51行：
```typescript
CocosHelper.updateLabelText(this.lbPro, 'Loading... 0.00%', false);
```

如果 `this.lbPro` 是 null 或者获取错误，可能会显示节点名称。

### 验证方法

在控制台输出：
```typescript
console.log('[LoadingView] lbPro node:', this.lbPro);
console.log('[LoadingView] lbPro name:', this.lbPro?.name);
```

如果 `this.lbPro` 指向了 `L001` 节点而不是 `lbPro` 节点，那就找到问题了！

## PathMap 配置检查

查看 `pathMap.ts` 第26-30行：

```typescript
loading: {
  lbPro: 'lbPro',
  spPro: 'spPro',
  loadingRing: 'loadingRing',
},
```

如果 prefab 中的节点名字不是 `lbPro`，而是 `L001`，那么 `this.lbPro` 会获取失败，返回 null。

### 修复建议

如果 L001 是文本节点的真实名字，修改 `pathMap.ts`：

```typescript
loading: {
  lbPro: 'L001',  // 改为实际的节点名字
  spPro: 'spPro',
  loadingRing: 'loadingRing',
},
```

或者在 Creator 中把 `L001` 节点重命名为 `lbPro`。
