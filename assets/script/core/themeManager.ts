import { Color, Node, Sprite } from 'cc';

/**
 * 二风格主题开关：仅做颜色/位置/缩放等微调，不改层级与尺寸。
 */
export class ThemeManager {
  private static _on = false;

  static enableSecondStyle(on: boolean) {
    ThemeManager._on = !!on;
  }

  static isSecondStyle(): boolean { return ThemeManager._on; }

  /**
   * 按视图名应用风格。
   * 目前支持：resultBoard（挑战失败/胜利弹窗）。
   */
  static apply(viewName: string, root: Node) {
    if (!ThemeManager._on) return;
    switch (viewName) {
      case 'ui/resultBoard':
        ThemeManager.tweakResultBoard(root);
        break;
      default:
        break;
    }
  }

  private static find(root: Node, path: string): Node | null {
    const seg = path.split('/').filter(Boolean);
    let cur: Node = root;
    for (const s of seg) {
      const next = cur?.children?.find(c => c.name === s) || null;
      if (!next) return null;
      cur = next;
    }
    return cur;
  }

  private static tweakResultBoard(root: Node) {
    // 调整背景色为冷色系（仅作用于纯底板节点，不影响 Label 与图标）
    const loseBg = ThemeManager.find(root, 'animNode/lose/bg');
    const winBg = ThemeManager.find(root, 'animNode/win/bg');
    const cool = new Color(50, 80, 96, 255);    // 深青灰
    const cool2 = new Color(62, 96, 112, 255);  // 略亮
    [loseBg, winBg].forEach(n => {
      const sp = n?.getComponent(Sprite);
      if (sp) sp.color = cool;
    });

    // 位置/缩放轻微微调（不改尺寸与层级）
    const lose = ThemeManager.find(root, 'animNode/lose');
    const win = ThemeManager.find(root, 'animNode/win');
    if (lose) { lose.setScale(lose.scale.x * 0.98, lose.scale.y * 0.98); }
    if (win) { win.setScale(win.scale.x * 0.98, win.scale.y * 0.98); }

    const loseBtns = [
      ThemeManager.find(root, 'animNode/lose/continueBtn'),
      ThemeManager.find(root, 'animNode/lose/shareBtn'),
      ThemeManager.find(root, 'animNode/lose/nextBtn'),
    ].filter(Boolean) as Node[];
    // 等分排布：左右稍内收，轻微旋转
    let offset = -30;
    for (const b of loseBtns) {
      b.setPosition(b.position.x + offset, b.position.y);
      offset += 30;
      b.setRotationFromEuler(0, 0, (b.position.x % 2 === 0) ? -1 : 1);
    }
    // 标题条颜色微调
    const titleLose = ThemeManager.find(root, 'animNode/lose/titleBg');
    const titleWin = ThemeManager.find(root, 'animNode/win/titleBg');
    [titleLose, titleWin].forEach(n => { const sp = n?.getComponent(Sprite); if (sp) sp.color = cool2; });
  }
}

