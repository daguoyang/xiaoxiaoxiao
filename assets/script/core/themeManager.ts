import { Color, Node } from 'cc';
import { DataStore } from '../helpers/dataStore';
import { PathMap } from '../definitions/pathMap';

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

    if (variant !== 'B') {
      console.log(`[ThemeManager] Skipping (variant is not B)`);
      return; // 默认 A：不做任何视觉改动
    }

    await this.ensureConfig();
    const rules = this._config?.views?.[viewId];
    console.log(`[ThemeManager] Found ${rules?.length || 0} rules for ${viewId}`);

    if (!rules || rules.length === 0) return;

    for (const r of rules) this.applyRule(root, r);
    console.log(`[ThemeManager] Applied ${rules.length} rules for ${viewId}`);
  }

  private static applyRule(root: Node, r: ThemeNodeRule) {
    const target = root.getChildByPath(r.path);
    if (!target) {
      console.log(`[ThemeManager] ⚠️  Node not found: ${r.path}`);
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
          { path: 'bottom/functionbg', color: '#B8D4E6' },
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
          { path: 'page/view/content/home/top/coin', color: '#FFF5E8', scale: [1.02, 1.02] },
          { path: 'page/view/content/home/top/coin/lbCoin', color: '#444444' },  // 黑灰色，更清晰
          { path: 'page/view/content/home/top/life', color: '#FFE8E8', scale: [1.02, 1.02] },
          { path: 'page/view/content/home/top/life/lbLife', color: '#444444' },  // 黑灰色，更清晰
          { path: 'page/view/content/home/top/head', scale: [1.02, 1.02] },

          // 商店页面 - 莫兰迪淡紫
          { path: 'page/view/content/buy/functionbg-001', color: '#C9B8D4' },
          { path: 'page/view/content/buy/Label', color: '#FFD700' },
          { path: 'page/view/content/buy/top/lbGold', color: '#FFFAF0' },

          // 排行榜页面 - 莫兰迪淡蓝
          { path: 'page/view/content/rank/functionbg-002', color: '#B8D4E6' },
          { path: 'page/view/content/rank/Label', color: '#FFD700' },

          // 设置页面 - 莫兰迪配色完整方案
          { path: 'page/view/content/setting/functionbg-004', color: '#B8D4E6' },  // 顶部条
          { path: 'page/view/content/setting/Label', color: '#FFD700' },  // 标题"设置"

          // 用户信息卡片 - 已通过图片替换为 #F5F1F3，这里不需要额外颜色覆盖
          { path: 'page/view/content/setting/bg/btnMusic', scale: [1.02, 1.02] },
          { path: 'page/view/content/setting/bg/btnSound', scale: [1.02, 1.02] },

          // 头像网格背景 - 莫兰迪近白粉灰
          { path: 'page/view/content/setting/scrollview', color: '#F5F1F3', opacity: 245 },

          // 用户名文字
          { path: 'page/view/content/setting/lbName', color: '#4A4750' },

          // 分享页面 - 莫兰迪淡粉
          { path: 'page/view/content/share/functionbg-003', color: '#EAD5DC' },
          { path: 'page/view/content/share/Label', color: '#FFD700' },
          { path: 'page/view/content/share/sharePageBtn', color: '#E8FFE8', scale: [1.02, 1.02] },
        ],
        gameplayHud: [
          // 顶部莫兰迪淡粉色圆角矩形面板
          { path: 'top/content', color: '#EAD5DC' },  // 莫兰迪淡粉
          { path: 'top/content/bg_otherbox-001', color: '#EAD5DC' },  // 莫兰迪淡粉

          // 道具按钮颜色调整 - 添加莫兰迪蓝色调
          { path: 'bottom/proppenal/tool1/toolBtn1', color: '#D2E6F2' },  // 浅莫兰迪蓝
          { path: 'bottom/proppenal/tool2/toolBtn2', color: '#D2E6F2' },  // 浅莫兰迪蓝
          { path: 'bottom/proppenal/tool3/toolBtn3', color: '#D2E6F2' },  // 浅莫兰迪蓝
          { path: 'bottom/proppenal/tool4/toolBtn4', color: '#D2E6F2' },  // 浅莫兰迪蓝

          // 道具面板透明度调整（增加层次感）
          { path: 'bottom/proppenal', opacity: 240 },

          // 目标区域轻微色调调整
          { path: 'top/target1', color: '#FFF5F5' },
          { path: 'top/target2', color: '#FFF5F5' },

          // 星星轻微缩放
          { path: 'top/star', scale: [1.05, 1.05] },

          // 进度条背景颜色调整
          { path: 'top/probg', color: '#FFE5CC' },

          // 步数背景位置微调
          { path: 'top/stepsbg', pos: [0, -3] },
          { path: 'top/stepsbg-001', pos: [0, -3] },

          // 目标背景颜色调整
          { path: 'top/targetBg', color: '#FFF8F0', opacity: 235 },

          // 道具标签颜色微调
          { path: 'bottom/proppenal/tool1/prompt', color: '#FFFAF0' },
          { path: 'bottom/proppenal/tool2/prompt', color: '#F0F8FF' },
          { path: 'bottom/proppenal/tool3/prompt', color: '#FFFAF0' },
          { path: 'bottom/proppenal/tool4/prompt', color: '#F5FFF0' },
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
        'ui/resultBoard': [
          // Win场景差异化（与源码相同的节点）
          { path: 'animNode/win/bg', color: '#FFF8F0', opacity: 245 },
          { path: 'animNode/win/bg/dialoguebg', color: '#FFFAF5' },
          { path: 'animNode/win/bg/lbWin', color: '#FFD700' },  // 金色调
          { path: 'animNode/win/bg/line', color: '#FFE8CC' },

          // Win场景按钮
          { path: 'animNode/win/guanbiBtn', scale: [1.02, 1.02] },
          { path: 'animNode/win/nextBtn', color: '#E8F4FF', scale: [1.03, 1.03] },
          { path: 'animNode/win/nextBtn/Label', color: '#FFFAF0' },

          // 星星差异化
          { path: 'animNode/win/star', scale: [1.05, 1.05] },
          { path: 'animNode/win/star/1', pos: [-2, 1] },
          { path: 'animNode/win/star/2', pos: [0, 2] },
          { path: 'animNode/win/star/3', pos: [2, 1] },

          // 目标区域
          { path: 'animNode/win/target', opacity: 245 },

          // Lose场景差异化（与源码相同的节点）
          { path: 'animNode/lose/bg', color: '#F5F5FF', opacity: 240 },
          { path: 'animNode/lose/bg/dialoguebg', color: '#F8F8FF' },
          { path: 'animNode/lose/bg/lbLose', color: '#E8E8FF' },

          // Lose场景按钮
          { path: 'animNode/lose/btn/continueBtn', color: '#FFE8D6', scale: [1.02, 1.02] },
          { path: 'animNode/lose/btn/continueBtn/Label', color: '#FFFAF0' },
          { path: 'animNode/lose/btn/continueBtn/coin0', scale: [1.05, 1.05] },
          { path: 'animNode/lose/btn/shareBtn', color: '#E8FFE8', scale: [1.02, 1.02] },
          { path: 'animNode/lose/btn/shareBtn/Label', color: '#F0FFF0' },
          { path: 'animNode/lose/guanbiBtn', scale: [1.02, 1.02] },
        ],
        'ui/challengeView': [
          // 背景差异化（与源码相同的节点）
          { path: 'animNode/content/bg', color: '#FFF8F5', opacity: 245 },
          { path: 'animNode/content/bg/dialoguebg', color: '#FFFAF5' },
          { path: 'animNode/content/bg/frame3', color: '#FFE8CC' },

          // 道具按钮差异化
          { path: 'animNode/content/bg/toolBtn1', color: '#FFE8D6', scale: [1.02, 1.02] },
          { path: 'animNode/content/bg/toolBtn1/prompt/lbTool1', color: '#FFFAF0' },
          { path: 'animNode/content/bg/toolBtn2', color: '#E8F4FF', scale: [1.02, 1.02] },
          { path: 'animNode/content/bg/toolBtn2/prompt/lbTool2', color: '#F0F8FF' },
          { path: 'animNode/content/bg/toolBtn3', color: '#FFF0E8', scale: [1.02, 1.02] },
          { path: 'animNode/content/bg/toolBtn3/prompt/lbTool3', color: '#FFFAF0' },

          // 功能按钮
          { path: 'animNode/content/closeBtn', scale: [1.02, 1.02] },
          { path: 'animNode/content/playBtn', color: '#E8FFE8', scale: [1.03, 1.03] },
          { path: 'animNode/content/playBtn/Label', color: '#F0FFF0' },

          // 标题文字
          { path: 'animNode/content/lb/title', color: '#FFD700' },  // 金色调
          { path: 'animNode/content/lb/title-001', color: '#8B1616' },  // 深红色，在粉色背景上清晰可见
          { path: 'animNode/content/lb/title-002', color: '#8B1616' },  // 深红色，"道具选择"

          // 目标区域
          { path: 'animNode/content/target', opacity: 245 },
        ],
        'ui/inGameOptions': [
          // 背景差异化（与源码相同的节点）
          { path: 'animNode/content/btm_tanchuang', color: '#FFF8F5', opacity: 245 },
          { path: 'animNode/content/card_reward_bg', color: '#FFFAF5' },

          // 标题
          { path: 'animNode/content/title', color: '#FFD700' },  // 金色调

          // 功能按钮
          { path: 'animNode/content/btn/homeBtn', color: '#E8F4FF', scale: [1.02, 1.02] },
          { path: 'animNode/content/btn/homeBtn/Label', color: '#F0F8FF' },
          { path: 'animNode/content/btn/replayBtn', color: '#FFE8D6', scale: [1.02, 1.02] },
          { path: 'animNode/content/btn/replayBtn/Label', color: '#FFFAF0' },
          { path: 'animNode/content/closeBtn', scale: [1.02, 1.02] },

          // 音乐/音效开关按钮
          { path: 'animNode/content/btnMusic', scale: [1.02, 1.02] },
          { path: 'animNode/content/btnMusic/on', color: '#E8FFE8' },
          { path: 'animNode/content/btnMusic/off', opacity: 240 },
          { path: 'animNode/content/btnSound', scale: [1.02, 1.02] },
          { path: 'animNode/content/btnSound/on', color: '#E8FFE8' },
          { path: 'animNode/content/btnSound/off', opacity: 240 },

          // 体力显示
          { path: 'animNode/content/p/item_underpin', color: '#FFF5E8' },
          { path: 'animNode/content/p/lbHeart', color: '#444444' },  // 黑灰色，更清晰
        ]
      }
    };
  }
}

export default ThemeManager;
