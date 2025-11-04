# Paper-Note 便签风 UI 重构完整指南

## 🎯 目标

将 `resultBoard`（设置弹窗）和 `challengeView`（关卡开始弹窗）重构为 Paper-Note 便签纸风格，**完全脱离糖果/霓虹系风格**。

## ✅ 已完成的准备工作

### 1. 设计系统组件
- ✅ `PaperNoteDesignSystem.ts` - 颜色、尺寸、字体等设计 Token
- ✅ `PaperChipToggle.ts` - Chip 开关组件
- ✅ `PaperModalAnimator.ts` - 弹窗动画组件

### 2. 9-Slice 图片资源
- ✅ `assets/res/ui/common/panel_paper_9.png` - 米白纸质卡片
- ✅ `assets/res/ui/common/btn_outline_9.png` - 描边胶囊按钮

## 📋 设计规范

### 颜色系统
```
paper: #FFF7ED        (米白纸质)
stroke: #D6BFA3       (描边色)
textPrimary: #14532D  (主文字 - 深绿)
textSub: #6B7280      (辅助文字 - 灰色)
accentAmber: #F59E0B  (琥珀色强调)
accentBlue: #2563EB   (蓝色强调)
okGreen: #10B981      (确认绿)
chipOffBg: #F1F5F9    (Chip关闭背景)
chipOnBg: #ECFDF5     (Chip开启背景)
```

### 圆角
```
panel=20    (面板)
button=24   (按钮)
chip=18     (Chip)
```

### 按钮规范
- Primary（主按钮）：填充 #DCFCE7，描边 #14532D，文字 #14532D
- Secondary（次按钮）：填充透明，描边 #14532D，文字 #14532D
- 高度 48，圆角 24，左右内边距≥20

### Chip 开关
- 容器 112×36，圆角 18，1px 描边
- ON：bg #ECFDF5、border #10B981、文案"开"
- OFF：bg #F1F5F9、border #CBD5E1、文案"关"

## 🏗️ Prefab 重构步骤

## A. resultBoard（设置弹窗）重构

### 第一步：设置 9-Slice 图片

1. **打开 Cocos Creator**

2. **找到图片资源**：
   - `assets/res/ui/common/panel_paper_9.png`
   - `assets/res/ui/common/btn_outline_9.png`

3. **设置 9-Slice**：
   - 选中 `panel_paper_9.png`
   - 属性检查器 → Type: `Sprite-frame`
   - Border: `Top=24, Bottom=24, Left=24, Right=24`
   - 勾选 `Sliced`

   - 选中 `btn_outline_9.png`
   - 属性检查器 → Type: `Sprite-frame`
   - Border: `Top=12, Bottom=12, Left=12, Right=12`
   - 勾选 `Sliced`

### 第二步：打开 resultBoard.prefab

1. 资源管理器 → `assets/resources/prefab/ui2/resultBoard.prefab`
2. 双击打开

### 第三步：重构节点结构

**目标结构**：
```
resultBoard
└─ animNode (保留原有动画节点)
   ├─ bg (panel_paper_9, SLICED, color=#FFF7ED)
   ├─ titleTag
   │  ├─ tagBg (btn_outline_9, SLICED, stroke=#14532D, fill=透明, h=36)
   │  └─ title (Label "偏好设置", size=34, color=#14532D)
   ├─ content (Layout: Vertical, spacing=14, padding=20)
   │  ├─ row1 (Layout: Horizontal, spacing=12)
   │  │  ├─ chipSound (Chip 开关 - 音效)
   │  │  └─ chipMusic (Chip 开关 - 音乐)
   │  ├─ row2 (Layout: Horizontal, space-between)
   │  │  ├─ heartsInfo (icon_heart + Label "x3")
   │  │  └─ hint (Label "恢复：每30分钟 +1", size=14, color=#6B7280)
   ├─ footer (Layout: Horizontal, spacing=12)
   │  ├─ btnSecondary ("回到地图")
   │  └─ btnPrimary ("再来一次")
   └─ closeBtn (直径32圆，bg=rgba(17,24,39,0.6)，白色✕)
```

**操作步骤**：

#### 1. 修改背景（bg）

**找到现有的背景节点**（可能叫 bg、background 等）：
- 如果找不到，创建新节点：右键 animNode → 创建 → UI 组件 → Sprite
- 重命名为 `bg`
- 设置：
  - Sprite Frame: 选择 `panel_paper_9`
  - Type: `SLICED`
  - Color: RGB(255, 247, 237) = #FFF7ED
  - Size Mode: `CUSTOM`
  - Width: `屏宽 * 0.84`（约 600-700，根据设计稿）
  - Height: 根据内容自适应（约 400-600）

#### 2. 创建标题标签（titleTag）

删除原有的整条顶栏背景，改用标签样式：

1. **创建 titleTag 节点**：
   - 右键 animNode → 创建空节点
   - 重命名为 `titleTag`
   - Position: `Y=200`（靠近顶部）

2. **创建标签背景**：
   - 右键 titleTag → 创建 → UI 组件 → Sprite
   - 重命名为 `tagBg`
   - Sprite Frame: `btn_outline_9`
   - Type: `SLICED`
   - Color: 白色 RGB(255, 255, 255, 0) = 透明
   - 描边颜色需要通过自定义材质或叠加实现
   - Width: 120, Height: 36

3. **创建标题文字**：
   - 右键 titleTag → 创建 → UI 组件 → Label
   - 重命名为 `title`
   - String: `偏好设置`
   - Font Size: 34
   - Color: RGB(20, 83, 45) = #14532D
   - Overflow: SHRINK
   - Horizontal Align: CENTER
   - Vertical Align: CENTER

#### 3. 创建内容区（content）

1. **创建 content 容器**：
   - 右键 animNode → 创建空节点
   - 重命名为 `content`
   - Position: `Y=0`（居中偏上）
   - 添加组件 → UI 组件 → Layout
     - Type: `VERTICAL`
     - Spacing Y: 14
     - Padding: Left=20, Right=20, Top=20, Bottom=20

2. **创建 row1（Chip 开关行）**：
   - 右键 content → 创建空节点 → `row1`
   - 添加 Layout 组件
     - Type: `HORIZONTAL`
     - Spacing X: 12
     - Resize Mode: `CONTAINER`

3. **创建 chipSound（音效开关）**：
   - 右键 row1 → 创建空节点 → `chipSound`
   - Size: Width=112, Height=36
   - 添加组件 → UI 组件 → Sprite
     - Sprite Frame: `btn_outline_9`
     - Type: `SLICED`
     - Color: RGB(241, 245, 249) = #F1F5F9（关闭状态）

   - 创建子节点 `icon`（左侧音量图标，20×20）
   - 创建子节点 `stateLabel`（右侧状态文字）
     - String: `关`
     - Font Size: 14
     - Color: RGB(107, 114, 128) = #6B7280

   - 添加组件 → 自定义组件 → `PaperChipToggle`
     - 绑定 background、icon、stateLabel

4. **创建 chipMusic（音乐开关）**：
   - 同 chipSound，但图标改为音符

5. **创建 row2（体力信息行）**：
   - 右键 content → 创建空节点 → `row2`
   - 添加 Layout 组件
     - Type: `HORIZONTAL`
     - Horizontal Direction: `LEFT_TO_RIGHT`
     - Spacing X: 12

   - 创建 `heartsInfo`（爱心图标 + 数量）
   - 创建 `hint`（提示文字）
     - String: `恢复：每30分钟 +1`
     - Font Size: 14
     - Color: RGB(107, 114, 128) = #6B7280

#### 4. 创建底部按钮区（footer）

1. **创建 footer 容器**：
   - 右键 animNode → 创建空节点 → `footer`
   - Position: `Y=-200`（靠近底部）
   - 添加 Layout 组件
     - Type: `HORIZONTAL`
     - Spacing X: 12

2. **创建 btnSecondary（次按钮）**：
   - 右键 footer → 创建 → UI 组件 → Button
   - 重命名为 `btnSecondary`
   - 添加 Sprite 组件
     - Sprite Frame: `btn_outline_9`
     - Type: `SLICED`
     - Color: 透明 RGBA(255, 255, 255, 0)
   - Size: Width=150, Height=48

   - 创建子节点 Label
     - String: `回到地图`
     - Font Size: 16
     - Color: RGB(20, 83, 45) = #14532D

3. **创建 btnPrimary（主按钮）**：
   - 右键 footer → 创建 → UI 组件 → Button
   - 重命名为 `btnPrimary`
   - 添加 Sprite 组件
     - Sprite Frame: `btn_outline_9`
     - Type: `SLICED`
     - Color: RGB(220, 252, 231) = #DCFCE7
   - Size: Width=150, Height=48

   - 创建子节点 Label
     - String: `再来一次`
     - Font Size: 16
     - Color: RGB(20, 83, 45) = #14532D
     - 可选：添加发光动画

#### 5. 创建关闭按钮（closeBtn）

1. **创建 closeBtn**：
   - 右键 animNode → 创建 → UI 组件 → Button
   - 重命名为 `closeBtn`
   - 添加 Sprite 组件（圆形背景）
     - Color: RGBA(17, 24, 39, 153) ≈ rgba(17,24,39,0.6)
   - Size: Width=32, Height=32

   - 添加 Widget 组件
     - Right: -8
     - Top: -8
     - Align Mode: `TOP` | `RIGHT`

   - 创建子节点 Label
     - String: `✕`
     - Font Size: 20
     - Color: RGB(255, 255, 255) = 白色

#### 6. 添加动画组件

1. **选中 animNode**
2. **添加组件 → 自定义组件 → `PaperModalAnimator`**
   - Auto Play: ✅
   - Duration: 0.2
   - Offset Y: 24

### 第四步：保存并测试

1. **Ctrl+S** 保存 prefab
2. **菜单 → 开发者 → 重新编译脚本**
3. **运行游戏测试**

---

## B. challengeView（关卡开始弹窗）重构

### 节点结构

```
challengeView
└─ animNode
   ├─ bg (panel_paper_9, SLICED, 宽=屏宽*0.88)
   ├─ header
   │  ├─ title (Label "关卡 1", size=34, color=#14532D)
   │  └─ subtitle (Label "海边清晨", size=16, color=#6B7280)
   ├─ body (Layout: Horizontal, spacing=12, paddingX=20)
   │  ├─ targetCard (panel_paper_9, w≈bg*0.48, h=110, corner=16)
   │  │  ├─ foldSticker (24×24 小贴纸 PNG, 右上角)
   │  │  └─ targets (目标图标 + 数量)
   │  └─ rewardInfo (Label 列表，两行说明)
   ├─ tools (ScrollView Horizontal, height=92)
   │  └─ toolChip* (直径72圆形描边卡 + 下方12px小标题)
   ├─ footer
   │  └─ btnPrimary ("出发！")
   └─ closeBtn
```

### 重构步骤

#### 1. 修改背景（bg）

- Sprite Frame: `panel_paper_9`
- Type: `SLICED`
- Color: RGB(255, 247, 237) = #FFF7ED
- Width: `屏宽 * 0.88`
- Height: 根据内容（约 500-700）

#### 2. 创建头部（header）

1. **创建 header 容器**：
   - 右键 animNode → 创建空节点 → `header`
   - Position: `Y=250`
   - 添加 Layout 组件
     - Type: `VERTICAL`
     - Spacing Y: 4

2. **创建标题**：
   - 右键 header → 创建 → UI 组件 → Label → `title`
   - String: `关卡 1`
   - Font Size: 34
   - Color: RGB(20, 83, 45) = #14532D

3. **创建副标题**：
   - 右键 header → 创建 → UI 组件 → Label → `subtitle`
   - String: `海边清晨`
   - Font Size: 16
   - Color: RGB(107, 114, 128) = #6B7280

#### 3. 创建主体（body）

1. **创建 body 容器**：
   - 右键 animNode → 创建空节点 → `body`
   - Position: `Y=100`
   - 添加 Layout 组件
     - Type: `HORIZONTAL`
     - Spacing X: 12
     - Padding: Left=20, Right=20

2. **创建目标卡片（targetCard）**：
   - 右键 body → 创建 → UI 组件 → Sprite → `targetCard`
   - Sprite Frame: `panel_paper_9`
   - Type: `SLICED`
   - Color: RGB(255, 247, 237)
   - Width: `bg宽度 * 0.48`
   - Height: 110

   - 创建 `foldSticker`（右上角小贴纸，24×24）
   - 创建 `targets`（目标列表）

3. **创建奖励信息（rewardInfo）**：
   - 右键 body → 创建空节点 → `rewardInfo`
   - 添加 Layout 组件 → VERTICAL
   - 创建多个 Label 显示奖励

#### 4. 创建工具栏（tools）

1. **创建 ScrollView**：
   - 右键 animNode → 创建 → UI 组件 → ScrollView → `tools`
   - Height: 92
   - Direction: `HORIZONTAL`

2. **创建 content 节点**（ScrollView 自动创建）

3. **创建工具卡片（toolChip）**：
   - 右键 content → 创建空节点 → `toolChip1`
   - Size: Width=72, Height=72
   - 添加 Sprite 组件（圆形描边）
   - 创建子节点 Label（工具名称，12px，下方）

#### 5. 创建底部按钮（footer）

- 右键 animNode → 创建空节点 → `footer`
- Position: `Y=-250`
- 创建 `btnPrimary`
  - String: `出发！`
  - Width: 200, Height: 48
  - Color: RGB(220, 252, 231) = #DCFCE7

#### 6. 创建关闭按钮（closeBtn）

同 resultBoard

#### 7. 添加动画组件

同 resultBoard

---

## 🎨 样式差异总结

### 与源码的完全区别

| 源码风格 | Paper-Note 风格 |
|---------|----------------|
| 高饱和粉/绿糖果底 | 米白纸质 #FFF7ED |
| 圆形亮绿按钮 | 描边胶囊按钮 |
| 整条顶栏 | 中置标签 titleTag |
| 垂直布局 | 纸卡 + 左右分栏 |
| 糖果图标 | 线框图标 |
| 霓虹发光 | 轻发光（可选）|
| 弹跳缩放动画 | Y轴平移 + 淡入 |

### 颜色体系完全不同

- **源码**：粉色、绿色、紫色等高饱和度糖果色
- **Paper-Note**：米白、深绿、灰色等低饱和度自然色

### 字体层级清晰

- Title: 34px, Semibold, #14532D
- Subtitle: 16px, Regular, #6B7280
- Body: 14px, Regular, #6B7280
- Caption: 12px, Regular, #6B7280

---

## ⚠️ 注意事项

### 1. 9-Slice 设置

**必须正确设置 9-Slice**，否则圆角会拉伸变形：
- `panel_paper_9`: Inset 24,24,24,24
- `btn_outline_9`: Inset 12,12,12,12

### 2. 描边颜色

Cocos Creator 的 Sprite 组件**没有独立的描边颜色属性**。

**解决方案**：
- 方案1：图片本身带描边（推荐）✅
- 方案2：使用两个 Sprite 叠加（底层描边，上层填充）
- 方案3：自定义 Shader 材质

由于你的图片已经带了描边，直接使用即可。

### 3. 层级顺序

确保节点绘制顺序正确：
```
bg (最底层)
content (中间层)
closeBtn (最上层)
```

### 4. Widget 定位

关闭按钮使用 Widget 外悬定位：
- Right: -8
- Top: -8
- 确保按钮在面板外侧

### 5. 动画组件

**PaperModalAnimator** 会在 `onEnable` 时自动播放。

如果不想自动播放，取消勾选 `Auto Play`。

---

## 🔧 代码集成

### 在 TypeScript 中使用

```typescript
import { PaperColors, PaperSizes } from '../../ui/PaperNoteDesignSystem';
import { PaperChipToggle, ChipState } from '../../ui/PaperChipToggle';

// 设置颜色
mySprite.color = PaperColors.PAPER;
myLabel.color = PaperColors.TEXT_PRIMARY;

// Chip 开关回调
const chipSound = this.node.getComponentInChildren(PaperChipToggle);
chipSound.setToggleCallback((newState) => {
    if (newState === ChipState.ON) {
        console.log('音效已开启');
    } else {
        console.log('音效已关闭');
    }
});
```

---

## 🚀 快速检查清单

### resultBoard（设置弹窗）

- [ ] 背景使用 panel_paper_9，颜色 #FFF7ED
- [ ] 标题使用标签样式（titleTag）
- [ ] 两个 Chip 开关（音效、音乐）
- [ ] 体力信息显示
- [ ] 两个按钮（主、次）样式正确
- [ ] 关闭按钮外悬定位
- [ ] 入场动画正常播放

### challengeView（关卡开始弹窗）

- [ ] 背景使用 panel_paper_9，颜色 #FFF7ED
- [ ] 头部包含标题和副标题
- [ ] 目标卡片使用 panel_paper_9
- [ ] 工具栏横向滚动
- [ ] 主按钮样式正确
- [ ] 关闭按钮外悬定位
- [ ] 入场动画正常播放

### 整体风格

- [ ] **完全没有**糖果色（粉、绿、紫等高饱和色）
- [ ] **完全没有**圆形亮绿按钮
- [ ] **完全没有**整条顶栏背景
- [ ] 使用米白纸质背景
- [ ] 使用深绿文字
- [ ] 使用描边胶囊按钮
- [ ] 动画是 Y轴平移 + 淡入（不是缩放弹跳）

---

## 📊 实施时间估计

- **准备工作**（已完成）：30分钟
- **resultBoard 重构**：60-90分钟
- **challengeView 重构**：60-90分钟
- **测试和调整**：30-60分钟

**总计**：3-4.5小时

---

## 💡 最佳实践

### 1. 先改一个，再改另一个

建议先完成 `resultBoard`，测试通过后，再开始 `challengeView`。

### 2. 保留备份

在修改前复制 prefab：
- `resultBoard.prefab` → `resultBoard_old.prefab`
- `challengeView.prefab` → `challengeView_old.prefab`

### 3. 分步测试

每完成一个大模块（如背景、标题、按钮等），就保存并运行测试。

### 4. 使用 Widget 对齐

使用 Widget 组件确保在不同屏幕尺寸下的一致性。

---

## 🎯 成功标准

重构成功的标志：

1. ✅ **视觉上**：看不到任何糖果色、霓虹色
2. ✅ **颜色上**：只使用 Paper-Note 设计 Token 中的颜色
3. ✅ **布局上**：使用纸卡 + 分栏布局
4. ✅ **按钮上**：使用描边胶囊按钮（不是圆形填充按钮）
5. ✅ **动画上**：使用 Y轴平移 + 淡入（不是缩放弹跳）
6. ✅ **字体上**：使用统一的字体层级
7. ✅ **功能上**：所有交互正常工作

---

## 📝 总结

通过这次重构，两个弹窗将：
- 完全脱离糖果消消乐的视觉风格
- 采用清新、自然的便签纸风格
- 保持功能完整性
- 提升用户体验

现在开始动手吧！💪
