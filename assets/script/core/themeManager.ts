import { Color, Node } from 'cc';
import { DataStore } from '../helpers/dataStore';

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
    if (this.getVariant() !== 'B') return; // 默认 A：不做任何视觉改动

    await this.ensureConfig();
    const rules = this._config?.views?.[viewId];
    if (!rules || rules.length === 0) return;

    for (const r of rules) this.applyRule(root, r);
  }

  private static applyRule(root: Node, r: ThemeNodeRule) {
    const target = root.getChildByPath(r.path);
    if (!target) return;

    // 颜色：Sprite/Label 的统一 color 属性
    if (r.color) {
      try {
        const c = Color.fromHEX(new Color(), r.color);
        const anyComp: any = target.getComponent as any;
        // 直接设置节点可渲染组件的颜色（若存在）
        const sprite: any = (anyComp && anyComp.call(target, 'cc.Sprite')) || null;
        const label: any = (anyComp && anyComp.call(target, 'cc.Label')) || null;
        if (sprite) sprite.color = c;
        if (label) label.color = c;
      } catch {}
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
    // 默认内置配置：不做任何改动；暂不从资源动态加载，避免构建期解析 JSON 导致报错
    this._config = { variant: 'A', views: { mainMenu: [], gameplayHud: [] } };
  }
}

export default ThemeManager;
