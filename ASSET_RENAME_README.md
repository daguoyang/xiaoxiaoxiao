# 资源与目录改名映射（计划）

说明：本清单仅为“计划映射”，不直接移动文件。请在 Cocos Creator 编辑器内按以下步骤执行，以确保 .meta/UUID 由编辑器重新生成并自动重绑引用，避免功能受影响。

执行步骤（建议）
- 在编辑器中新建目标目录结构（见 ASSET_RENAME_PLAN.json 中 `to` 路径）。
- 逐批将源目录下资源通过编辑器拖拽到目标目录，让编辑器生成新的 .meta/UUID。
- 检查 Prefab/场景 里的引用是否自动更新（节点图集、SpriteFrame、字体、音频、粒子等）。
- 对 UI 图集：按新分组（ui-tools、ui-effects、ui-common）分别创建图集资源并重新 pack。
- 资源导入设置：
  - UI 图：启用图集打包，关闭 mipmaps，合理设置 9-slice；
  - VFX 粒子贴图：使用无损或高质量压缩；
  - 音频：明确 BGM 与 SFX 分组；
- 完成一批移动后运行 compare_assets_fast.py，观察 samepath 与文本相似度下降情况。

范围与映射
- 详见根目录 ASSET_RENAME_PLAN.json 的 `groups` 条目。主要包含：
  - `assets/res/ui/Sprite/**` → `assets/ui/**`（home/tools/effect/item/rect/ui 等分组）
  - `assets/resources/prefab/**` → `assets/scenes/prefab/**`
  - `assets/resources/sound/**` → `assets/ui/audio/**`
  - `assets/script/**` → `assets/scripts/**`（代码目录改名，仅在确保 tsconfig/构建配置更新后进行）

注意
- 不要拷贝旧 `.meta` 文件；所有 `.meta` 由编辑器在新目录重新生成。
- 每次批量迁移后执行运行自检（场景打开、关键视图加载、基础互动流程）。
- 如需回滚，请使用版本控制恢复，不在文件系统直接移动。

