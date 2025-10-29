import { _decorator, Component, Node, UITransform, Vec3, tween, easing, isValid, input, Widget, Layout, Color, Graphics, view, sys, Sprite, SpriteFrame, Texture2D, ImageAsset } from 'cc';
const { ccclass, property, executeInEditMode } = _decorator;

/**
 * 圆环头像选择器
 * - 子节点围绕圆环排布
 * - 顶部为选中位（最大、可高亮）
 * - 点击任意头像，圆环旋转到该头像对齐顶部
 */
@ccclass('CircleRingSelector')
@executeInEditMode(true)
export class CircleRingSelector extends Component {
  @property({ tooltip: '圆环半径（像素）' })
  radius: number = 260;

  @property({ tooltip: '旋转动画时长（秒）' })
  rotateDuration: number = 0.35;

  @property({ tooltip: '顶部槽位缩放' })
  focusScale: number = 1.12;

  @property({ tooltip: '非顶部项缩放' })
  sideScale: number = 0.85;

  @property({ tooltip: '顶部槽位角度（度），90 表示正上方' })
  topAngleDeg: number = 90;
  @property({ tooltip: '整体角度偏移（度）；默认 -90 让“起点缝”在底部' })
  angleOffsetDeg: number = -90;
  @property({ tooltip: '是否使用等弧长分布（更均匀的视觉间距）' })
  equalByArc: boolean = false;
  @property({ tooltip: '头像外边框粗细(屏幕像素)' })
  frameBorderPx: number = 5;
  @property({ tooltip: '头像外边框颜色' })
  frameColor: Color = new Color(0,0,0,255);

  @property({ tooltip: '是否使用上半弧布局（只显示 [-range/2, +range/2]）' })
  useHalfArc: boolean = false;

  @property({ tooltip: '上半弧角度范围（度），默认 240°' })
  halfArcRangeDeg: number = 240;

  @property({ tooltip: '椭圆 X 半径占容器宽比例' })
  radiusXPercent: number = 0.42;

  @property({ tooltip: '椭圆 Y 半径占容器宽比例（确保横向椭圆，建议小于 X）' })
  radiusYPercent: number = 0.22;

  @property({ tooltip: '透视压扁系数（Y 方向），例如 0.86' })
  perspectiveY: number = 1.0;

  @property({ tooltip: '缩放衰减幂（越大衰减越快）' })
  falloffPower: number = 1.6;

  @property({ tooltip: '顶部选中槽 Padding（像素）' })
  slotPadding: number = 6;

  private _baseAngle: number = 0; // 环的基础角（度）
  private _focusIndex: number = 0;
  private _items: Node[] = [];
  private _animating = false;
  private _slot: Node | null = null;
  private _eqAnglesRad: number[] = [];
  private _eqRx: number = 0;
  private _eqRy: number = 0;
  private static _tempScale: Vec3 = new Vec3();
  private static _frameSF: SpriteFrame | null = null;

  private _geomCache(ui?: UITransform): {W:number,H:number,rx:number,ry:number} {
    const uiComp = ui || this.node.getComponent(UITransform);
    let W = uiComp?.width || 0;
    if (W < 300) {
      const pui = this.node.parent?.getComponent(UITransform);
      W = Math.max(W, pui?.width || 0);
    }
    if (W < 300) {
      const vs = view.getVisibleSize();
      W = Math.max(W, vs.width);
    }
    const rx = Math.max(60, W * this.radiusXPercent);
    const ry = Math.max(40, W * this.radiusYPercent);
    return { W, H: uiComp?.height || 0, rx, ry };
  }

  private _ensureItems() {
    // 仅收集头像节点，排除 SelectionSlot，并按名称中的数字后缀排序，保证稳定顺序
    const list: Node[] = [];
    for (const n of this.node.children) {
      if (n === this._slot) continue;
      list.push(n);
    }
    const num = (s: string) => { const m = s.match(/(\d+)$/); return m ? +m[1] : 99999; };
    list.sort((a, b) => { const na = num(a.name), nb = num(b.name); return na === nb ? a.name.localeCompare(b.name) : na - nb; });
    this._items = list;
    for (const n of this._items) {
      const w = n.getComponent(Widget); if (w) w.enabled = false;
      const l = n.getComponent(Layout); if (l) l.enabled = false;
    }
  }

  onLoad() {
    this._ensureItems();
    this._items.forEach((n, idx) => {
      // 禁用可能会回拉位置的布局组件
      const w = n.getComponent(Widget); if (w) w.enabled = false;
      const l = n.getComponent(Layout); if (l) l.enabled = false;
      n.on(Node.EventType.TOUCH_END, () => this.selectIndex(idx), this);
    });
    this.relayout();
  }

  onDestroy() {
    this._items.forEach((n) => { if (isValid(n)) n.targetOff(this); });
    this._items.length = 0;
  }

  /** 对外：返回当前选中下标 */
  public get index(): number { return this._focusIndex; }
  /** 对外：根据子节点名获取索引（过滤槽位并按内部排序规则） */
  public getIndexByName(name: string): number {
    this._ensureItems();
    for (let i = 0; i < this._items.length; i++) {
      if (this._items[i].name === name) return i;
    }
    return -1;
  }

  /** 选择上一个 */
  public selectPrev() { this.selectIndex((this._focusIndex - 1 + this._items.length) % this._items.length); }
  /** 选择下一个 */
  public selectNext() { this.selectIndex((this._focusIndex + 1) % this._items.length); }

  /** 选择指定下标，自动旋转到顶部槽位 */
  public selectIndex(i: number) {
    this._ensureItems();
    if (!this._items.length) return;
    i = Math.max(0, Math.min(this._items.length - 1, i));
    if (i === this._focusIndex && !this._animating) {
      // 已经在顶部，仍然刷新一次高亮
      this._applyFocusState();
      return;
    }

    // 确保角表已按当前半径生成（仅在启用等弧长模式时）
    const ui = this.node.getComponent(UITransform);
    const { rx, ry } = this._geomCache(ui);
    if (this.equalByArc) this._rebuildEqualAngles(this._items.length, rx, ry);
    // 当前 i 的角度（度）
    const step = 360 / this._items.length;
    const baseDeg = (this.equalByArc ? (this._eqAnglesRad[i] || 0) * 180 / Math.PI : (step * i));
    const currentAngle = this.angleOffsetDeg + this._baseAngle + baseDeg;
    // 需要旋转多少度让它到达 topAngleDeg
    let delta = this.topAngleDeg - currentAngle;
    // 归一化到 [-180, 180]，走较短路径
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;

    const target = this._baseAngle + delta;
    this._animating = true;
    const obj = { t: this._baseAngle };
    tween(obj)
      .to(this.rotateDuration, { t: target }, { easing: easing.cubicOut, onUpdate: () => {
        this._baseAngle = obj.t;
        this.relayout();
      }})
      .call(() => {
        this._animating = false;
        this._baseAngle = target;
        // 旋转完成后，重新计算顶部对应下标
        const newIndex = this._getIndexAtTop();
        this._focusIndex = newIndex;
        this.relayout();
        this._applyFocusState();
      })
      .start();
  }

  /** 直接把第 i 个头像放到顶部槽位（无动画，用于首帧对齐） */
  public setIndexImmediate(i: number) {
    this._ensureItems();
    if (!this._items.length) return;
    i = Math.max(0, Math.min(this._items.length - 1, i));
    // 让 i 的角度等于 topAngleDeg：angleOffset + _baseAngle + baseAngle(i) = topAngleDeg
    const ui = this.node.getComponent(UITransform);
    const { rx, ry } = this._geomCache(ui);
    if (this.equalByArc) this._rebuildEqualAngles(this._items.length, rx, ry);
    const step = 360 / this._items.length;
    const baseDeg = (this.equalByArc ? (this._eqAnglesRad[i] || 0) * 180 / Math.PI : (step * i));
    this._baseAngle = this.topAngleDeg - this.angleOffsetDeg - baseDeg;
    // 归一到 [-180,180] 以避免过大角度
    while (this._baseAngle > 180) this._baseAngle -= 360;
    while (this._baseAngle < -180) this._baseAngle += 360;
    this._focusIndex = i;
    this.relayout();
    this._applyFocusState();
  }

  /** 根据当前位置刷新每个子项位置与缩放 */
  public relayout() {
    this._ensureItems();
    const n = this._items.length;
    if (!n) return;
    const ui = this.node.getComponent(UITransform);
    const { rx: rX, ry: rY } = this._geomCache(ui);
    const persp = Math.max(0.5, Math.min(1.0, this.perspectiveY));

    // 构建等弧长角度表（弧度）保证视觉间隔一致
    if (this.equalByArc) this._rebuildEqualAngles(n, rX, rY);
    const toDeg = 180 / Math.PI; const step = 360 / n;
    for (let i = 0; i < n; i++) {
      const baseRad = this.equalByArc ? (this._eqAnglesRad[i] || 0) : ((step * i) * Math.PI / 180);
      const angle = baseRad + (this.angleOffsetDeg + this._baseAngle) * Math.PI / 180;
      const deg = angle * toDeg;
      // 半弧可见性
      let visible = true;
      if (this.useHalfArc) {
        const d = Math.abs(this._angleDistanceDeg(this.topAngleDeg, deg));
        visible = d <= (this.halfArcRangeDeg * 0.5 + 0.0001);
      }
      const x = Math.cos(angle) * rX;
      const y = Math.sin(angle) * rY * persp;
      const node = this._items[i];
      if (!isValid(node)) continue;
      const w = node.getComponent(Widget); if (w) w.enabled = false;
      const l = node.getComponent(Layout); if (l) l.enabled = false;
      node.setPosition(x, y, 0);
      node.active = visible;

      // 根据与顶部角度距离插值缩放
      const dist = Math.abs(this._angleDistanceDeg(this.topAngleDeg, deg));
      const range = this.useHalfArc ? Math.max(1, this.halfArcRangeDeg * 0.5) : 90;
      const t = Math.min(1, dist / range);
      const s = this.sideScale + (this.focusScale - this.sideScale) * (1 - Math.pow(t, this.falloffPower));
      node.setScale(s, s, 1);
      // 更新通用外边框，使线宽不随缩放变化
      this._ensureOuterFrame(node);
      // 调整前后层次：y 越大（越靠上）越在上层
      try { node.setSiblingIndex(y >= 0 ? 9999 - Math.floor(y) : Math.floor(-y)); } catch {}
    }

    this._ensureSelectionSlot(rX, rY * persp);
  }

  private _getIndexAtTop(): number {
    // 找到与 topAngleDeg 最近的那个下标
    this._ensureItems();
    const n = this._items.length;
    let best = 0, bestDist = Number.MAX_VALUE;
    const step = 360 / n;
    for (let i = 0; i < n; i++) {
      const a = (this.equalByArc ? (this._eqAnglesRad[i] || 0) * 180 / Math.PI : step * i) + this.angleOffsetDeg + this._baseAngle;
      const d = Math.abs(this._angleDistanceDeg(this.topAngleDeg, a));
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  // 生成等弧长角度表（速度优先，采样近似）
  private _rebuildEqualAngles(n: number, rx: number, ry: number) {
    if (this._eqAnglesRad.length === n && this._eqRx === rx && this._eqRy === ry) return;
    const samples = Math.max(360, n * 80);
    const xs: number[] = new Array(samples + 1);
    const ys: number[] = new Array(samples + 1);
    const ts: number[] = new Array(samples + 1);
    for (let s = 0; s <= samples; s++) {
      const t = (s / samples) * Math.PI * 2;
      ts[s] = t; xs[s] = Math.cos(t) * rx; ys[s] = Math.sin(t) * ry;
    }
    const cum: number[] = new Array(samples + 1);
    cum[0] = 0; let total = 0;
    for (let i = 1; i <= samples; i++) {
      const dx = xs[i] - xs[i-1]; const dy = ys[i] - ys[i-1];
      total += Math.hypot(dx, dy); cum[i] = total;
    }
    const stepLen = total / n;
    const res: number[] = new Array(n);
    for (let k = 0; k < n; k++) {
      const target = k * stepLen;
      // 线性查找 + 插值（n很小，性能足够）
      let idx = 0; while (idx < cum.length - 1 && cum[idx + 1] < target) idx++;
      const t1 = cum[idx], t2 = cum[idx + 1];
      const p = t2 > t1 ? (target - t1) / (t2 - t1) : 0;
      res[k] = ts[idx] + (ts[idx + 1] - ts[idx]) * p;
    }
    this._eqAnglesRad = res; this._eqRx = rx; this._eqRy = ry;
  }

  private _applyFocusState() {
    const focus = this._getIndexAtTop();
    this._focusIndex = focus;
    for (let i = 0; i < this._items.length; i++) {
      const n = this._items[i];
      const selectOn = n.getChildByName('selectOn');
      if (selectOn) selectOn.active = (i === focus);
      // 选中项内描边
      let stroke = n.getChildByName('InnerStroke');
      if (i === focus) {
        if (!stroke) {
          stroke = new Node('InnerStroke');
          n.addChild(stroke);
          const ui = stroke.addComponent(UITransform);
          const base = n.getComponent(UITransform);
          ui.setContentSize((base?.width || 100), (base?.height || 100));
          const g = stroke.addComponent(Graphics);
          g.lineWidth = 2; g.strokeColor = Color.WHITE; g.fillColor = new Color(0,0,0,0);
        }
        const g = stroke.getComponent(Graphics)!; g.clear();
        const ui = stroke.getComponent(UITransform)!;
        const w = ui.width, h = ui.height; const r = Math.min(w,h) * 0.14;
        g.roundRect(-w/2+1,-h/2+1,w-2,h-2,r); g.stroke();
        stroke.active = true;
      } else if (stroke) {
        stroke.active = false;
      }

      // 外边框可选
      if (this.enableOuterFrame) this._ensureOuterFrame(n);
    }
  }

  private _angleDistanceDeg(a: number, b: number): number {
    let d = a - b;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  private _ensureSelectionSlot(rx: number, ry: number) {
    // 顶部选择槽（固定位置，不随环动）
    if (!this._slot) {
      // 若编辑器里已存在（曾保存过），复用并去重
      const exists: Node[] = [];
      for (const ch of this.node.children) {
        if (ch.name === 'SelectionSlot') exists.push(ch);
      }
      if (exists.length > 0) {
        this._slot = exists[0];
        // 删除多余的（防止出现两个）
        for (let i = 1; i < exists.length; i++) {
          try { exists[i].removeFromParent(); exists[i].destroy(); } catch {}
        }
      } else {
        this._slot = new Node('SelectionSlot');
        this.node.addChild(this._slot);
      }
      if (!this._slot.getComponent(UITransform)) this._slot.addComponent(UITransform);
      if (!this._slot.getComponent(Graphics)) this._slot.addComponent(Graphics);
      // 呼吸动画（避免重复添加叠加）
      try { (this._slot as any)._tween && (this._slot as any)._tween.stop(); } catch {}
      this._slot.opacity = 255;
      const tw = tween(this._slot).repeatForever(
        tween().to(0.6, { opacity: 155 }).to(0.6, { opacity: 255 })
      );
      (this._slot as any)._tween = tw; tw.start();
    }
    const ui = this._slot.getComponent(UITransform)!;
    const first = this._items[0]?.getComponent(UITransform);
    const baseSize = Math.max(80, Math.min(first?.width || 100, first?.height || 100));
    const size = baseSize * this.focusScale + this.slotPadding * 2;
    ui.setContentSize(size, size);
    this._slot.setPosition(0, ry, 0);

    // 绘制 1px 内描边 + 8px 柔光外发
    const g = this._slot.getComponent(Graphics)!;
    g.clear();
    const w = ui.width, h = ui.height; const r = Math.min(w,h) * 0.16;
    // 外发光（用半透明粗描边代替）
    g.lineWidth = 6; g.strokeColor = new Color(255,255,255,66); g.roundRect(-w/2+3,-h/2+3,w-6,h-6,r); g.stroke();
    // 1px 内描边
    g.lineWidth = 1; g.strokeColor = new Color(255,255,255,255); g.roundRect(-w/2+0.5,-h/2+0.5,w-1,h-1,r); g.stroke();
  }

  // 为每个头像添加一圈通用外描边（线宽在屏幕上保持一致）
  private _ensureOuterFrame(item: Node) {
    let frame = item.getChildByName('OuterFrame');
    if (!frame) {
      frame = new Node('OuterFrame');
      item.addChild(frame);
      frame.addComponent(UITransform);
      frame.addComponent(Graphics);
    }
    const itemUI = item.getComponent(UITransform);
    const frameUI = frame.getComponent(UITransform)!;
    let g = frame.getComponent(Graphics);

    const w = (itemUI?.width || 100);
    const h = (itemUI?.height || 100);
    frameUI.setContentSize(w, h);

    // 让描边不受父节点缩放影响：反向缩放
    const ws = item.getWorldScale(CircleRingSelector._tempScale);
    const scaleAvg = Math.max(0.001, (Math.abs(ws.x) + Math.abs(ws.y)) * 0.5);
    const line = Math.max(1, this.frameBorderPx / scaleAvg);

    // WeChat 小游戏环境下，个别设备对 Graphics 的细描边渲染不稳定；
    // 提供 Sprite 4 边 fallback 方案，保证可见。
    const useSpriteFallback = (sys.platform === sys.Platform.WECHAT_GAME);
    if (useSpriteFallback) {
      // 准备 1x1 纯色 SpriteFrame（缓存）
      if (!CircleRingSelector._frameSF) {
        const img = new ImageAsset(new Uint8Array([0,0,0,255]));
        img.reset({ _data: new Uint8Array([this.frameColor.r, this.frameColor.g, this.frameColor.b, this.frameColor.a]), width:1, height:1 });
        const tex = new Texture2D(); tex.image = img; const sf = new SpriteFrame(); sf.texture = tex; CircleRingSelector._frameSF = sf;
      }
      // 移除 Graphics
      if (g) { frame.removeComponent(Graphics); g = null; }
      // 创建四条边
      const names = ['top','bottom','left','right'];
      for (const nm of names) {
        let e = frame.getChildByName(nm);
        if (!e) { e = new Node(nm); frame.addChild(e); e.addComponent(UITransform); e.addComponent(Sprite); }
        const eUI = e.getComponent(UITransform)!; const sp = e.getComponent(Sprite)!;
        sp.spriteFrame = CircleRingSelector._frameSF; sp.color = this.frameColor;
      }
      const innerW = w - 2; const innerH = h - 2;
      const top = frame.getChildByName('top')!, bottom = frame.getChildByName('bottom')!;
      const left = frame.getChildByName('left')!, right = frame.getChildByName('right')!;
      top.getComponent(UITransform)!.setContentSize(innerW, line); top.setPosition(0, innerH/2, 0);
      bottom.getComponent(UITransform)!.setContentSize(innerW, line); bottom.setPosition(0, -innerH/2, 0);
      left.getComponent(UITransform)!.setContentSize(line, innerH); left.setPosition(-innerW/2, 0, 0);
      right.getComponent(UITransform)!.setContentSize(line, innerH); right.setPosition(innerW/2, 0, 0);
    } else {
      // 使用 Graphics 画描边
      if (!g) g = frame.addComponent(Graphics);
      g.clear();
      const r = Math.min(w, h) * 0.12;
      g.lineWidth = line;
      g.strokeColor = this.frameColor;
      g.fillColor = new Color(0,0,0,0);
      g.roundRect(-w/2 + 1, -h/2 + 1, w - 2, h - 2, r);
      g.stroke();
    }
    // 确保边框渲染在最上层
    try { frame.setSiblingIndex(999); } catch {}
  }
}
