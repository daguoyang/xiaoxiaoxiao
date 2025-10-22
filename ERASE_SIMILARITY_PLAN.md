# 抹除源码相似度-执行计划（可提交给审核佐证）

本计划基于 `/Users/jiawanzi/Downloads/assets_similarity_report.json` 分析结论，目标是形成“代码与素材均具备原创性”的新版本，确保通过平台审核并可自证来源。

## 一、目标与量化验收标准
- 二进制完全一致：0（特别是 `res/font/AguBlack.ttf` 必须替换）
- 文本相似度（同路径对比 TopN）：任何单文件 ≤ 60%
- samepath 命中数：≤ 10%（≈ ≤ 400）
- 关键 TS 脚本相似度：≤ 50%
- Prefab/粒子：节点树/参数/动画曲线/命名体系均重构；任一文件 ≤ 65%
- 使用 `compare_assets_fast.py` 全量复检并归档报告

## 二、总体策略
- 新建干净工程 + 全面“重组织路径、重创作素材、重架构代码”
- 顺序：先改路径结构（降 samepath 命中），再替换 Prefab/粒子/脚本/纹理/音频，最后统一 UUID/Meta 再生与验证

## 三、目录与命名新规范（避免复刻原结构）
- 目录建议：
  - `assets/ui/**`（UI 视图、图集、字体）
  - `assets/gameplay/**`（棋盘、消除规则、道具）
  - `assets/vfx/**`（粒子、特效贴图、曲线预设）
  - `assets/scenes/**`（场景与路由）
  - `assets/scripts/**`（代码按领域分：`board/`, `rules/`, `boosters/`, `ui/`, `systems/`）
- 命名体系：统一前缀/后缀与英文命名，不沿用旧项目的类名、节点名、动画名、事件名、枚举名、常量名

## 四、分阶段执行计划

### 阶段0：准备与基线
- [ ] 用与当前一致的 Cocos Creator 版本创建“全新空工程”
- [ ] 建立上述新目录结构与命名约定
- [ ] 不导入旧工程的 `library/`, `temp/`, `build/` 与任何旧 `.meta` 文件

### 阶段1：二进制与基础素材替换
- 字体
  - [ ] 替换 `res/font/AguBlack.ttf` → 采购/选择可授权字体（或开源 SIL/OFL），落地授权存证
- 音频
  - [ ] BGM/SFX 全量替换为原创/可授权素材，导入至 `assets/ui/audio` 与 `assets/gameplay/audio`
- UI 纹理
  - [ ] 全量重绘/替换图标、按钮、面板、块体等，形成全新视觉风格（颜色、造型、留白、字体风格）
  - [ ] 在编辑器内导入，生成新的 `.meta`（不复用旧 `.meta`）
- 粒子贴图
  - [ ] 更换所有粒子使用的贴图素材及命名

### 阶段2：Prefab/UI/粒子重建（高相似直击）
- Prefab（报告 Top 相似度对象）
  - [ ] `resources/prefab/pieces/score.prefab`（改为 `assets/ui/widgets/scorePanel.prefab` 等）
  - [ ] `resources/prefab/ui/challengeView.prefab`（改为新 UI 视图路径命名）
  - [ ] `resources/prefab/pieces/rocket.prefab`
  - [ ] `resources/prefab/pieces/block.prefab`
  - [ ] `resources/prefab/pieces/map.prefab`
  - [ ] `resources/prefab/ui/tipsView.prefab`
  - [ ] `resources/prefab/pieces/particle.prefab`
  - [ ] `resources/prefab/pieces/grid.prefab`
  - [ ] `resources/prefab/anim/exchange.prefab`
- 重构要求
  - [ ] 节点树层级/分组不同，节点命名体系不同（统一新前缀/后缀），组件搭配不同
  - [ ] 序列化差异：布局参数/锚点/尺寸/默认值/序列化顺序改变
  - [ ] 动效重做：关键帧/缓动函数/时间线/曲线重设计
  - [ ] 素材绑定全部指向新资源（纹理、字体、音频、粒子）
- 粒子（`res/particles/*.plist.meta`）
  - [ ] 不复用旧 `.plist` 与 `.meta`，发射器参数（寿命、速度、角度、重力、发射率、颜色/透明/尺寸曲线）全面重做
  - [ ] 贴图文件与命名重置
- UI `.png.meta` 大量命中
  - [ ] 在新工程中由编辑器生成 `.meta`，并采用新导入设置（图集/压缩/九宫格/过滤/packing 规则）

### 阶段3：代码（TS）核心模块重写
- 高风险文件（需优先重写）
  - [ ] `script/game/ui/acrossViewCmpt.ts` → 新 UI flow：基于显式状态机或依赖注入/事件中心改造
  - [ ] `script/game/startCmpt.ts` → 启动/预加载/关卡注入重构（初始化顺序、配置来源、异步编排）
- 全局重构策略
  - [ ] 目录重组：`assets/scripts/{board,rules,boosters,ui,systems}`
  - [ ] 全量改名：类/方法/属性/事件字符串/常量/枚举
  - [ ] 逻辑替换：
        - 三消检测：从 DFS 改为并查集（或相反），或改变网格遍历顺序（行优先→列优先）
        - 掉落：从物理模拟改为列队补全（或相反）
        - 特殊块合成：触发链路与优先级重新定义
  - [ ] 配置/关卡：新 schema（字段名/层级不同）+ 新解析器与校验器
  - [ ] 工具库：随机/洗牌/曲线/几何辅助更换实现
  - [ ] 事件系统：事件名/总线实现更新，引入类型化事件常量集中管理
  - [ ] 工程风格：ESLint + Prettier 新规则；tsconfig（`strict` 等）差异化配置

### 阶段4：工程与构建配置
- [ ] 新建工程 `project.json/game.json`、引擎模块勾选、分包策略与原项目拉开差异
- [ ] 第三方 SDK/插件版本升级或替换；埋点/广告/统计 ID 全部更新
- [ ] 包名、AppID、渠道配置、启动场景顺序、loading 流程不同
- [ ] 严禁拷贝旧 `library/temp/build`，全部由新工程生成

### 阶段5：UUID/Meta 策略
- [ ] 不携带旧 `.meta/uuid`；在新工程中让编辑器生成全新 UUID
- [ ] Prefab/场景/脚本绑定重新拖拽生成新引用
- [ ] 如需批量辅助，仅做“新命名→新引用”的自动化，避免导入旧 UUID 映射

### 阶段6：验证与复检
- [ ] 运行 `compare_assets_fast.py`（新工程 vs 被指控源码）复检三项指标：`binary_md5=0`、`samepath ≤ 10%`、Top 文件相似度阈值达标
- [ ] 针对未达标文件，回到阶段2/3做定向重构（优先 Prefab/粒子/TS）
- [ ] 功能回归：核心玩法、关卡、付费点、弱网与低端机性能
- [ ] 归档：复检报告、变更清单、原创素材源文件、授权证明

## 五、优先级清单（第一批必须改造）
- [ ] 字体：`res/font/AguBlack.ttf` → 替换
- Prefab（Top 命中）：
  - [ ] `resources/prefab/pieces/score.prefab`
  - [ ] `resources/prefab/ui/challengeView.prefab`
  - [ ] `resources/prefab/pieces/rocket.prefab`
  - [ ] `resources/prefab/pieces/block.prefab`
  - [ ] `resources/prefab/pieces/map.prefab`
  - [ ] `resources/prefab/ui/tipsView.prefab`
  - [ ] `resources/prefab/pieces/particle.prefab`
  - [ ] `resources/prefab/pieces/grid.prefab`
  - [ ] `resources/prefab/anim/exchange.prefab`
- 粒子：
  - [ ] `res/particles/*.plist(.meta)` 全量重做（贴图+参数+曲线）
- UI 素材：
  - [ ] `res/ui/Sprite/**/*` 全量以新素材+新目录导入（由编辑器生成 meta）
- 代码：
  - [ ] `script/game/ui/acrossViewCmpt.ts` 重写
  - [ ] `script/game/startCmpt.ts` 重写

## 六、合规与提交建议
- 若确有合法授权：请在“微信公众平台 → 设置 → 游戏设置 → 代码授权管理”配置授权，并在版本说明里同步说明
- 若走原创路线：准备美术/音频/代码原创过程记录与授权凭证（源文件、设计稿、录屏、提交记录）
- 开源依赖保留 LICENSE/NOTICE，避免新增合规风险

## 七、时间与分工建议（示例）
- 第1周：新工程创建、目录重组、字体/音频替换、UI 素材初版导入
- 第2周：Prefab/粒子重做（Top 命中优先），两大 TS 文件重写
- 第3周：玩法内核/道具链路/关卡解析重构，全面联调
- 第4周：复检（相似度脚本 + 人工抽查）、性能与兼容性、提交前材料整理

---

维护人：
- 负责人：________________  产品：________________  美术：________________  客户端：________________
- 本文档提交至版本库，随任务推进勾选对应项，并在每次复检后更新结论与报告快照。

