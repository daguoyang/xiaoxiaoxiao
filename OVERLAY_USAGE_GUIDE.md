# LoadingRing 材质覆盖层使用指南

## 🎯 新功能：图片材质覆盖

现在 LoadingRing 支持使用图片材质覆盖，而不是硬编码颜色！

就像原始进度条的 Frame 选择器一样，你可以：
- ✅ 在编辑器中直接看到圆环效果（不需要运行游戏）
- ✅ 选择图片作为圆环材质
- ✅ 随时更换不同的图片
- ✅ 支持透明 PNG 实现特殊效果

## 📋 使用方法

### 方法一：在 Prefab 中手动添加（推荐）

#### 1. 打开 startLoading.prefab

在 Cocos Creator 中：
- 资源管理器 → `assets/resources/prefab/ui2/startLoading.prefab`
- 双击打开

#### 2. 创建 loadingRing 节点结构

按照 `PREFAB_WITH_BORDER_GUIDE.md` 中的步骤创建完整结构：

```
startLoading
└── loadingRing
    ├── ringBg       (Graphics)
    ├── ringFg       (Graphics)
    ├── ringBorder   (Graphics)
    └── overlay      (Sprite) ⭐ 新增
```

#### 3. 添加 overlay 节点

**A. 创建节点**：
1. 右键 `loadingRing` → 创建 → UI 组件 → Sprite
2. 重命名为 `overlay`
3. 设置位置：`0, 0, 0`
4. UITransform：自动设置（会由组件控制）

**B. 配置 Sprite**：
1. 选中 `overlay` 节点
2. 在 Sprite 组件中：
   - Type: `SIMPLE`（或 `SLICED` 如果你的材质支持九宫格）
   - Sprite Frame: 选择你的材质图片
   - Size Mode: `CUSTOM`（尺寸由代码控制）

#### 4. 绑定 overlay 引用

选中 `loadingRing` 节点，在 LoadingRing 组件中：

1. 找到 **Overlay** 属性
2. 点击右侧的 **○** 按钮
3. 左侧选择 **overlay** 节点
4. 右侧选择 **Sprite** 组件
5. 确认

#### 5. 保存并测试

1. **Ctrl+S** 保存 prefab
2. 菜单 → 开发者 → **重新编译脚本**
3. 在编辑器中就能看到效果！
4. 运行游戏确认动态效果

### 方法二：修改动态创建代码

如果你使用动态创建方式，修改 `loadingViewCmpt.ts`：

#### 在 _createLoadingRingDynamically() 方法中添加：

```typescript
// 创建描边 Graphics（现有代码）
const borderNode = new Node('ringBorder');
ringNode.addChild(borderNode);
// ... 省略 ...

// ⭐ 新增：创建覆盖层 Sprite
const overlayNode = new Node('overlay');
ringNode.addChild(overlayNode);
overlayNode.layer = this.node.layer;
const overlayUI = overlayNode.addComponent(UITransform);
overlayUI.setAnchorPoint(0.5, 0.5);
const overlaySprite = overlayNode.addComponent(Sprite);

// 加载材质图片（需要先导入到项目中）
ResLoadHelper.loadRes('textures/loading_ring_overlay', SpriteFrame, (err, spriteFrame) => {
    if (!err && spriteFrame) {
        overlaySprite.spriteFrame = spriteFrame;
        console.log('[LoadingView] Overlay texture loaded');
    }
});

// 添加 LoadingRing 组件（现有代码）
this.loadingRing = ringNode.addComponent(LoadingRing);
this.loadingRing.ringBg = bgGraphics;
this.loadingRing.ringFg = fgGraphics;
this.loadingRing.ringBorder = borderGraphics;
this.loadingRing.overlay = overlaySprite; // ⭐ 新增
// ... 省略 ...
```

## 🎨 材质图片制作指南

### 推荐尺寸

根据你的圆环参数计算：

```
图片尺寸 = (radius + thickness/2) × 2

示例：
radius=100, thickness=15
→ 图片尺寸 = (100 + 7.5) × 2 = 215px
→ 推荐使用 256×256 或 512×512（2的幂次，性能更好）
```

### 图片类型

**纯色材质**：
- 纯色 PNG
- 渐变 PNG
- 颜色过渡效果

**纹理材质**：
- 木纹
- 金属质感
- 玻璃质感
- 果冻效果

**特效材质**（使用透明度）：
- 高光
- 光晕
- 闪光
- 粒子效果

### 透明度处理

**完全不透明**（Alpha=255）：
- 完全覆盖 Graphics 绘制的颜色
- 适合纯材质替换

**半透明**（Alpha=128）：
- 与 Graphics 颜色叠加
- 适合光泽、高光效果

**蒙版透明**：
- 中心透明，边缘不透明
- 适合边框、描边效果

## 🔧 编辑器可见性

现在 LoadingRing 使用了 `@executeInEditMode` 装饰器，你可以：

### 在编辑器中直接看到效果

**无需运行游戏**：
1. 打开 prefab
2. 选中 loadingRing 节点
3. 在属性检查器中修改参数
4. **立即看到变化**！

### 可编辑的参数

| 参数 | 效果 | 实时预览 |
|------|------|----------|
| Radius | 圆环半径 | ✅ |
| Thickness | 圆环厚度 | ✅ |
| Enable Border | 启用描边 | ✅ |
| Border Width | 描边宽度 | ✅ |
| Border Color | 描边颜色 | ✅ |
| Color Progress | 进度颜色 | ✅ |
| Color Bg | 背景颜色 | ✅ |
| Overlay | 材质图片 | ✅ |

### 实时调整工作流

1. **打开 prefab**
2. **选中 loadingRing**
3. **拖动 Radius 滑块** → 圆环立即变大/变小
4. **修改 Color Progress** → 进度色立即更新
5. **切换 Overlay Sprite Frame** → 材质立即更换
6. **无需保存**就能看到效果
7. **满意后 Ctrl+S 保存**

## 🎨 材质使用示例

### 示例1：纯色替换

**不使用 Overlay**：
- 使用 Color Progress 和 Color Bg
- 简单、性能好

**使用 Overlay**：
- 准备纯色 PNG
- 可以有更丰富的颜色（渐变、双色等）

### 示例2：渐变效果

**材质图片**：
- 从内到外的径向渐变
- 从顶到底的线性渐变

**优势**：
- Graphics 无法绘制渐变
- Overlay 轻松实现

### 示例3：金属质感

**材质图片**：
- 金属纹理 PNG
- 带高光的金色材质

**效果**：
- 高端、华丽
- 立体感强

### 示例4：果冻效果

**材质图片**：
- 半透明 PNG
- 带高光和阴影

**叠加方式**：
- 设置 Sprite 的 Color 为半透明
- 与 Graphics 颜色混合
- 产生果冻般的透明感

### 示例5：动态材质（进阶）

**多张材质**：
- 准备多张不同的材质图片
- 在代码中根据进度切换

```typescript
// 在 loadingViewCmpt.ts 的 _onProgress 中
if (this.loadingRing && this.loadingRing.overlay) {
    if (ratio < 0.3) {
        // 加载中 - 蓝色材质
        this.loadingRing.overlay.spriteFrame = this.blueMaterial;
    } else if (ratio < 0.7) {
        // 进行中 - 黄色材质
        this.loadingRing.overlay.spriteFrame = this.yellowMaterial;
    } else {
        // 即将完成 - 绿色材质
        this.loadingRing.overlay.spriteFrame = this.greenMaterial;
    }
}
```

## ⚙️ 高级配置

### 控制覆盖层的混合模式

在 Sprite 组件中：

**Normal（正常）**：
- 默认模式
- 直接覆盖

**Additive（叠加）**：
- 颜色相加
- 适合发光效果

**Multiply（正片叠底）**：
- 颜色相乘
- 适合阴影效果

### 调整覆盖层的渲染顺序

在节点层级中：

```
loadingRing
├── ringBg       (最底层 - 背景)
├── ringBorder   (中间层 - 描边)
├── ringFg       (上层 - 进度)
└── overlay      (最上层 - 材质) ⭐ 拖到最下面可以作为底纹
```

### 动态切换材质

```typescript
// 在运行时切换材质
ResLoadHelper.loadRes('textures/new_material', SpriteFrame, (err, spriteFrame) => {
    if (!err && this.loadingRing.overlay) {
        this.loadingRing.overlay.spriteFrame = spriteFrame;
    }
});
```

## 🎯 完整使用流程

### Prefab 配置（一次性）

1. 创建 loadingRing 节点结构（含 overlay）
2. 绑定所有 Graphics 和 Sprite 引用
3. 设置基础参数（radius、thickness等）
4. 保存 prefab

### 材质制作（按需）

1. 在 Photoshop/Figma 中设计材质
2. 导出为 PNG（推荐 256×256 或 512×512）
3. 导入到 Cocos Creator 项目
4. 放在 `assets/resources/textures/` 目录

### 材质应用（灵活）

1. 打开 prefab
2. 选中 overlay 节点
3. 在 Sprite 组件的 Sprite Frame 中选择材质
4. 实时预览效果
5. 满意后保存

### 运行时测试

1. 编译脚本
2. 运行游戏
3. 查看加载场景
4. 确认圆环随进度正确增长

## 🎨 材质资源建议

### 推荐的材质库

**内置材质**：
- 使用项目中已有的 UI 元素纹理
- 保持风格统一

**自制材质**：
- 根据游戏主题设计
- 糖果风格：彩色、光滑、甜美
- 现代风格：简约、扁平
- 奢华风格：金属、宝石

**第三方素材**（注意版权）：
- UI 素材网站
- 纹理库
- 免费资源

### 性能优化

**纹理尺寸**：
- 使用 2 的幂次：256、512、1024
- 避免过大的纹理（浪费内存）

**压缩格式**：
- 启用 Creator 的自动压缩
- PNG8 vs PNG24 根据需要选择

**图集打包**：
- 将多个材质打包到一个图集
- 减少 DrawCall

## 📊 对比表

| 特性 | 硬编码颜色 | 材质覆盖层 |
|------|-----------|-----------|
| 设置方式 | 代码中设置 Color | 在编辑器选择图片 |
| 视觉效果 | 纯色 | 纹理、渐变、特效 |
| 修改难度 | 需要改代码重新编译 | 在编辑器中拖拽即可 |
| 实时预览 | ✅（现在支持） | ✅ |
| 性能 | 最优 | 稍有开销（多一个 Sprite） |
| 灵活性 | 一般 | 非常高 |
| 适用场景 | 简单、性能敏感 | 需要丰富视觉效果 |

## 💡 最佳实践

### 推荐方案

**开发阶段**：
- 使用硬编码颜色快速测试功能
- 确认布局和逻辑正确

**美术优化阶段**：
- 添加 overlay 材质覆盖层
- 设计师直接在编辑器中调整
- 无需程序员参与

**发布阶段**：
- 确定最终材质
- 删除不用的材质以减小包体

### 混合使用

**底层 Graphics + 顶层 Overlay**：
- Graphics 绘制基础圆环（性能好）
- Overlay 添加装饰效果（高光、纹理）
- 两者叠加产生丰富视觉

**条件使用**：
```typescript
// 高配设备使用材质，低配设备使用纯色
if (App.device.isHighEnd()) {
    this.loadingRing.overlay.enabled = true;
} else {
    this.loadingRing.overlay.enabled = false;
}
```

## 🚀 快速开始

想要立即看到效果？

1. **打开 startLoading.prefab**
2. **找到 loadingRing 节点**（如果没有，按 PREFAB_WITH_BORDER_GUIDE.md 创建）
3. **右键 loadingRing → 创建 → UI 组件 → Sprite**
4. **重命名为 overlay**
5. **绑定到 LoadingRing 组件的 Overlay 属性**
6. **在 Sprite Frame 中选择任意图片**
7. **立即看到材质应用到圆环！**

## 📝 总结

通过材质覆盖层，你现在可以：
- ✅ 在编辑器中像选择进度条 Frame 一样选择圆环材质
- ✅ 无需写死颜色，灵活更换
- ✅ 实时预览，所见即所得
- ✅ 支持纹理、渐变、特效等丰富效果
- ✅ 保持代码简洁，美术资源与逻辑分离

现在就试试吧！🎨
