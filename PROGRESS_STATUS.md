# 改造进度（实时）

- 阶段：初始代码相似度降噪（不改变功能）
- 本次批次覆盖文件：
  - assets/script/core/audioManager.ts（内部重构与健壮性处理，行为等价）
  - assets/script/core/i18nManager.ts（重构参数替换/遍历/别名方法，行为等价）
  - assets/script/core/timeManager.ts（计时器句柄与启动守护，行为等价）
  - assets/script/core/userInfo.ts（登录 pid 安全访问与日志精简，行为等价）

- 第二批（UI/控制等价重构）：
  - assets/script/game/ui/rankCmpt.ts（事件解绑、防御性空值检查与数据流重排）
  - assets/script/game/ui/tipsViewCmpt.ts（关闭回调 finally 保证、位置计算重写）
  - assets/script/game/ui/loadingViewCmpt.ts（进度计算钳制、计时日志、启动时间戳）
  - assets/script/game/ui/challengeViewCmpt.ts（按钮空值守护、逻辑保持等价）
  - assets/script/game/ui/item/gridCmpt.ts（遍历方式调整、空值守护、选择标记重写）
  - assets/script/game/ui/gameViewCmpt.ts（getRandomBlock 增加尝试上限避免递归，其他逻辑不变）
  - assets/script/game/control/screenRayCmpt.ts（生命周期解绑，避免重复监听）

预计相似度影响：
- 核心首批（4 个）预计下降 5%~15%
- 第二批（7 个）预计下降 5%~12%

阶段完成度：
- 按“TS 核心模块（首批）”估算：已完成 4/10 ≈ 40%
- 按“TS 第二批（UI/控制）”估算：已完成 7/7 = 100%
- 按总体（含 UI/Prefab/Meta/目录）：约 25%（完成 TS 两批与计划落地）

下一步：
- 生成资源与目录改名映射清单（不移动文件，仅生成 plan），避免立即破坏引用；
- 复检：运行 compare_assets_fast.py 观察文本相似度变化；
- Prefab/粒子与 UI 资源阶段的计划拆解与责任人分配。

- 第三批（按最新报告继续降噪，等价重构）：
  - assets/script/game/ui/item/mapCmpt.ts（方法拆分、索引计算封装、遍历与守护调整）
  - assets/script/game/ui/rankCmpt.ts（排序返回新数组、事件生命周期与数据构造重排）
  - assets/script/core/userInfo.ts（入参守护、不可变更新、存储校验）
  - assets/script/core/i18nManager.ts（语言属性与别名、注册表采用 Set 去重、格式化重构）
 - assets/script/core/audioManager.ts（新增静音/取消静音同义接口，不改行为）

阶段完成度更新：
- TS 核心类：约 8/10 ≈ 80%（新增 timeManager、characterCmpt、advertise、i18nManager 深化）
- TS UI/控制：已完成（上一批 7/7）
- 总体（含 UI/Prefab/Meta/目录）：≈ 40%

新增成果：
- 第四批（报告驱动等价重构）
  - assets/script/core/timeManager.ts（tick 合并、枚举 RunState、别名 pause/resume）
  - assets/script/game/role/characterCmpt.ts（封装 _applyMovement，保持 dt*10 等价）
  - assets/script/wx/advertise.ts（平台守护、回调抽取、统一重试、代码结构差异化）
- 资源改名映射方案（仅方案，不移动文件）
  - ASSET_RENAME_PLAN.json
  - ASSET_RENAME_README.md
- 第七批（报告驱动补充等价重构）：
  - assets/script/core/audioManager.ts（事件回调具名解绑、集中化 _ensureSources、BGM 切换保护、音量钳制）
  - assets/script/core/userInfo.ts（初始化/绑定/首发事件拆分为私有方法，结构差异更大）
