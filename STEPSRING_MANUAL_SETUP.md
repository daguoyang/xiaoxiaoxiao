# StepsRing 手动创建指南

如果 prefab 无法拖入，请按照以下步骤手动创建：

## 方法 1：在 Creator 中手动创建节点

### 步骤 1：打开 HUD 场景
1. 在 Cocos Creator 中打开 `assets/resources/prefab/ui2/gameplayHud_v2.prefab`

### 步骤 2：创建根节点
1. 右键点击 `top` 节点
2. 选择 "创建" -> "创建空节点"
3. 命名为 `stepsRing`
4. 设置属性：
   - Position: (0, 0, 0) - 稍后调整
   - Scale: (1, 1, 1)
   - Size: (140, 140)
   - Anchor: (0.5, 0.5)

### 步骤 3：添加 StepsRing 组件
1. 选中 `stepsRing` 节点
2. 在属性检查器中点击 "添加组件"
3. 选择 "自定义脚本组件"
4. 搜索并选择 `StepsRing`

### 步骤 4：创建 ringBg 子节点
1. 右键点击 `stepsRing` 节点
2. 选择 "创建" -> "创建空节点"
3. 命名为 `ringBg`
4. 设置属性：
   - Position: (0, 0, 0)
   - Scale: (1, 1, 1)
   - Size: (140, 140)
   - Anchor: (0.5, 0.5)
5. 添加组件：
   - 点击 "添加组件" -> "2D" -> "Graphics"

### 步骤 5：创建 ringFg 子节点
1. 右键点击 `stepsRing` 节点
2. 选择 "创建" -> "创建空节点"
3. 命名为 `ringFg`
4. 设置属性：
   - Position: (0, 0, 0)
   - Scale: (1, 1, 1)
   - Size: (140, 140)
   - Anchor: (0.5, 0.5)
5. 添加组件：
   - 点击 "添加组件" -> "2D" -> "Graphics"

### 步骤 6：绑定 Graphics 组件
1. 选中根节点 `stepsRing`
2. 在属性检查器中找到 `StepsRing` 组件
3. 将 `ringBg` 节点的 `Graphics` 组件拖到 `Ring Bg` 属性
4. 将 `ringFg` 节点的 `Graphics` 组件拖到 `Ring Fg` 属性

### 步骤 7：调整组件参数（可选）
在 `StepsRing` 组件中可以调整：
- Radius: 58 (圆环半径)
- Thickness: 12 (线条粗细)
- Gap Deg: 2 (段间隙角度)
- 各种颜色配置

### 步骤 8：定位
建议位置：
- 在 lbStep（步数文字）旁边，间距 8-10px
- 或者环绕 lbStep

### 步骤 9：保存并测试
1. 保存 prefab（Ctrl+S / Cmd+S）
2. 运行游戏测试

---

## 方法 2：使用代码动态创建（临时调试用）

如果手动创建也有问题，可以在代码中动态创建：

在 `gameViewCmpt.ts` 的 `loadExtraData` 方法末尾添加：

```typescript
// 动态创建 StepsRing
const stepsRingNode = new Node('stepsRing');
const topNode = this.node.getChildByPath('top');
if (topNode) {
    topNode.addChild(stepsRingNode);
    stepsRingNode.setPosition(200, 0, 0); // 调整位置

    const uitransform = stepsRingNode.addComponent(UITransform);
    uitransform.setContentSize(140, 140);
    uitransform.setAnchorPoint(0.5, 0.5);

    // 创建 ringBg
    const ringBgNode = new Node('ringBg');
    stepsRingNode.addChild(ringBgNode);
    ringBgNode.addComponent(UITransform).setContentSize(140, 140);
    const ringBgGraphics = ringBgNode.addComponent(Graphics);

    // 创建 ringFg
    const ringFgNode = new Node('ringFg');
    stepsRingNode.addChild(ringFgNode);
    ringFgNode.addComponent(UITransform).setContentSize(140, 140);
    const ringFgGraphics = ringFgNode.addComponent(Graphics);

    // 添加 StepsRing 组件
    this.stepsRing = stepsRingNode.addComponent(StepsRing);
    this.stepsRing.ringBg = ringBgGraphics;
    this.stepsRing.ringFg = ringFgGraphics;
}
```

---

## 故障排查

### 问题：找不到 StepsRing 组件
**解决方案**：
1. 确认 `assets/script/ui/StepsRing.ts` 文件存在
2. 在 Creator 中选择 "开发者" -> "重新编译脚本"
3. 重启 Cocos Creator

### 问题：Graphics 组件无法绑定
**解决方案**：
1. 确保 ringBg 和 ringFg 节点都有 Graphics 组件
2. 拖拽时要拖 Graphics 组件本身，不是节点
3. 在属性检查器中，Graphics 组件应该有一个小图标

### 问题：运行时报错 "Cannot read property 'clear' of undefined"
**解决方案**：
1. 检查 ringBg 和 ringFg 是否正确绑定
2. 确保两个 Graphics 组件都已启用（_enabled: true）

### 问题：环形进度不显示
**解决方案**：
1. 检查 stepsRing 节点是否 active
2. 检查层级（Layer）是否正确（应该是 UI_2D）
3. 在 Console 中查看是否有 setup() 被调用的日志
4. 临时在 StepsRing.ts 的 _drawBg() 方法开始添加：
   ```typescript
   console.log('[StepsRing] Drawing background, max=' + this._max);
   ```

---

## 最简单的测试方法

创建一个测试场景：

1. 新建一个空场景
2. 创建 Canvas 节点
3. 在 Canvas 下创建 stepsRing 节点（按照方法1的步骤）
4. 在场景脚本中测试：
   ```typescript
   const ring = this.node.getComponent(StepsRing);
   ring.setup(20);
   ring.setUsed(5, true);
   ```

如果测试场景正常工作，说明组件本身没问题，只是集成位置需要调整。
