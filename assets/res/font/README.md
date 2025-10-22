本目录用于存放项目内的开源字体文件（TTF/OTF）。

当前已去除 AguBlack.ttf（疑似侵权命中），临时改为使用系统字体渲染。

推荐替换为以下开源字体（SIL Open Font License）：
- Noto Sans SC / Noto Serif SC（适配中文界面）
- Source Han Sans / 思源黑体（简体中文）
- Montserrat / Inter（适配数字与英文）

落地步骤：
1. 将选定字体 TTF/OTF 放入本目录（例如：`NotoSansSC-Black.ttf`）
2. 在编辑器中导入后，更新需要的 Label 绑定（或统一脚本批量绑定）
3. 重新运行相似度检查，确认 binary md5 命中为 0

