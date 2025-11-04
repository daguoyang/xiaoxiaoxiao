# LoadingRing 快速参考

## 节点结构（必须严格遵守）

```
startLoading
└── loadingRing          ← 名字必须是 "loadingRing"
    ├── ringBg           ← 名字必须是 "ringBg"，添加 Graphics 组件
    └── ringFg           ← 名字必须是 "ringFg"，添加 Graphics 组件
```

## 创建步骤（5步）

1. **创建 loadingRing 节点**
   - 右键 startLoading → 创建空节点
   - 重命名为 `loadingRing`
   - Position: (0, 150, 0)
   - UITransform: 300x300, Anchor (0.5, 0.5)

2. **添加 LoadingRing 组件**
   - 选中 loadingRing
   - 添加组件 → 自定义脚本 → LoadingRing

3. **创建 ringBg 节点**
   - 右键 loadingRing → 创建空节点
   - 重命名为 `ringBg`
   - Position: (0, 0, 0)
   - UITransform: 300x300, Anchor (0.5, 0.5)
   - **添加组件 → 渲染组件 → Graphics**

4. **创建 ringFg 节点**
   - 右键 loadingRing → 创建空节点
   - 重命名为 `ringFg`
   - Position: (0, 0, 0)
   - UITransform: 300x300, Anchor (0.5, 0.5)
   - **添加组件 → 渲染组件 → Graphics**

5. **绑定 Graphics 引用**
   - 选中 loadingRing
   - LoadingRing 组件：
     - Ring Bg → 拖入 ringBg 的 Graphics 组件
     - Ring Fg → 拖入 ringFg 的 Graphics 组件

## 参数调整（在 LoadingRing 组件中）

### 位置
```
loadingRing 节点的 Position Y 值：
• 50-100   → 靠下
• 150      → 与进度条同高
• 200-250  → 靠上
```

### 大小
```
Radius（半径）：
• 60   → 小（精致）
• 100  → 中（平衡）⭐ 推荐
• 150  → 大（醒目）
```

### 粗细
```
Thickness（线宽）：
• 10   → 细（优雅）
• 15   → 中（平衡）⭐ 推荐
• 25   → 粗（醒目）
```

### 颜色
```
Color Progress（进度颜色）：
• #00E0B8 → 薄荷青 ⭐ 默认
• #FF9800 → 橙色
• #2196F3 → 蓝色
• #4CAF50 → 绿色
• #E91E63 → 粉色

Color Bg（背景颜色）：
• #C9D4E0 → 灰色 ⭐ 默认
• Alpha 设置为 200（半透明）
```

## 容器尺寸规则

```
容器 = 2 × (Radius + Thickness/2) + 边距

示例：
Radius=100, Thickness=15
→ 容器最小 = 2×(100+7.5) = 215
→ 推荐 = 300
```

## 检查清单

设置完成后，运行游戏前检查：

- [ ] 节点名称正确（loadingRing, ringBg, ringFg）
- [ ] ringBg 和 ringFg 都有 Graphics 组件
- [ ] LoadingRing 组件的引用已绑定
- [ ] Radius 和 Thickness 已设置
- [ ] 颜色已调整
- [ ] Prefab 已保存（Ctrl+S）

## 测试验证

运行游戏，控制台应显示：

```
✅ [LoadingView] LoadingRing found from prefab: true
✅ [LoadingView] LoadingRing from prefab initialized
✅ [LoadingRing] Drawing background ring (solid arc)...
✅ [LoadingRing] Drawing foreground arc, progress=XX%
```

## 常见错误

### 圆环不显示
→ 检查节点名称是否准确
→ 检查 Graphics 组件是否已添加
→ 检查引用是否已绑定

### 圆环被裁剪
→ 增大容器尺寸（UITransform Width/Height）

### 找不到 LoadingRing 组件
→ 开发者 → 重新编译脚本

## 微调流程

1. 修改参数（位置/大小/颜色）
2. Ctrl+S 保存 prefab
3. F5 刷新浏览器
4. 查看效果
5. 重复 1-4

不需要重新编译脚本！
