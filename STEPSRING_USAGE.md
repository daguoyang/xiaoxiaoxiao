# StepsRing 环形步数进度条 - 使用说明

## 📦 已完成的工作

### 1. 组件文件
- ✅ `assets/script/ui/StepsRing.ts` - 环形进度条组件
- ✅ `assets/script/ui/StepsRing.ts.meta` - 组件元数据

### 2. Prefab 文件
- ✅ `assets/resources/prefab/ui2/stepsRing.prefab` - 预制体
- ✅ `assets/resources/prefab/ui2/stepsRing.prefab.meta` - 预制体元数据

### 3. 集成修改
- ✅ `assets/script/game/ui/gameViewCmpt.ts` - 游戏视图集成
- ✅ `assets/script/definitions/pathMap.ts` - 路径映射

## 🎨 组件特性

### 视觉效果
- **半径**: 58px（可配置）
- **线宽**: 12px（可配置）
- **段间隙**: 2°（可配置）
- **分段显示**: 根据最大步数自动分段

### 颜色方案
- **正常状态（>25%）**: 绿色→蓝色渐变 (#28D07F → #14B3CC)
- **警告状态（≤25%）**: 黄色 (#FFC44D)
- **危险状态（≤10%）**: 红色 (#FF6A5E)
- **灰色底段**: #BFC6D6，85% 不透明度

### 动画效果
- **每消耗1步**: 1.1→1.0 缩放动画（120ms，quadOut）
- **触达阈值**: 脉冲动画 1.0→1.08→1.0（400ms）

## 🔧 在 Cocos Creator 中使用

### 步骤 1: 添加 Prefab 到场景
1. 打开 Cocos Creator
2. 在资源管理器中找到 `assets/resources/prefab/ui2/stepsRing.prefab`
3. 将 prefab 拖入 `gameplayHud_v2.prefab` 的层级面板
4. 放置位置：`top` 节点下，命名为 `stepsRing`
5. 调整位置：建议在步数文字（lbStep）附近，间距 8-10px

### 步骤 2: 预制体结构
```
stepsRing (Node)
  - StepsRing 组件
  ├─ ringBg (Node)  // 灰色底段
  │   └─ Graphics 组件
  └─ ringFg (Node)  // 彩色剩余段
      └─ Graphics 组件
```

### 步骤 3: 验证集成
代码已自动集成，包括：
- 关卡开始时：自动调用 `stepsRing.setup(maxSteps)`
- 每次扣步数时：自动调用 `stepsRing.setUsed(usedSteps, true)`

## 📍 建议的布局位置

### 方案 A：步数文字旁边
```
[头像] [步数: 20] [环形进度]
```
- 位置：lbStep 右侧 8-10px
- 对齐：与步数文字垂直居中

### 方案 B：环绕步数文字
```
     [环形进度]
    在中心显示步数
```
- 位置：lbStep 设置为环的子节点
- 对齐：环中心与文字中心重合

## 🎯 组件 API

### `setup(maxSteps: number)`
初始化环形进度条
- **参数**: `maxSteps` - 最大步数
- **调用时机**: 关卡开始时
- **示例**: `this.stepsRing.setup(20);`

### `setUsed(usedSteps: number, animate: boolean = true)`
更新已使用的步数
- **参数**:
  - `usedSteps` - 已用步数（0 到 maxSteps）
  - `animate` - 是否播放动画（默认 true）
- **调用时机**: 每次扣减步数后
- **示例**: `this.stepsRing.setUsed(5, true);`

## ⚙️ 可配置属性

在 Cocos Creator 的属性检查器中可以调整：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| ringBg | Graphics | - | 灰色底段（必须绑定） |
| ringFg | Graphics | - | 彩色剩余段（必须绑定） |
| radius | Number | 58 | 圆环半径（px） |
| thickness | Number | 12 | 线条粗细（px） |
| gapDeg | Number | 2 | 段间隙角度（度） |
| colorRemainA | Color | #28D07F | 正常状态起点颜色 |
| colorRemainB | Color | #14B3CC | 正常状态终点颜色 |
| colorWarn | Color | #FFC44D | 警告状态颜色（25%） |
| colorDanger | Color | #FF6A5E | 危险状态颜色（10%） |
| colorBg | Color | #BFC6D6 | 灰色底段颜色 |

## 🧪 测试要点

1. **不同步数测试**
   - 20 步（默认）
   - 10 步（少量）
   - 36 步（大量）
   - 验证段数和间隙是否正常

2. **颜色切换测试**
   - 剩余步数 > 25%：绿蓝渐变
   - 剩余步数 = 5（25%）：切换到黄色 + 脉冲
   - 剩余步数 = 2（10%）：切换到红色 + 脉冲

3. **动画测试**
   - 每次扣步：1.1→1.0 缩放流畅
   - 阈值触发：脉冲动画清晰
   - 连续扣步：动画不卡顿

4. **性能测试**
   - Graphics 绘制无明显卡顿
   - 内存占用正常
   - 不同设备上表现一致

## ⚠️ 注意事项

1. **Prefab 必须包含两个 Graphics 子节点**，分别命名为 `ringBg` 和 `ringFg`
2. **必须在 Creator 中手动添加 prefab 到 HUD**，代码只负责功能集成
3. **阈值适合 20 步左右的关卡**，步数差异大的关卡可能需要调整百分比
4. **Graphics 绘制在节点本地坐标 (0,0)**，注意锚点居中
5. **不使用外部材质或着色器**，纯 cc.Graphics 绘制

## 🔍 故障排查

### 问题：环形进度不显示
- 检查 prefab 是否正确添加到 HUD 的 `top` 节点下
- 检查节点命名是否为 `stepsRing`
- 检查 PathMap 路径是否为 `'top/stepsRing'`
- 在 Creator 控制台查看是否有报错

### 问题：颜色不正确
- 检查 StepsRing 组件的颜色属性设置
- 确认 ringBg 和 ringFg 是否正确绑定到组件

### 问题：动画不流畅
- 减少 gapDeg（段间隙）
- 检查是否在短时间内频繁调用 setUsed
- 确认设备性能是否足够

## 📝 代码集成示例

```typescript
// 关卡初始化
setLevelInfo() {
    let steps = this.data.moveCount - 10 > 0 ? this.data.moveCount - 10 : this.data.moveCount;
    this.stepCount = steps;

    // 初始化环形进度
    if (this.stepsRing) {
        this.stepsRing.setup(steps);
    }
}

// 更新步数
updateStep() {
    if (this.stepCount < 0) this.stepCount = 0;
    CocosHelper.updateLabelText(this.lbStep, this.stepCount);

    // 更新环形进度
    if (this.stepsRing && this.data) {
        const maxSteps = this.data.moveCount - 10 > 0 ? this.data.moveCount - 10 : this.data.moveCount;
        const usedSteps = maxSteps - this.stepCount;
        this.stepsRing.setUsed(usedSteps, true);
    }
}
```

## ✅ 完成清单

- [x] StepsRing.ts 组件创建
- [x] stepsRing.prefab 预制体创建
- [x] gameViewCmpt.ts 集成
- [x] PathMap 路径配置
- [ ] **在 Creator 中添加 prefab 到 HUD**（需要手动操作）
- [ ] **调整环形进度条位置**（需要手动操作）
- [ ] 游戏测试
- [ ] 性能验证

---

**最后一步**：请在 Cocos Creator 中打开项目，将 `stepsRing.prefab` 添加到 `gameplayHud_v2.prefab` 的 `top` 节点下，调整位置后运行测试！
