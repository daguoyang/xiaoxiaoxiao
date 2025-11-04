import { Color, Label, Node } from 'cc';
import { DataStore } from '../helpers/dataStore';
import { PathMap } from '../definitions/pathMap';
// no extra theme assets; keep minimal to avoid runtime side-effects

type ThemeVariant = 'A' | 'B';

type ThemeNodeRule = {
  path: string;            // 相对 root 的节点路径
  color?: string;          // 十六进制颜色，如 #RRGGBB 或 #RRGGBBAA
  opacity?: number;        // 0-255
  pos?: [number, number];  // 位置增量 [dx, dy]
  scale?: [number, number];// 缩放倍率 [sx, sy]（相对当前）
};

type ThemeConfig = {
  variant?: ThemeVariant;
  views?: Record<string, ThemeNodeRule[]>;
};

const THEME_KEY = 'Theme_Variant';

export class ThemeManager {
  private static _config: ThemeConfig | null = null;
  // 全局字体策略：中文优先使用思源黑体/Noto Sans SC，英文/数字使用 Inter
  static CN_FONT_FAMILY = 'Noto Sans SC';
  static EN_FONT_FAMILY = 'Inter';

  static getVariant(): ThemeVariant {
    return (DataStore.getData(THEME_KEY, 'A') as ThemeVariant) || 'A';
  }

  static setVariant(v: ThemeVariant) {
    DataStore.setData(THEME_KEY, v);
  }

  /**
   * 对指定视图应用主题（仅当变体为 B 时才生效）
   */
  static async apply(viewId: string, root: Node) {
    const variant = this.getVariant();
    console.log(`[ThemeManager] apply() called for ${viewId}, variant: ${variant}`);

    // 无论主题变体如何，先统一应用字体策略
    try {
      this.applyGlobalFonts(root);
    } catch (e) {
      console.warn('[ThemeManager] applyGlobalFonts error:', e);
    }

    // 为确保“设置/关卡开始/结算”三类弹窗在不切换主题开关时也采用新配色，
    // 这里对白名单视图强制启用主题规则（仅样式覆盖，不改业务）。
    const ALWAYS_ON_VIEWS = new Set([
      'ui2/inGameOptions',
      'ui2/challengeView',
      'ui2/resultBoard',
    ]);

    if (variant !== 'B' && !ALWAYS_ON_VIEWS.has(viewId)) {
      console.log(`[ThemeManager] Skipping (variant is not B)`);
      return; // 默认 A：不做任何视觉改动（白名单除外）
    }

    await this.ensureConfig();
    // no HUD glass auto-create in rollback
    const rules = this._config?.views?.[viewId];
    console.log(`[ThemeManager] Found ${rules?.length || 0} rules for ${viewId}`);

    if (!rules || rules.length === 0) return;

    for (const r of rules) this.applyRule(root, r);
    console.log(`[ThemeManager] Applied ${rules.length} rules for ${viewId}`);
  }

  /**
   * 递归遍历 root，将所有 Label 的字体按文本内容切换：
   * - 包含 CJK 文字 → CN_FONT_FAMILY（思源黑体/Noto Sans SC）
   * - 否则 → EN_FONT_FAMILY（Inter）
   * 注意：依赖目标平台已安装对应系统字体；若未安装会回退系统默认。
   */
  private static applyGlobalFonts(root: Node) {
    const stack: Node[] = [root];
    const isCJK = (s: string): boolean => {
      if (!s) return false;
      // 简体中文常见范围 + 全角标点的一部分
      return /[\u4e00-\u9fff\u3000-\u303f\uff00-\uff60]/.test(s);
    };
    while (stack.length) {
      const n = stack.pop()!;
      // Label 字体切换
      const label = n.getComponent(Label);
      if (label) {
        label.useSystemFont = true;
        const txt = label.string || '';
        label.fontFamily = isCJK(txt) ? this.CN_FONT_FAMILY : this.EN_FONT_FAMILY;
      }
      // 递归子节点
      const children = n.children;
      if (children && children.length) for (let i = 0; i < children.length; i++) stack.push(children[i]);
    }
  }

  private static applyRule(root: Node, r: ThemeNodeRule) {
    const target = root.getChildByPath(r.path);
    if (!target) {
      console.log(`[ThemeManager] ⚠️  Node not found: ${r.path}`);
      return;
    }
    // 允许节点声明跳过主题覆盖
    if ((target as any).__skipTheme) {
      console.log(`[ThemeManager] ⏭️  Skip theme for ${r.path}`);
      return;
    }

    // 颜色：Sprite/Label 的统一 color 属性
    if (r.color) {
      try {
        const c = Color.fromHEX(new Color(), r.color);
        const anyComp: any = target.getComponent as any;
        // 直接设置节点可渲染组件的颜色（若存在）
        const sprite: any = (anyComp && anyComp.call(target, 'cc.Sprite')) || null;
        const label: any = (anyComp && anyComp.call(target, 'cc.Label')) || null;
        if (sprite) {
          sprite.color = c;
          console.log(`[ThemeManager] ✓ Applied color ${r.color} to Sprite at ${r.path}`);
        }
        if (label) {
          label.color = c;
          console.log(`[ThemeManager] ✓ Applied color ${r.color} to Label at ${r.path}`);
        }
        if (!sprite && !label) {
          console.log(`[ThemeManager] ⚠️  No Sprite/Label at ${r.path}`);
        }
      } catch (e) {
        console.log(`[ThemeManager] ❌ Error applying color to ${r.path}:`, e);
      }
    }

    // 透明度
    if (typeof r.opacity === 'number') {
      target.opacity = Math.max(0, Math.min(255, r.opacity));
    }

    // 位置微调
    if (r.pos) {
      const p = target.position;
      target.setPosition(p.x + (r.pos[0] || 0), p.y + (r.pos[1] || 0));
    }

    // 缩放微调（相对）
    if (r.scale) {
      const s = target.scale;
      target.setScale(s.x * (r.scale[0] || 1), s.y * (r.scale[1] || 1), s.z);
    }
  }

  // rollback: no ensureHudGlass helper

  private static async ensureConfig() {
    if (this._config) return;
    // 默认内置配置：为 Theme_B 定义差异化样式
    this._config = {
      variant: 'A',
      views: {
        mainMenu: [
          // 背景 - 莫兰迪粉色
          { path: 'bg', color: '#EAD5DC' },

          // 主页滚动视图背景 - 莫兰迪粉色（这个覆盖了整个中间区域）
          { path: PathMap.home.scrollview, color: '#EAD5DC' },

          // 底部按钮栏 - 莫兰迪淡蓝（与排行榜相同）
          { path: PathMap.home.functionBg, color: '#B8D4E6' },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.home}`, scale: [1.02, 1.02] },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.home}/s/Label`, color: '#FFFAF0' },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.rank}`, scale: [1.02, 1.02] },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.rank}/s/Label`, color: '#F0F8FF' },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.setting}`, scale: [1.02, 1.02] },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.setting}/s/Label`, color: '#FFF5E8' },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.share}`, scale: [1.02, 1.02] },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.share}/s/Label`, color: '#E8FFE8' },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.shop}`, scale: [1.02, 1.02] },
          { path: `${PathMap.home.btnBar}/${PathMap.homeButtons.shop}/s/Label`, color: '#FFE8D6' },

          // 主页顶部信息栏
          { path: PathMap.home.coinGroup, color: '#FFF5E8', scale: [1.02, 1.02] },
          { path: `${PathMap.home.coinGroup}/lbCoin`, color: '#444444' },
          { path: PathMap.home.lifeGroup, color: '#FFE8E8', scale: [1.02, 1.02] },
          { path: `${PathMap.home.lifeGroup}/lbLife`, color: '#444444' },
          { path: PathMap.home.head, scale: [1.02, 1.02] },

          // 商店页面（已停用）规则移除

          // 排行榜页面 - 莫兰迪淡蓝
          { path: PathMap.home.rankBg, color: '#B8D4E6' },
          { path: 'page/view/content/rank/Label', color: '#FFD700' },

          // 设置页面 - 莫兰迪配色完整方案
          { path: PathMap.home.settingBg, color: '#B8D4E6' },  // 顶部条
          { path: 'page/view/content/setting/Label', color: '#FFD700' },  // 标题"设置"

          // 用户信息卡片 - 已通过图片替换为 #F5F1F3，这里不需要额外颜色覆盖
          { path: 'page/view/content/setting/bg/btnMusic', scale: [1.02, 1.02] },
          { path: 'page/view/content/setting/bg/btnSound', scale: [1.02, 1.02] },

          // 头像网格背景 - 莫兰迪近白粉灰
          { path: 'page/view/content/setting/scrollview', color: '#F5F1F3', opacity: 245 },

          // 用户名文字
          { path: 'page/view/content/setting/lbName', color: '#4A4750' },

          // 分享页面（已停用）规则移除
        ],
        gameplayHud: [
          // 顶部莫兰迪淡粉色圆角矩形面板
          { path: PathMap.gameView.topContent, color: '#EAD5DC' },  // 莫兰迪淡粉
          { path: PathMap.gameView.topContentAltBg, color: '#EAD5DC' },  // 莫兰迪淡粉

          // 道具按钮颜色调整 - 添加莫兰迪蓝色调
          { path: 'bottom/proppenal/tool1/toolBtn1', color: '#D2E6F2' },  // 浅莫兰迪蓝
          { path: 'bottom/proppenal/tool2/toolBtn2', color: '#D2E6F2' },  // 浅莫兰迪蓝
          { path: 'bottom/proppenal/tool3/toolBtn3', color: '#D2E6F2' },  // 浅莫兰迪蓝
          { path: 'bottom/proppenal/tool4/toolBtn4', color: '#D2E6F2' },  // 浅莫兰迪蓝

          // 道具面板透明度调整（增加层次感）
          { path: PathMap.gameView.proPanel, opacity: 240 },

          // 目标区域轻微色调调整
          { path: PathMap.gameView.target1, color: '#FFF5F5' },
          { path: PathMap.gameView.target2, color: '#FFF5F5' },

          // 星星轻微缩放
          { path: PathMap.gameView.star, scale: [1.05, 1.05] },

          // 进度条背景颜色调整
          { path: PathMap.gameView.probg, color: '#FFE5CC' },

          // 步数背景位置微调
          { path: PathMap.gameView.stepsbg, pos: [0, -3] },
          { path: PathMap.gameView.stepsbgAlt, pos: [0, -3] },

          // 目标背景颜色调整
          { path: PathMap.gameView.targetBg, color: '#FFF8F0', opacity: 235 },

          // 道具标签颜色微调
          { path: PathMap.gameView.toolPrompt(1), color: '#FFFAF0' },
          { path: PathMap.gameView.toolPrompt(2), color: '#F0F8FF' },
          { path: PathMap.gameView.toolPrompt(3), color: '#FFFAF0' },
          { path: PathMap.gameView.toolPrompt(4), color: '#F5FFF0' },
        ],
        'ui/resultBoard': [
          // 结果弹窗（win）
          { path: PathMap.result.winRoot, opacity: 255 },
          { path: PathMap.result.winBg, color: '#FFF8F0', opacity: 245 },
          { path: PathMap.result.winTarget, opacity: 245 },
          { path: PathMap.result.star, scale: [1.05, 1.05] },
          // 结果弹窗（lose）
          { path: PathMap.result.loseRoot, opacity: 255 },
          { path: PathMap.result.loseBg, color: '#F5F5FF', opacity: 240 },
          { path: PathMap.result.loseContinueBtn, scale: [1.02, 1.02] },
        ],
        'ui2/resultBoard': [
          // Paper-Note：卡片为米白纸质（paper），文字深绿（textPrimary）
          { path: PathMap.result.winBg, color: '#FFF7ED', opacity: 245 },
          { path: `${PathMap.result.winBg}/dialoguebg`, color: '#FFF7ED' },
          { path: `${PathMap.result.winBg}/lbWin`, color: '#14532D' },
          { path: `${PathMap.result.winBg}/line`, color: '#D6BFA3' },
          { path: PathMap.result.winCloseBtn, scale: [1.02, 1.02] },
          // 主按钮（下一步）：用柔和绿填充近似 Primary 胶囊
          { path: PathMap.result.winNextBtn, color: '#DCFCE7', scale: [1.03, 1.03] },
          { path: `${PathMap.result.winNextBtn}/Label`, color: '#14532D' },
          { path: PathMap.result.star, scale: [1.05, 1.05] },
          { path: `${PathMap.result.star}/1`, pos: [-2, 1] },
          { path: `${PathMap.result.star}/2`, pos: [0, 2] },
          { path: `${PathMap.result.star}/3`, pos: [2, 1] },
          { path: PathMap.result.winTarget, opacity: 245 },

          // 失败场：同样低饱和米白纸质底，提示文字用次级灰
          { path: PathMap.result.loseBg, color: '#FFF7ED', opacity: 240 },
          { path: `${PathMap.result.loseBg}/dialoguebg`, color: '#FFF7ED' },
          { path: `${PathMap.result.loseBg}/lbLose`, color: '#6B7280' },
          { path: `${PathMap.result.loseBtnRoot}/continueBtn`, color: '#F1F5F9', scale: [1.02, 1.02] },
          { path: `${PathMap.result.loseBtnRoot}/continueBtn/Label`, color: '#14532D' },
          { path: `${PathMap.result.loseBtnRoot}/continueBtn/coin0`, scale: [1.05, 1.05] },
          { path: `${PathMap.result.loseBtnRoot}/shareBtn`, color: '#ECFDF5', scale: [1.02, 1.02] },
          { path: `${PathMap.result.loseBtnRoot}/shareBtn/Label`, color: '#14532D' },
          { path: PathMap.result.loseCloseBtn, scale: [1.02, 1.02] },
        ],
        'ui/resultBoard': [
          // Win场景差异化（与源码相同的节点）
          { path: PathMap.result.winBg, color: '#FFF8F0', opacity: 245 },
          { path: `${PathMap.result.winBg}/dialoguebg`, color: '#FFFAF5' },
          { path: `${PathMap.result.winBg}/lbWin`, color: '#FFD700' },  // 金色调
          { path: `${PathMap.result.winBg}/line`, color: '#FFE8CC' },

          // Win场景按钮
          { path: PathMap.result.winCloseBtn, scale: [1.02, 1.02] },
          { path: PathMap.result.winNextBtn, color: '#E8F4FF', scale: [1.03, 1.03] },
          { path: `${PathMap.result.winNextBtn}/Label`, color: '#FFFAF0' },

          // 星星差异化
          { path: PathMap.result.star, scale: [1.05, 1.05] },
          { path: `${PathMap.result.star}/1`, pos: [-2, 1] },
          { path: `${PathMap.result.star}/2`, pos: [0, 2] },
          { path: `${PathMap.result.star}/3`, pos: [2, 1] },

          // 目标区域
          { path: PathMap.result.winTarget, opacity: 245 },

          // Lose场景差异化（与源码相同的节点）
          { path: PathMap.result.loseBg, color: '#F5F5FF', opacity: 240 },
          { path: `${PathMap.result.loseBg}/dialoguebg`, color: '#F8F8FF' },
          { path: `${PathMap.result.loseBg}/lbLose`, color: '#E8E8FF' },

          // Lose场景按钮
          { path: `${PathMap.result.loseBtnRoot}/continueBtn`, color: '#FFE8D6', scale: [1.02, 1.02] },
          { path: `${PathMap.result.loseBtnRoot}/continueBtn/Label`, color: '#FFFAF0' },
          { path: `${PathMap.result.loseBtnRoot}/continueBtn/coin0`, scale: [1.05, 1.05] },
          { path: `${PathMap.result.loseBtnRoot}/shareBtn`, color: '#E8FFE8', scale: [1.02, 1.02] },
          { path: `${PathMap.result.loseBtnRoot}/shareBtn/Label`, color: '#F0FFF0' },
          { path: PathMap.result.loseCloseBtn, scale: [1.02, 1.02] },
        ],
        'ui/challengeView': [
          // 背景差异化（与源码相同的节点）
          { path: PathMap.challenge.bgRoot, color: '#FFF8F5', opacity: 245 },
          { path: PathMap.challenge.bgDialog, color: '#FFFAF5' },
          { path: PathMap.challenge.bgFrame, color: '#FFE8CC' },

          // 道具按钮差异化
          { path: PathMap.challenge.toolBtn(1), color: '#FFE8D6', scale: [1.02, 1.02] },
          { path: PathMap.challenge.toolPrompt(1), color: '#FFFAF0' },
          { path: PathMap.challenge.toolBtn(2), color: '#E8F4FF', scale: [1.02, 1.02] },
          { path: PathMap.challenge.toolPrompt(2), color: '#F0F8FF' },
          { path: PathMap.challenge.toolBtn(3), color: '#FFF0E8', scale: [1.02, 1.02] },
          { path: PathMap.challenge.toolPrompt(3), color: '#FFFAF0' },

          // 功能按钮
          { path: PathMap.challenge.closeBtn, scale: [1.02, 1.02] },
          { path: PathMap.challenge.playBtn, color: '#E8FFE8', scale: [1.03, 1.03] },
          { path: PathMap.challenge.playBtnLabel, color: '#F0FFF0' },

          // 标题文字
          { path: PathMap.challenge.title, color: '#FFD700' },  // 金色调
          { path: PathMap.challenge.titleVar1, color: '#8B1616' },  // 深红
          { path: PathMap.challenge.titleVar2, color: '#8B1616' },  // 深红 “道具选择”

          // 目标区域
          { path: PathMap.challenge.targetBox, opacity: 245 },
        ],
        // 新路径（与 ui/challengeView 规则一致）
        'ui2/challengeView': [
          // 背景：米白纸质卡片
          { path: PathMap.challenge.bgRoot, color: '#FFF7ED', opacity: 245 },
          { path: PathMap.challenge.bgDialog, color: '#FFF7ED' },
          // 外框：细描边色（stroke）
          { path: PathMap.challenge.bgFrame, color: '#D6BFA3' },

          // 道具卡：统一低饱和灰蓝（chipOffBg），提示文字为主色
          { path: PathMap.challenge.toolBtn(1), color: '#F1F5F9', scale: [1.02, 1.02] },
          { path: PathMap.challenge.toolPrompt(1), color: '#14532D' },
          { path: PathMap.challenge.toolBtn(2), color: '#F1F5F9', scale: [1.02, 1.02] },
          { path: PathMap.challenge.toolPrompt(2), color: '#14532D' },
          { path: PathMap.challenge.toolBtn(3), color: '#F1F5F9', scale: [1.02, 1.02] },
          { path: PathMap.challenge.toolPrompt(3), color: '#14532D' },

          { path: PathMap.challenge.closeBtn, scale: [1.02, 1.02] },
          // 主按钮“出发/开始”：柔和绿
          { path: PathMap.challenge.playBtn, color: '#DCFCE7', scale: [1.03, 1.03] },
          { path: PathMap.challenge.playBtnLabel, color: '#14532D' },

          // 标题
          { path: PathMap.challenge.title, color: '#14532D' },
          { path: PathMap.challenge.titleVar1, color: '#14532D' },
          { path: PathMap.challenge.titleVar2, color: '#14532D' },

          { path: PathMap.challenge.targetBox, opacity: 245 },
        ],
        'ui/inGameOptions': [
          // 背景差异化（与源码相同的节点）
          { path: PathMap.inGameOptions.dialogBg, color: '#FFF8F5', opacity: 245 },
          { path: PathMap.inGameOptions.cardRewardBg, color: '#FFFAF5' },

          // 标题
          { path: PathMap.inGameOptions.title, color: '#FFD700' },  // 金色调

          // 功能按钮
          { path: PathMap.inGameOptions.homeBtn, color: '#E8F4FF', scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.homeBtnLabel, color: '#F0F8FF' },
          { path: PathMap.inGameOptions.replayBtn, color: '#FFE8D6', scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.replayBtnLabel, color: '#FFFAF0' },
          { path: PathMap.inGameOptions.closeBtn, scale: [1.02, 1.02] },

          // 音乐/音效开关按钮
          { path: PathMap.inGameOptions.btnMusic, scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.btnMusicOn, color: '#E8FFE8' },
          { path: PathMap.inGameOptions.btnMusicOff, opacity: 240 },
          { path: PathMap.inGameOptions.btnSound, scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.btnSoundOn, color: '#E8FFE8' },
          { path: PathMap.inGameOptions.btnSoundOff, opacity: 240 },

          // 体力显示
          { path: PathMap.inGameOptions.itemUnderpin, color: '#FFF5E8' },
          { path: PathMap.inGameOptions.heartLabel, color: '#444444' },  // 黑灰色，更清晰
        ]
        ,
        'ui2/inGameOptions': [
          // 背景：米白纸质卡
          { path: PathMap.inGameOptions.dialogBg, color: '#FFF7ED', opacity: 245 },
          { path: PathMap.inGameOptions.cardRewardBg, color: '#FFF7ED' },

          // 标题文本：深绿色主色
          { path: PathMap.inGameOptions.title, color: '#14532D' },

          // 底部按钮：
          // Secondary（回到地图）以米白填充近似描边态；Primary（再来一次）用柔和绿填充
          { path: PathMap.inGameOptions.homeBtn, color: '#FFF7ED', scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.homeBtnLabel, color: '#14532D' },
          { path: PathMap.inGameOptions.replayBtn, color: '#DCFCE7', scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.replayBtnLabel, color: '#14532D' },
          { path: PathMap.inGameOptions.closeBtn, scale: [1.02, 1.02] },

          // Chip 开关：ON 绿色淡底，OFF 灰蓝淡底
          { path: PathMap.inGameOptions.btnMusic, scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.btnMusicOn, color: '#ECFDF5' },
          { path: PathMap.inGameOptions.btnMusicOff, color: '#F1F5F9' },
          { path: PathMap.inGameOptions.btnSound, scale: [1.02, 1.02] },
          { path: PathMap.inGameOptions.btnSoundOn, color: '#ECFDF5' },
          { path: PathMap.inGameOptions.btnSoundOff, color: '#F1F5F9' },

          // 体力信息文字
          { path: PathMap.inGameOptions.itemUnderpin, color: '#FFF7ED' },
          { path: PathMap.inGameOptions.heartLabel, color: '#14532D' },
        ]
      }
    };
  }
}

export default ThemeManager;
