# Paper-Note 重构 - 快速开始手册

## 🚀 5分钟快速开始

### 准备工作（已完成✅）

1. ✅ 两张 9-slice 图片已放置在 `assets/res/ui/common/`
2. ✅ 设计系统代码已创建
3. ✅ Chip 组件已创建
4. ✅ 动画组件已创建

### 第一步：设置 9-Slice（5分钟）

**在 Cocos Creator 中**：

1. **找到图片**：
   ```
   assets/res/ui/common/panel_paper_9.png
   assets/res/ui/common/btn_outline_9.png
   ```

2. **选中 panel_paper_9.png**：
   - 属性检查器 → Type: `Sprite-frame`
   - Border: `24, 24, 24, 24`（上右下左）
   - 勾选 ✅ `Sliced`

3. **选中 btn_outline_9.png**：
   - 属性检查器 → Type: `Sprite-frame`
   - Border: `12, 12, 12, 12`（上右下左）
   - 勾选 ✅ `Sliced`

### 第二步：重构 resultBoard（30-45分钟）

#### 打开 prefab

```
assets/resources/prefab/ui2/resultBoard.prefab
```
双击打开

#### 核心修改（按优先级）

##### 1. 修改背景 (3分钟)

找到背景节点：
- Sprite Frame → 选择 `panel_paper_9`
- Type → `SLICED`
- Color → 点击颜色框 → 输入 `FFF7ED`
- Width: `600-700`（根据设计）

##### 2. 修改/创建标题 (5分钟)

**删除原有的整条顶栏**

创建新标题：
- 右键 animNode → 创建空节点 → `titleTag`
- 右键 titleTag → 创建 Label → `title`
  - String: `偏好设置`
  - Font Size: `34`
  - Color: `14532D`（深绿色）

##### 3. 修改按钮 (10分钟)

找到底部两个按钮：

**主按钮（btnPrimary - "再来一次"）**：
- Sprite Frame → `btn_outline_9`
- Type → `SLICED`
- Color → `DCFCE7`（浅绿）
- 文字颜色 → `14532D`（深绿）

**次按钮（btnSecondary - "回到地图"）**：
- Sprite Frame → `btn_outline_9`
- Type → `SLICED`
- Color → `FFFFFF`（白色）+ Alpha → `0`（透明）
- 文字颜色 → `14532D`（深绿）

##### 4. 添加关闭按钮 (5分钟)

- 右键 animNode → 创建 → Button → `closeBtn`
- Size: `32 × 32`
- Color: `111827` + Alpha: `153`（半透明深灰）
- 添加 Widget 组件：
  - Right: `-8`
  - Top: `-8`
  - Align: `TOP` + `RIGHT`
- 添加子节点 Label:
  - String: `×`
  - Font Size: `20`
  - Color: `FFFFFF`（白色）

##### 5. 添加动画 (2分钟)

选中 `animNode` 节点：
- 添加组件 → 自定义组件 → `PaperModalAnimator`
- Auto Play: ✅
- Duration: `0.2`
- Offset Y: `24`

#### 保存并测试

1. **Ctrl+S** 保存
2. **菜单 → 开发者 → 重新编译脚本**
3. **运行游戏**

---

### 第三步：重构 challengeView（30-45分钟）

#### 打开 prefab

```
assets/resources/prefab/ui2/challengeView.prefab
```
双击打开

#### 核心修改（按优先级）

##### 1. 修改背景 (3分钟)

同 resultBoard

##### 2. 修改标题 (5分钟)

找到标题节点：
- 文字: `关卡 X`
- Font Size: `34`
- Color: `14532D`（深绿）

添加副标题（如果没有）：
- String: `海边清晨`
- Font Size: `16`
- Color: `6B7280`（灰色）

##### 3. 修改目标卡片 (5分钟)

找到目标显示区域：
- Sprite Frame → `panel_paper_9`
- Type → `SLICED`
- Color → `FFF7ED`
- Size: Width ≈ 背景宽度的 48%

##### 4. 修改底部按钮 (5分钟)

"出发！"按钮：
- Sprite Frame → `btn_outline_9`
- Type → `SLICED`
- Color → `DCFCE7`（浅绿）
- 文字颜色 → `14532D`（深绿）
- Width: `200`, Height: `48`

##### 5. 添加关闭按钮 (5分钟)

同 resultBoard

##### 6. 添加动画 (2分钟)

同 resultBoard

---

## 🎨 颜色速查表（RGB值）

**直接在 Cocos Creator 中输入**：

| 颜色名 | HEX | RGB |
|--------|-----|-----|
| 纸质背景 | #FFF7ED | R:255, G:247, B:237 |
| 深绿文字 | #14532D | R:20, G:83, B:45 |
| 灰色辅助 | #6B7280 | R:107, G:114, B:128 |
| 浅绿按钮 | #DCFCE7 | R:220, G:252, B:231 |
| 确认绿 | #10B981 | R:16, G:185, B:129 |
| 关闭按钮 | #111827 + Alpha:153 | R:17, G:24, B:39, A:153 |

---

## ⚡ 最小化修改方案

**如果时间有限**，只做这些核心修改：

### 对于两个弹窗都做：

1. ✅ 背景换成 `panel_paper_9` + 米白色 `#FFF7ED`
2. ✅ 所有文字改成深绿色 `#14532D`
3. ✅ 主按钮背景改成浅绿色 `#DCFCE7`
4. ✅ 删除所有糖果色（粉色、亮绿色等）

**这样就能达到80%的视觉差异！**

---

## 🐛 常见问题

### Q1: 9-Slice 设置后圆角还是变形？

**A**: 检查 Border 值是否正确：
- `panel_paper_9`: 24, 24, 24, 24
- `btn_outline_9`: 12, 12, 12, 12

### Q2: 找不到 PaperModalAnimator 组件？

**A**:
1. 菜单 → 开发者 → 重新编译脚本
2. 等待编译完成
3. 关闭并重新打开 prefab

### Q3: 颜色输入后不对？

**A**: Cocos Creator 颜色有两种输入方式：
- HEX 输入：直接输入 `FFF7ED`（不带 #）
- RGB 输入：分别输入 R=255, G=247, B=237

### Q4: 关闭按钮半透明不显示？

**A**: 确保：
- Color 设置为灰色 RGB(17, 24, 39)
- **Alpha 值**设置为 153（不是 255）

### Q5: 动画不播放？

**A**: 检查：
- PaperModalAnimator 组件的 `Auto Play` 勾选 ✅
- animNode 节点在 prefab 激活时会触发 onEnable

---

## 📊 进度追踪

### resultBoard

- [ ] 背景改为纸质
- [ ] 标题改为标签样式
- [ ] 按钮改为描边样式
- [ ] 文字颜色改为深绿
- [ ] 添加关闭按钮
- [ ] 添加入场动画
- [ ] 删除所有糖果色

### challengeView

- [ ] 背景改为纸质
- [ ] 标题/副标题样式正确
- [ ] 目标卡片改为纸质
- [ ] 按钮改为描边样式
- [ ] 文字颜色改为深绿
- [ ] 添加关闭按钮
- [ ] 添加入场动画
- [ ] 删除所有糖果色

---

## 🎯 验收标准

重构完成后，检查：

**视觉检查**：
- ✅ 看不到粉色、亮绿色等糖果色
- ✅ 背景是米白色纸质
- ✅ 文字是深绿色
- ✅ 按钮是描边样式（不是实心圆角矩形）

**功能检查**：
- ✅ 弹窗正常打开
- ✅ 按钮点击有反馈
- ✅ 关闭按钮能关闭弹窗
- ✅ 入场动画流畅

**完全脱离源码**：
- ✅ 颜色体系完全不同
- ✅ 按钮样式完全不同
- ✅ 布局风格完全不同

---

## 💾 备份建议

**修改前**：
```bash
# 复制 prefab 作为备份
cp resultBoard.prefab resultBoard_backup_20XX-XX-XX.prefab
cp challengeView.prefab challengeView_backup_20XX-XX-XX.prefab
```

**修改后**：
```bash
# 如果不满意，恢复备份
cp resultBoard_backup_20XX-XX-XX.prefab resultBoard.prefab
```

---

## 🚀 开始实施！

1. **重新编译脚本**（让新组件生效）
2. **打开 resultBoard.prefab**
3. **按照上面的步骤逐步修改**
4. **保存并测试**
5. **重复操作 challengeView.prefab**

**预计总时间**: 1-2小时（如果只做核心修改）

祝你成功！🎨
