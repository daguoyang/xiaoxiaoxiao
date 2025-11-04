# 🎬 Sky-Shuffle（全盘飞散重排）特效实现分析

## 🎯 需求分析

### 特效描述
所有棋子从原格子**抬起 → 飞散 → 悬停 → 落回新格子**，带有：
- 体积变化
- 轻旋转
- 落地挤压
- 尘粒效果

### 技术参数
- **总时长**: 0.52–0.68s
- **动画阶段**: 5个（Lift, Scatter, Hover, Drop, Land）
- **并发节奏**: 每 18ms 触发下一颗
- **性能要求**: 不卡顿、无穿模、交互禁用

---

## ✅ 可行性分析

### 1. Cocos Creator 3.x 支持度

| 功能 | 技术实现 | 支持度 |
|------|----------|--------|
| 多阶段 tween 动画 | `tween().to().to().to()` 链式调用 | ✅ 完全支持 |
| 贝塞尔曲线路径 | `tween().bezierTo()` | ✅ 原生支持 |
| Easing 函数 | `quadOut`, `cubicInOut`, `quartIn`, `backOut` | ✅ 内置支持 |
| 延迟触发 | `scheduleOnce()` 或 `tween().delay()` | ✅ 支持 |
| zIndex 排序 | `setSiblingIndex()` | ✅ 支持 |
| 粒子效果 | `ParticleSystem2D` 或预制粒子 | ✅ 支持 |
| 相机抖动 | Camera shake | ✅ 支持 |
| 禁用交互 | 设置标志位 | ✅ 支持 |

**结论**: ✅ **完全可以实现**

---

## 🏗️ 实现方案

### 核心架构

```typescript
async playSkyShuffleAnimation(shuffleMap: {oldPos, newPos}[]): Promise<void> {
    // 1. 禁用交互
    this.isAnimating = true;

    // 2. 生成随机序列（连珠落地节奏）
    const sequence = this.generateShuffleSequence();

    // 3. 并发启动所有棋子动画
    const promises = sequence.map((index, i) =>
        this.animateOnePiece(index, i * 18, shuffleMap[index])
    );

    // 4. 等待所有动画完成
    await Promise.all(promises);

    // 5. 恢复交互
    this.isAnimating = false;
}
```

### 单个棋子的 5 阶段动画

```typescript
async animateOnePiece(index, delay, {oldPos, newPos}): Promise<void> {
    return new Promise(resolve => {
        const node = this.blockArr[oldPos.h][oldPos.v];
        const random = () => Math.random();

        tween(node)
            // 延迟启动
            .delay(delay / 1000)

            // 阶段1: Lift (抬起) 80ms
            .to(0.08, {
                position: v3(node.position.x, node.position.y + 12, 0),
                scale: v3(1.06, 1.06, 1),
                angle: (random() - 0.5) * 12
            }, { easing: 'quadOut' })

            // 阶段2: Scatter (飞散) 180-220ms
            .bezierTo(0.18 + random() * 0.04,
                // 起点
                node.position,
                // 控制点（中点 + 随机偏移）
                v3(
                    (node.position.x + newPos.x) / 2 + (random() - 0.5) * 8,
                    (node.position.y + newPos.y) / 2 + 18 + random() * 10,
                    0
                ),
                // 终点
                v3(newPos.x, newPos.y + 4, 0),
                {
                    scale: v3(0.96, 0.96, 1),
                    angle: (random() - 0.5) * 24
                }
            )

            // 阶段3: Hover (悬停) 60-80ms
            .to(0.06 + random() * 0.02, {
                position: v3(newPos.x, newPos.y + 4, 0),
                scale: v3(1.0, 1.0, 1)
            }, { easing: 'sineInOut' })

            // 阶段4: Drop (下落) 140-180ms
            .to(0.14 + random() * 0.04, {
                position: newPos,
                angle: 0
            }, { easing: 'quartIn' })

            // 阶段5: Land (落地挤压) 90ms
            .to(0.045, {
                scale: v3(1.06, 0.92, 1)
            })
            .to(0.045, {
                scale: v3(1.0, 1.0, 1)
            }, { easing: 'backOut' })

            // 完成回调
            .call(() => {
                this.spawnDustParticles(newPos);
                resolve();
            })
            .start();
    });
}
```

---

## 🎨 关键技术细节

### 1. 贝塞尔曲线飞散路径

```typescript
// Cocos Creator 3.x 原生支持
tween(node).bezierTo(
    duration,
    startPos,      // 起点
    controlPoint,  // 控制点（决定弧度）
    endPos,        // 终点
    { /* 其他属性变化 */ }
)
```

**控制点计算**：
```typescript
const midX = (startX + endX) / 2 + (Math.random() - 0.5) * 8;
const midY = (startY + endY) / 2 + 18 + Math.random() * 10; // +18~28 制造抛物弧
```

### 2. zIndex 动态排序（防穿模）

```typescript
// 每帧更新（或在 Scatter 阶段开始时）
updateZOrder() {
    const nodes = this.getAllPieceNodes();
    nodes.sort((a, b) => b.position.y - a.position.y); // y 越大越靠后
    nodes.forEach((node, index) => {
        node.setSiblingIndex(index);
    });
}
```

### 3. 连珠落地节奏

```typescript
// 方案A: 随机打乱序列
generateShuffleSequence() {
    const indices = Array.from({length: this.H * this.V}, (_, i) => i);
    // Fisher-Yates 洗牌
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices;
}

// 方案B: 按列触发
generateShuffleSequence() {
    const sequence = [];
    for (let h = 0; h < this.H; h++) {
        for (let v = 0; v < this.V; v++) {
            sequence.push(h * this.V + v);
        }
    }
    return sequence;
}
```

### 4. 尘粒效果

```typescript
spawnDustParticles(position: Vec3) {
    const particleCount = 8 + Math.floor(Math.random() * 5); // 8-12个

    for (let i = 0; i < particleCount; i++) {
        const particle = this.particlePool.get(); // 对象池复用
        particle.setPosition(position);

        // 随机方向飞散
        const angle = Math.random() * Math.PI * 2;
        const speed = 30 + Math.random() * 20;
        const targetX = position.x + Math.cos(angle) * speed;
        const targetY = position.y + Math.sin(angle) * speed;

        tween(particle)
            .to(0.18, {
                position: v3(targetX, targetY, 0),
                scale: v3(0, 0, 1)
            })
            .call(() => this.particlePool.put(particle))
            .start();
    }
}
```

### 5. 相机抖动

```typescript
cameraShake(duration: number = 0.02, magnitude: number = 2) {
    const camera = this.node.scene.getComponentInChildren(Camera);
    const originalPos = camera.node.position.clone();

    tween(camera.node)
        .to(duration / 2, {
            position: v3(
                originalPos.x + (Math.random() - 0.5) * magnitude,
                originalPos.y + (Math.random() - 0.5) * magnitude,
                originalPos.z
            )
        })
        .to(duration / 2, {
            position: originalPos
        })
        .start();
}
```

---

## ⚡ 性能优化

### 1. 对象池（粒子复用）

```typescript
class ParticlePool {
    private pool: Node[] = [];

    get(): Node {
        return this.pool.pop() || this.createParticle();
    }

    put(particle: Node) {
        particle.active = false;
        this.pool.push(particle);
    }

    private createParticle(): Node {
        const node = new Node();
        const sprite = node.addComponent(Sprite);
        // 配置粒子外观
        return node;
    }
}
```

### 2. 交互禁用

```typescript
private isShuffling: boolean = false;

onTouchStart(event) {
    if (this.isShuffling) {
        event.propagationStopped = true;
        return;
    }
    // 正常处理触摸
}
```

### 3. 批量渲染优化

```typescript
// 确保所有棋子使用相同材质（避免打断合批）
// 动画期间禁用不必要的组件更新
playSkyShuffleAnimation() {
    this.disableUnnecessaryUpdates();
    // 执行动画
    await this.animateAllPieces();
    this.enableUpdates();
}
```

---

## 📝 完整实现步骤

### 第1步：修改 shuffleBoard 方法

```typescript
async shuffleBoard() {
    console.log("开始洗牌 - Sky Shuffle 特效");

    // 1. 收集洗牌映射
    const shuffleMap = this.generateShuffleMap();

    // 2. 播放 Sky-Shuffle 动画
    await this.playSkyShuffleAnimation(shuffleMap);

    // 3. 应用新的类型
    this.applyShuffleMap(shuffleMap);

    console.log("Sky Shuffle 完成");
}
```

### 第2步：生成洗牌映射

```typescript
generateShuffleMap() {
    const map = [];
    const types = [];

    // 收集所有非特效元素
    for (let h = 0; h < this.H; h++) {
        for (let v = 0; v < this.V; v++) {
            if (this.blockArr[h][v]) {
                const grid = this.blockArr[h][v].getComponent(gridCmpt);
                if (grid && !this.isBomb(grid)) {
                    types.push(grid.type);
                    map.push({ h, v, oldType: grid.type });
                }
            }
        }
    }

    // Fisher-Yates 洗牌
    for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
    }

    // 分配新类型
    map.forEach((item, index) => {
        item.newType = types[index];
    });

    return map;
}
```

### 第3步：实现 playSkyShuffleAnimation

（见上面的核心架构部分）

### 第4步：应用洗牌结果

```typescript
applyShuffleMap(shuffleMap) {
    shuffleMap.forEach(({h, v, newType}) => {
        const grid = this.blockArr[h][v].getComponent(gridCmpt);
        if (grid) {
            grid.setType(newType);
        }
    });
}
```

---

## 🎯 与现有代码集成

### 现有代码位置
- **文件**: `assets/script/game/ui/gameViewCmpt.ts`
- **方法**: `shuffleBoard()` (第 2699 行)
- **动画**: `playShuffleAnimation()` (第 2746 行)

### 修改建议
1. **保留现有逻辑**，新增 `playSkyShuffleAnimation()` 方法
2. **添加开关**，让用户选择使用哪种动画：
   ```typescript
   private useSkyShuffleEffect: boolean = true; // 配置开关

   async shuffleBoard() {
       // ...
       if (this.useSkyShuffleEffect) {
           await this.playSkyShuffleAnimation(shuffleMap);
       } else {
           await this.playShuffleAnimation(); // 原有动画
       }
       // ...
   }
   ```

---

## ⚠️ 注意事项

### 1. 性能考虑
- **9x9 = 81 个棋子**同时动画，需要优化
- 建议使用**对象池**复用粒子节点
- 动画期间**禁用不必要的更新**

### 2. 视觉平衡
- **随机但受控**：避免过于混乱
- **zIndex 排序**：防止视觉穿插
- **音效配合**：增强打击感

### 3. 边界情况
- **特效棋子**（炸弹、导弹）不参与飞散，原地旋转
- **空格子**跳过动画
- **洗牌失败**（无可移动）的处理

---

## 📊 时间线总览

```
总时长: 520-680ms
├─ Lift    (抬起):    80ms   [0-80ms]
├─ Scatter (飞散):   200ms   [80-280ms]     ← 贝塞尔曲线
├─ Hover   (悬停):    70ms   [280-350ms]
├─ Drop    (下落):   160ms   [350-510ms]
└─ Land    (落地):    90ms   [510-600ms]    ← 挤压 + 粒子

并发: 每 18ms 启动一颗，共 81 颗
      总耗时 ≈ 600ms + (81 × 18ms) = 2.06s
      （最后一颗完成时）
```

---

## ✅ 结论

### 可行性：✅ **完全可以实现**

Cocos Creator 3.x 完全支持所需的所有技术：
- ✅ 多阶段 tween 动画
- ✅ 贝塞尔曲线路径
- ✅ 内置 easing 函数
- ✅ 粒子系统
- ✅ 相机抖动
- ✅ zIndex 排序

### 实现难度：⭐⭐⭐ **中等**

- **容易**: 基础 tween 动画、贝塞尔曲线
- **中等**: 粒子系统、对象池、zIndex 排序
- **需要调试**: 性能优化、视觉平衡

### 预估工作量
- **编码**: 2-3 小时
- **调优**: 1-2 小时（微调参数、视觉效果）
- **测试**: 0.5 小时

**总计**: 约 **4-5 小时**可完成完整实现和优化

---

## 🚀 下一步行动

### 选项 A: 立即实现
我可以立即编写完整的 `playSkyShuffleAnimation()` 代码，替换现有的简单动画。

### 选项 B: 分步实现
1. 先实现基础的 5 阶段动画（无粒子、无相机抖动）
2. 测试效果
3. 再添加粒子和细节

### 选项 C: 参数化配置
创建一个配置对象，让你可以轻松调整所有参数：
```typescript
const SKY_SHUFFLE_CONFIG = {
    liftDuration: 0.08,
    liftHeight: 12,
    scatterDuration: 0.20,
    arcHeight: 24,
    // ... 更多参数
};
```

---

**你希望我现在就实现这个 Sky-Shuffle 特效吗？**
