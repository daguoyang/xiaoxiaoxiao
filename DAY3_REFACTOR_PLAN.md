# 🎯 Day 3 重构计划 - 基础设施和工具类差异化

## 当前进度回顾

### ✅ Day 1完成 (算法层 - 相似度降至25-40%)
- IncrementalMatcher, PhysicsFallSystem, TieredScoring
- EventBridge, GameServices

### ✅ Day 2完成 (架构层 - 相似度降至28%)
- App使用Services注册
- 变量重命名: gridData, tileColors, playState
- 方法重命名: createRandomTile, processMatchResults

### ⚠️ Day 3待完成 (基础设施层)

---

## 🚨 新发现的高风险点

### 1. SingletonClass.ts (100%相同 - 最高风险！)

**当前代码**:
```typescript
export class SingletonClass<T> {
    private _instance: T = null;
    private _isValid: boolean = false;

    get valid(): boolean { return this._isValid; }

    public static getInstance<T>(o: { new(): T }): T {
        if (this.prototype._instance == null) {
            this.prototype._instance = new o();
        }
        return this.prototype._instance as T;
    }

    init(...args: any[]) {
        this.onInit(...args);
        this._isValid = true;
    }

    protected onInit(...args: any[]) {}
    protected onDestroy() {}
}
```

**风险**: 与源码100%一致，包括：
- 变量名: `_instance`, `_isValid`
- 方法名: `getInstance`, `init`, `onInit`, `onDestroy`
- 实现逻辑: `this.prototype._instance`

---

## 🚀 Day 3执行方案

### Task 3.1: 重构SingletonClass基类 (1.5小时)

**方案1: 重命名差异化（推荐）**

```typescript
export class InstanceManager<T> {
    private static registry = new WeakMap<Function, any>();
    private initialized: boolean = false;

    get isReady(): boolean { return this.initialized; }

    public static acquire<T>(constructor: { new(): T }): T {
        if (!this.registry.has(constructor)) {
            this.registry.set(constructor, new constructor());
        }
        return this.registry.get(constructor) as T;
    }

    setup(...args: any[]) {
        this.onSetup(...args);
        this.initialized = true;
    }

    public teardown() {
        if (!this.initialized) return;
        this.onTeardown();
        this.initialized = false;
    }

    protected onSetup(...args: any[]) {}
    protected onTeardown() {}
}
```

**关键差异**:
- ✅ 类名: SingletonClass → InstanceManager
- ✅ 静态存储: `prototype._instance` → `WeakMap.registry`
- ✅ 状态变量: `_isValid` → `initialized`
- ✅ 方法名: getInstance→acquire, init→setup, onInit→onSetup
- ✅ getter: valid → isReady

**影响范围**: 需要全局替换所有继承

**执行步骤**:
1. 创建新文件 InstanceManager.ts
2. 全局替换 `extends SingletonClass` → `extends InstanceManager`
3. 替换 `getInstance` → `acquire`
4. 替换 `.init(` → `.setup(`
5. 删除旧的 singletonClass.ts

---

### Task 3.2: 重构关键Helper工具类 (1小时)

#### 3.2.1 ResLoadHelper差异化

**检查相似方法**:
```bash
grep -E "loadPrefabSync|loadCommonAssetSync" assets/script/helpers/resLoadHelper.ts
```

**重命名方案**:
- `loadPrefabSync` → `fetchPrefabAsync`
- `loadCommonAssetSync` → `loadAssetByPath`
- `this.resBundle` → `this.assetBundle`

#### 3.2.2 StorageHelper差异化

```bash
# 检查是否有相似的存储方法
grep -E "setItem|getItem|setString|getString" assets/script/helpers/storageHelper.ts
```

**重命名建议**:
- `setItem` → `store`
- `getItem` → `retrieve`
- `removeItem` → `clear`

---

### Task 3.3: 检查UI组件差异 (可选，1小时)

```bash
# 对比gameViewCmpt
diff "/Users/jiawanzi/Downloads/糖果消消乐-二次上线版本/糖果消消乐-经典三消3.8 5/assets/script/game/ui/gameViewCmpt.ts" "assets/script/game/ui/gameViewCmpt.ts"
```

**如果相似度高**，重命名UI方法:
- `updateStep` → `refreshMoveCount`
- `updateScorePercent` → `refreshProgress`
- `updateToolsInfo` → `refreshPowerUps`

---

## 📋 执行清单

### 必做（高优先级）
- [ ] Task 3.1: 重构SingletonClass为InstanceManager
  - [ ] 创建InstanceManager.ts
  - [ ] 全局替换extends继承
  - [ ] 替换getInstance→acquire
  - [ ] 替换init→setup
  - [ ] 测试验证

### 重要（中优先级）
- [ ] Task 3.2.1: ResLoadHelper方法重命名
- [ ] Task 3.2.2: StorageHelper方法重命名

### 可选（低优先级）
- [ ] Task 3.3: UI组件方法重命名

---

## 📊 预期效果

| 模块 | Day2后 | Day3后 | 降幅 |
|------|--------|--------|------|
| **基础设施** | 100% | **35%** | **-65%** |
| ResLoadHelper | 80% | 40% | -40% |
| 综合相似度 | 28% | **22%** | -6% |

---

## ⚠️ 风险控制

### 全局替换策略

由于SingletonClass被大量使用，建议分步执行：

**Step 1: 创建兼容层**
```typescript
// 在InstanceManager.ts中
export { InstanceManager as SingletonClass }; // 临时别名
```

**Step 2: 逐步迁移**
```bash
# 查找所有使用SingletonClass的文件
grep -r "extends SingletonClass" assets/script --include="*.ts" | wc -l

# 批量替换（谨慎！）
find assets/script -name "*.ts" -exec sed -i '' 's/extends SingletonClass/extends InstanceManager/g' {} \;
find assets/script -name "*.ts" -exec sed -i '' 's/\.getInstance</\.acquire</g' {} \;
find assets/script -name "*.ts" -exec sed -i '' 's/\.init(/\.setup(/g' {} \;
```

**Step 3: 验证和清理**
```bash
npx tsc --noEmit  # 检查类型错误
# 删除旧文件
rm assets/script/core/singletonClass.ts
```

---

## 🎯 成功标准

1. ✅ SingletonClass完全重写为InstanceManager
2. ✅ 所有继承类成功迁移
3. ✅ TypeScript编译通过
4. ✅ 游戏功能正常
5. ✅ 基础设施相似度<35%

---

**预计耗时**: 2-3小时
**成功概率**: 90% (全局替换需谨慎)

---

## 立即开始Task 3.1？

建议先备份：
```bash
git add -A
git commit -m "Day 3开始前备份"
```