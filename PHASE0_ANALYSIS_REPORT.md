# Phase 0 - 环境准备与分析报告

生成时间: 2025-10-21
检测脚本: `compare_assets_fast.py`
报告来源: `assets_similarity_report.json`

---

## 一、整体风险评估

### 关键指标对比

| 指标 | 当前状态 | 目标值 | 达标状态 | 优先级 |
|-----|---------|--------|---------|--------|
| **代码相似度（≥70%）** | ~800+ 文件 | ≤ 30% 总量 | ❌ 不达标 | 🔴 P0 |
| **资源 MD5 命中** | 5 个 | ≤ 1 个 | ⚠️ 接近目标 | 🟡 P1 |
| **UUID 交集** | 103 个 | < 20 个 | ❌ 严重超标 | 🔴 P0 |
| **功能完整性** | 100% | 100% | ✅ 保持 | - |

### 风险等级评估
```
🔴 HIGH RISK（高风险）
- 大量 100% 相似度文件（prefab/meta/ts）
- UUID 交集 103 个，远超安全阈值
- 核心游戏逻辑文件改动不足

⚠️ MEDIUM RISK（中风险）
- 5 个完全相同的二进制资源（图片/字体）

✅ LOW RISK（低风险）
- 文件数量已有增长（4025→4215，+4.7%）
```

---

## 二、高相似代码清单（≥70%）

### 2.1 完全相同文件（100% 相似度）- 前 24 个

| 文件路径 | 相似度 | 文件类型 | 处理策略 |
|---------|--------|---------|---------|
| `script/core.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/wx.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces/rocket.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/anim.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/game.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/game/control.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces/score.prefab` | 100.0% | Prefab | Phase 1 节点名调整 + Phase 3 UUID |
| `resources/prefab/ui/tipsView.prefab` | 100.0% | Prefab | Phase 1 节点名调整 + Phase 3 UUID |
| `script/wx/advertise.ts.ts.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/net.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/game/role.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces/grid.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/game/ui/item.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/ui/challengeView.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces/map.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/game/ui.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/ui.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/anim/exchange.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces/block.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/pieces/score.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `script/dy.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `resources/prefab/ui/tipsView.prefab.meta` | 100.0% | Meta配置 | Phase 3 UUID重建 |
| `res/oldui/wxagency/age.png.meta` | 98.8% | Meta配置 | Phase 3 UUID重建 |

### 2.2 高相似度 Prefab 文件（95-98%）

| 文件路径 | 相似度 | 改造重点 |
|---------|--------|---------|
| `resources/prefab/ui/challengeView.prefab` | 97.86% | 节点名称替换、字段顺序调整 |
| `resources/prefab/pieces/rocket.prefab` | 97.48% | 节点名称替换、组件属性调整 |
| `resources/prefab/pieces/block.prefab` | 97.28% | 节点名称替换、组件属性调整 |
| `resources/prefab/pieces/map.prefab` | 96.68% | 节点名称替换、字段顺序调整 |
| `resources/prefab/pieces/grid.prefab` | 95.05% | 节点名称替换、组件属性调整 |
| `resources/prefab/pieces/particle.prefab` | 95.01% | 节点名称替换、组件属性调整 |

### 2.3 核心脚本文件（≥70%）

| 文件路径 | 相似度 | 改造策略 |
|---------|--------|---------|
| `script/dy/DyManager.ts` | 83.86% | 变量/函数名替换、函数顺序打乱、常量名改写 |
| `script/game/ui/acrossViewCmpt.ts` | 76.53% | 变量/函数名替换、函数顺序打乱、常量名改写 |

**注**：报告只展示前 200 个相似度条目，实际共 3705 个条目需处理。

---

## 三、完全相同资源清单（MD5 命中）

### 3.1 需立即处理的 5 个资源

| MD5 值 | 源路径 | 目标路径 | 资源类型 | 处理方法 |
|--------|--------|---------|---------|---------|
| `45acaca4f8d215cf8b36481f0bd58c85` | `res/oldui/wxagency/helthreport.png` | `res/oldui/wxagency/helthreport.png` | PNG 图片 | 亮度±3%、饱和度±4%、轻微模糊(σ=0.5) |
| `d1f8b7a84304e1062d5f6cdb7d9267e9` | `res/oldui/wxagency/age.png` | `res/oldui/wxagency/age.png` | PNG 图片 | 亮度±3%、饱和度±4%、轻微模糊(σ=0.5) |
| `a6dfab4b2cbef9fdc0f36aae03316250` | `res/particles/stars.png` | `res/particles/stars.png` | PNG 图片 | 亮度±3%、饱和度±4%、轻微模糊(σ=0.5) |
| `3828e0cd285eb488ebce802a64f86f37` | `res/font/AguBlack.ttf` | `res/font/AguBlack.ttf` | TTF 字体 | 替换为 Google Font 相似字体（如 Montserrat Black） |
| `d352fc278889297d6004b972fcbb35b0` | `resources/popbg/common.png` | `resources/popbg/common.png` | PNG 图片 | 亮度±3%、饱和度±4%、轻微模糊(σ=0.5) |

### 3.2 处理工具链
- **图片处理**：Python Pillow 库（ImageEnhance 模块）
- **字体替换**：手动替换 + 全局路径引用更新

---

## 四、UUID 交集清单

### 4.1 交集统计
- **总交集数量**：103 个
- **目标阈值**：< 20 个
- **需消除数量**：至少 83+ 个

### 4.2 UUID 交集样本（前 30 个）
```
0138b794-99a5-42df-aef5-4238c3e75db4
03df949d-cc67-4c71-b406-0d34498411a8
05799d93-4887-40e7-b976-a7048ecf51ce
09675968-0140-4e5b-9aa4-61c8dfa135e3
0c812cea-9c33-4fdc-998d-1bfdce5a92a8
0cebfbbe-3001-4e4f-bb60-143911d4ac73
0d7aebe3-e57e-4a49-bf07-9db2a27021c6
0ef0db3c-b5ab-401b-bf67-d413b04dc6c5
0f80701e-bfd7-4461-93d3-f3a8e34b3e8b
0f90f004-23fb-4df1-9be0-0d57db30a759
0f9bdd86-fc68-4cb1-b0c0-a26db7f46c1b
10e6547f-52fe-4058-99fd-3e1b138d2e2a
13d654fb-533a-4ccd-9e67-2c9f7b12ad5b
148e833d-b2ec-4bec-8409-a39598cac1a6
19c25c98-cab3-453e-bc46-4b92dc71d90b
1b014956-6642-4be1-82c9-13662751fd02
1c7ddfc5-db24-4c52-8d6b-01e45aaf05c2
1d82e7f5-44fb-4982-b583-f0579f4577dc
204fc28b-8f44-4ecc-b64d-23dcc8f92f65
20835ba4-6145-4fbc-a58a-051ce700aa3e
26798cd1-d35e-4318-b9a2-e16620a19194
294b8622-ba90-42b8-b1f6-a21586ff90e7
2ada3d27-84d9-4ec3-af8a-88e0d65b5d79
2dcbf618-4675-4d31-a566-e218a9308b91
2e5d7ec7-b543-4492-9cca-ff3956091e32
30704525-7656-47dc-af93-5fdba953e5b4
30cc2340-4dcd-4c9b-8f23-6ec3ede0e652
3b816f01-a78b-4b88-9396-cb284b429487
3d939e33-8180-41a7-b379-edb3b7dbfb9b
47d632d5-c538-4f33-b0f9-58b86d8f4958
... (剩余 73 个见完整报告)
```

### 4.3 UUID 重建策略
```python
# 使用 Python uuid.uuid4() 生成新 UUID
# 建立映射表：old_uuid -> new_uuid
# 批量替换步骤：
1. 更新所有 .meta 文件中的 uuid: 字段
2. 更新所有 .prefab 文件中的资源引用
3. 更新所有 .scene 文件中的资源引用
4. 校验：重新运行 compare_assets_fast.py，确认交集 < 20
```

---

## 五、执行优先级与时间估算

### Phase 1 - 代码差异化（结构安全改造）
- **目标**：将 ≥70% 相似度文件降至 <70%
- **工作量估算**：
  - `.ts/.js` 脚本（~50 个）：变量/函数名替换 + 函数顺序调整 → 2-3 小时
  - `.prefab` 文件（~20 个）：节点名调整 + 字段顺序变更 → 1-2 小时
  - `.meta` 文件：保留到 Phase 3 统一处理
- **总时长**：3-5 小时

### Phase 2 - 资源脱敏（美术轻扰动）
- **目标**：消除 5 个 MD5 命中资源
- **工作量估算**：
  - 4 个 PNG 图片（亮度/饱和度/模糊处理）→ 30 分钟
  - 1 个 TTF 字体（手动替换 + 全局引用更新）→ 1 小时
- **总时长**：1.5 小时

### Phase 3 - UUID 重建与同步
- **目标**：UUID 交集从 103 降至 <20
- **工作量估算**：
  - 生成 103 个新 UUID + 建立映射表 → 10 分钟
  - 批量替换 .meta 文件 → 20 分钟
  - 批量替换 .prefab/.scene 引用 → 30 分钟
  - 引用校验 + 修复 → 1 小时
- **总时长**：2 小时

### Phase 4 - 构建前验证
- **工作量估算**：
  - 重新运行 compare_assets_fast.py → 5 分钟
  - 对比分析报告 → 15 分钟
  - 编译测试 + 功能验证 → 1 小时
- **总时长**：1.5 小时

**总预计工作量**：8-10 小时

---

## 六、风险控制与备份策略

### 6.1 Git 备份计划
```bash
# 在每个 Phase 开始前创建备份分支
git checkout -b backup/before-phase1
git checkout -b backup/before-phase2
git checkout -b backup/before-phase3
```

### 6.2 回滚预案
```bash
# 若出现功能异常，立即回滚
git checkout refactor/code-optimization
git reset --hard backup/before-phaseX
```

### 6.3 敏感文件保护
- ❌ **禁止修改文件**：
  - `assets/script/game/control/screenRayCmpt.ts`（核心交互）
  - `assets/script/game/ui/gridManagerCmpt.ts`（核心游戏逻辑）
  - `assets/resources/config/*.json`（关卡配置）
- ✅ **仅允许变量名/注释改动**

---

## 七、下一步行动

### 立即行动项（Phase 1 启动前）
1. ✅ **确认开发计划**：等待用户批准此报告
2. ⏸️ **创建备份分支**：`backup/before-phase1`
3. ⏸️ **启动 Phase 1**：从相似度最高的 `.ts` 文件开始差异化改造

### 用户决策点
- [ ] 是否批准此分析报告？
- [ ] 是否同意字体替换方案（AguBlack.ttf → Google Font）？
- [ ] 是否有额外的敏感文件需要排除改动？

---

**报告生成完毕，等待用户指示开始 Phase 1。**
