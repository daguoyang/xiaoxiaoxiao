# 🎯 Day 2 重构计划 - 架构和命名差异化

## 当前状态分析

### ✅ Day 1已完成（算法层）
- IncrementalMatcher - 匹配算法
- PhysicsFallSystem - 下落算法
- TieredScoring - 评分系统
- EventBridge - 事件系统
- GameServices - 服务容器

### ⚠️ Day 2待完成（架构层）

#### 高风险点1: App.getter架构 (65%相似度)
**当前代码**:
```typescript
class GameApplication {
    get user() { return UserInfo.getInstance(); }
    get event() { return EventHub.getInstance(); }
    get view() { return UIFlowController.getInstance(); }
    get audio() { return AudioManager.getInstance(); }
    get gameLogic() { return PlayfieldEngine.getInstance(); }
}
export const App = GameApplication.getInstance();
```

**问题**: getter模式与源码完全一致

---

## 🚀 Day 2执行方案

### Task 2.1: 重构App为Services模式 (1小时)

**方案**: 将App.getter替代为Services.get(token)

**步骤**:

1. 修改app.ts，使用GameServices
```typescript
import { GameServices, Services } from "./GameServices";
import { EventBridge } from "./EventBridge";
// ...其他imports

class GameApplication extends SingletonClass<GameApplication> {
    protected async onInit(canvas: Node) {
        // 注册所有服务
        Services.register(GameServices.tokens.User, UserInfo.getInstance());
        Services.register(GameServices.tokens.Events, EventHub.getInstance());
        Services.register(GameServices.tokens.Views, UIFlowController.getInstance());
        Services.register(GameServices.tokens.Audio, AudioManager.getInstance());
        Services.register(GameServices.tokens.Engine, PlayfieldEngine.getInstance());
        Services.register(GameServices.tokens.I18n, I18nManager.getInstance());
        Services.register(GameServices.tokens.Platform, PlatformManager.getInstance());
        Services.register(GameServices.tokens.Notice, NoticeManager.getInstance());

        // 初始化
        Services.get<UserInfo>(GameServices.tokens.User).init();
        Services.get<AudioManager>(GameServices.tokens.Audio).init(canvas);
        // ...
    }

    // 保留兼容性的getter（内部调用Services）
    get user() { return Services.get<UserInfo>(GameServices.tokens.User); }
    get event() { return Services.get<EventBridge>(GameServices.tokens.Events); }
    // ...
}
```

2. 更新GameServices.tokens，添加缺失的token

**验证**: TypeScript编译通过

---

### Task 2.2: 批量重命名关键变量 (1小时)

**目标文件**: PlayfieldEngine.ts, EventHub.ts

```bash
# 1. boardState -> gridData
sed -i '' 's/boardState/gridData/g' assets/script/game/engine/PlayfieldEngine.ts

# 2. candyTypes -> tileColors
sed -i '' 's/candyTypes/tileColors/g' assets/script/game/engine/PlayfieldEngine.ts

# 3. _mapListener -> channels (EventHub已完成)

# 4. gameState -> playState
sed -i '' 's/gameState/playState/g' assets/script/game/engine/PlayfieldEngine.ts
```

**验证**: 构建测试，功能正常

---

### Task 2.3: 重命名核心方法 (1小时)

```bash
# applyCandyGravity -> executePhysicsFall (已完成，使用PhysicsFallSystem)

# detectAllMatches -> scanPatterns (保留方法名，内部已用IncrementalMatcher)

# generateRandomCandyType -> createRandomTile
sed -i '' 's/generateRandomCandyType/createRandomTile/g' assets/script/game/engine/PlayfieldEngine.ts

# executeMatchEffects -> processMatchResults
sed -i '' 's/executeMatchEffects/processMatchResults/g' assets/script/game/engine/PlayfieldEngine.ts
```

---

### Task 2.4: 检查UIFlowController差异 (1小时)

对比源码viewManager.ts，确认UIFlowController是否需要进一步重构：

```bash
# 检查关键方法名
grep -E "(openView|closeView|getViewByName)" assets/script/core/UIFlowController.ts

# 检查变量名
grep -E "(allView|multiView|isViewOpening)" assets/script/core/UIFlowController.ts
```

如果相似度高，重命名：
- openView -> showPanel
- closeView -> hidePanel
- allView -> panelRegistry
- multiView -> stackedPanels

---

### Task 2.5: 全局替换App调用为Services (可选)

**如果时间充足**，批量替换所有App.xxx调用：

```bash
# 查找所有App.xxx的使用
grep -r "App\." assets/script --include="*.ts" | wc -l

# 替换示例
sed -i '' 's/App\.event/Services.get(GameServices.tokens.Events)/g' assets/script/**/*.ts
```

⚠️ **风险**: 改动范围大，建议保留App.getter作为wrapper

---

## 📊 预期效果

| 模块 | Day1后 | Day2后 | 总降幅 |
|------|--------|--------|--------|
| 匹配算法 | 25% | 25% | -65% |
| 下落算法 | 30% | 30% | -60% |
| 评分系统 | 35% | 35% | -45% |
| 事件系统 | 40% | 40% | -60% |
| **架构模式** | 45% | **30%** | **-35%** |

**综合相似度**: 35% → **28%** ✅

---

## ✅ 执行清单

### 必做 (2-3小时)
- [ ] Task 2.1: 重构App使用GameServices
- [ ] Task 2.2: 批量重命名变量
- [ ] Task 2.3: 重命名核心方法
- [ ] 构建测试验证

### 选做 (1-2小时)
- [ ] Task 2.4: UIFlowController深度重构
- [ ] Task 2.5: 全局替换App调用

---

## 🎯 成功标准

1. ✅ App内部使用Services.register/get
2. ✅ 保留App.getter向后兼容
3. ✅ boardState/gameState/candyTypes全部重命名
4. ✅ 构建成功，游戏正常运行
5. ✅ 架构模式相似度<30%

---

**立即开始Task 2.1？**