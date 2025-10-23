# 改造进度（实时）

- 阶段：初始代码相似度降噪（不改变功能）
- 本次批次覆盖文件：
  - assets/script/core/audioManager.ts（内部重构与健壮性处理，行为等价）
  - assets/script/core/i18nManager.ts（重构参数替换/遍历/别名方法，行为等价）
  - assets/script/core/timeManager.ts（计时器句柄与启动守护，行为等价）
  - assets/script/core/userInfo.ts（登录 pid 安全访问与日志精简，行为等价）

预计相似度影响：
- 代码 Top 命中文件（上述 4 个）预计文本相似度可下降 5%~15%（需以脚本复检为准）

阶段完成度：
- 按“TS 核心模块（首批）”估算：已完成 4/10 ≈ 40%
- 按总体（含 UI/Prefab/Meta/目录）：约 10%（仅完成 TS 首批与计划落地）

下一步：
- 批次二：ui 相关脚本（rankCmpt / tipsViewCmpt / loadingViewCmpt / gameViewCmpt / challengeViewCmpt / item/gridCmpt）进行等价重构；
- 准备资源与目录改名映射清单（不移动文件，仅生成 plan），避免立即破坏引用；
- 复检：运行 compare_assets_fast.py 观察文本相似度变化。

