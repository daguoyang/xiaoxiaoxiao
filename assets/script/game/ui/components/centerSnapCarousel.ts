import { _decorator, Component, Node, ScrollView, UITransform, Vec2, Vec3, tween, view } from 'cc';
const { ccclass, property, executeInEditMode } = _decorator;

@ccclass('CenterSnapCarousel')
@executeInEditMode(true)
export class CenterSnapCarousel extends Component {
  @property({ tooltip: '目标 ScrollView（横向）' })
  scrollView: ScrollView = null as any;

  @property({ tooltip: '焦点项放大倍率' })
  focusScale: number = 1.0;

  @property({ tooltip: '非焦点项缩放' })
  sideScale: number = 0.85;

  @property({ tooltip: '滚动结束自动吸附时长（秒）' })
  snapDuration: number = 0.22;

  @property({ tooltip: '焦点影响范围（相对视口宽度比例）' })
  focusRangeRatio: number = 0.5; // 0.5 * viewWidth

  @property({ tooltip: '启用缩放高亮' })
  enableScaling: boolean = true;

  @property({ tooltip: '启用滚动结束吸附' })
  enableSnap: boolean = true;

  private _content: Node = null as any;
  private _view: Node = null as any;
  private _viewUI: UITransform = null as any;
  private _contentUI: UITransform = null as any;
  private _dragging = false;

  onLoad() {
    if (!this.scrollView) {
      this.scrollView = this.getComponent(ScrollView)!;
    }
    if (!this.scrollView) return;
    this._content = this.scrollView.content;
    this._view = this._content?.parent || null;
    this._viewUI = this._view?.getComponent(UITransform) || null;
    this._contentUI = this._content?.getComponent(UITransform) || null;

    if (!this._content || !this._viewUI || !this._contentUI) return;

    this.scrollView.node.on('scrolling', this.onScrolling, this);
    this.scrollView.node.on('scroll-ended', this.onScrollEnded, this);
  }

  onEnable() {
    // 初始刷新一次状态
    this.refreshScales();
  }

  onDestroy() {
    // 在销毁顺序中，ScrollView 组件可能已率先被销毁，
    // 其 node 字段会被置空，直接调用会出现 “Cannot read property 'off' of null”。
    const svNode = (this.scrollView && (this.scrollView as any).node) ? this.scrollView.node : null;
    if (svNode) {
      svNode.off('scrolling', this.onScrolling, this);
      svNode.off('scroll-ended', this.onScrollEnded, this);
      svNode.off('touch-up', this.onScrollEnded, this);
      svNode.off('touch-cancel', this.onScrollEnded, this);
    }
    this._content = null as any;
    this._view = null as any;
    this._viewUI = null as any;
    this._contentUI = null as any;
    this.scrollView = null as any;
  }

  private onScrolling() {
    this._dragging = true;
    if (this.enableScaling) this.refreshScales();
  }

  private onScrollEnded() {
    if (!this._content || !this._viewUI) return;
    this._dragging = false;
    if (this.enableSnap) {
      const targetChild = this.getClosestChildToCenter();
      if (targetChild) this.snapToChild(targetChild);
    } else if (this.enableScaling) {
      this.refreshScales();
    }
  }

  private getViewCenterWorldX(): number {
    const world = this._view!.worldPosition;
    return world.x;
  }

  private getChildCenterWorldX(child: Node): number {
    return child.worldPosition.x;
  }

  private getClosestChildToCenter(): Node | null {
    const centerX = this.getViewCenterWorldX();
    let minDist = Number.MAX_VALUE;
    let closest: Node | null = null;
    for (const ch of this._content!.children) {
      const cx = this.getChildCenterWorldX(ch);
      const d = Math.abs(cx - centerX);
      if (d < minDist) { minDist = d; closest = ch; }
    }
    return closest;
  }

  private snapToChild(child: Node) {
    // 使用内容坐标计算目标 offset，避免世界坐标误差
    const viewWidth = this._viewUI!.width;
    const contentWidth = this._contentUI!.width;
    if (contentWidth <= viewWidth) {
      // 无需滚动
      this.scrollView.scrollToOffset(new Vec2(0, 0), this.snapDuration);
      if (this.enableScaling) this.refreshScales();
      return;
    }

    // 子节点中心在 content 空间的位置（以content中心为原点）
    const childCenterX = child.position.x; // content 空间
    // 子中心到 content 左侧的距离
    const childCenterFromLeft = contentWidth * 0.5 + childCenterX;
    // 目标左侧应对准的位置：让子中心位于视口中心
    let targetLeft = childCenterFromLeft - viewWidth * 0.5;
    // clamp 到滚动范围
    const maxOffset = contentWidth - viewWidth;
    targetLeft = Math.max(0, Math.min(maxOffset, targetLeft));

    const current = this.scrollView.getScrollOffset();
    const target = new Vec2(targetLeft, current.y);
    this.scrollView.scrollToOffset(target, this.snapDuration);
    // 结束后刷新缩放
    if (this.enableScaling) this.scheduleOnce(() => this.refreshScales(), this.snapDuration);
  }

  private refreshScales() {
    if (!this._content || !this._viewUI) return;
    const centerX = this.getViewCenterWorldX();
    const range = (this._viewUI.width || view.getViewportRect().width) * this.focusRangeRatio;
    const focus = Math.max(this.focusScale, 0.01);
    const side = Math.max(Math.min(this.sideScale, focus), 0.01);

    for (const ch of this._content.children) {
      const cx = this.getChildCenterWorldX(ch);
      const dist = Math.abs(cx - centerX);
      const t = Math.min(1, dist / Math.max(1, range));
      const s = side + (focus - side) * (1 - t);
      ch.setScale(s, s, 1);
    }
  }
}
