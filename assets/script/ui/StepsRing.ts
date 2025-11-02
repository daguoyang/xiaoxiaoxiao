/**
 * 环形步数进度条组件
 * 基于 cc.Graphics 绘制分段圆环，显示剩余步数
 */

import { _decorator, Component, Graphics, Color, tween, Node, math } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('StepsRing')
export class StepsRing extends Component {
    @property(Graphics)
    ringBg!: Graphics; // 灰色底段

    @property(Graphics)
    ringFg!: Graphics; // 彩色剩余段

    @property
    radius: number = 70;  // 外圈半径（适配 160x160 的容器）

    @property
    segmentWidth: number = 12;  // 段宽度（弧长方向，暂未使用）

    @property
    segmentThickness: number = 8;  // 段厚度（径向）

    @property
    maxDisplaySegments: number = 24;  // 最多显示24个段

    // 颜色配置（新方案）
    @property(Color)
    colorActive: Color = new Color(0x00, 0xE0, 0xB8, 255); // 剩余点 #00E0B8 薄荷青

    @property(Color)
    colorSpent: Color = new Color(0xC9, 0xD4, 0xE0, 255); // 已用点 #C9D4E0 冷灰

    private _max = 20;
    private _used = 0;
    private _lastThreshold = 0; // 0=normal, 1=warn(25%), 2=danger(10%)

    // ---------------- public API ----------------

    /**
     * 初始化环形进度条
     * @param maxSteps 最大步数
     */
    setup(maxSteps: number) {
        console.log(`[StepsRing] setup called with maxSteps=${maxSteps}`);

        this._max = Math.max(1, Math.round(maxSteps));
        this._used = 0;
        this._lastThreshold = 0;

        console.log(`[StepsRing] Config: radius=${this.radius}, segThickness=${this.segmentThickness}, maxSegs=${this.maxDisplaySegments}, maxSteps=${this._max}`);
        console.log(`[StepsRing] Colors: active=${this.colorActive.toHEX()}, spent=${this.colorSpent.toHEX()}`);
        console.log(`[StepsRing] ringBg=${!!this.ringBg}, ringFg=${!!this.ringFg}`);

        this._drawAll(false);
        console.log(`[StepsRing] setup complete`);
    }

    /**
     * 设置已使用的步数
     * @param usedSteps 已用步数（0..max）
     * @param animate 是否播放动画
     */
    setUsed(usedSteps: number, animate = true) {
        console.log(`[StepsRing] setUsed called: usedSteps=${usedSteps}, animate=${animate}`);
        const prev = this._used;
        this._used = math.clamp(Math.round(usedSteps), 0, this._max);
        console.log(`[StepsRing] prev=${prev}, new=${this._used}, max=${this._max}`);

        if (this._used !== prev) {
            // 检查是否触达阈值
            const remain = this._max - this._used;
            const ratio = remain / this._max;
            let newThreshold = 0;
            if (ratio <= 0.10) newThreshold = 2; // danger
            else if (ratio <= 0.25) newThreshold = 1; // warn

            // 触达新阈值时播放脉冲动画
            const crossedThreshold = newThreshold > this._lastThreshold;
            this._lastThreshold = newThreshold;

            this._drawFg(animate);

            if (crossedThreshold && animate) {
                this._playPulseAnimation();
            }
        }
    }

    // ---------------- draw helpers ----------------

    private _drawAll(animate: boolean) {
        this._drawBg();
        this._drawFg(animate);
    }

    /**
     * 绘制已用步数（灰色环形段）
     */
    private _drawBg() {
        const g = this.ringBg;
        if (!g) {
            console.error('[StepsRing] ringBg Graphics is null!');
            return;
        }

        g.clear();
        g.fillColor = this.colorSpent;  // 冷灰色

        const displaySegs = Math.min(this._max, this.maxDisplaySegments);
        const angleStep = 360 / displaySegs;
        const startAngle = -90; // 12点方向起始
        const gapAngle = 4; // 段之间的间隙（度）

        console.log(`[StepsRing] Drawing ${displaySegs} spent segments (max=${this._max})`);

        // 所有段都画成灰色（背景层）
        for (let i = 0; i < displaySegs; i++) {
            const angle = startAngle + angleStep * i + gapAngle / 2;
            this._drawSegment(g, angle, angleStep - gapAngle, this.colorSpent);
        }
        console.log(`[StepsRing] Background drawn with ${displaySegs} gray segments`);
    }

    /**
     * 绘制剩余步数（彩色环形段）
     */
    private _drawFg(animate: boolean) {
        const remain = this._max - this._used;
        console.log(`[StepsRing] _drawFg: used=${this._used}, max=${this._max}, remain=${remain}`);

        const g = this.ringFg;
        if (!g) {
            console.error('[StepsRing] ringFg Graphics is null!');
            return;
        }

        g.clear();

        if (remain <= 0) {
            console.log('[StepsRing] No remaining steps, skipping foreground');
            return;
        }

        const displaySegs = Math.min(this._max, this.maxDisplaySegments);
        const angleStep = 360 / displaySegs;
        const startAngle = -90; // 12点方向起始
        const gapAngle = 4; // 段之间的间隙（度）

        // 计算需要绘制多少个彩色段
        const remainingSegs = Math.ceil((remain / this._max) * displaySegs);

        console.log(`[StepsRing] Drawing ${remainingSegs} active segments (${remain}/${this._max} steps)`);

        // 从12点开始顺时针绘制剩余的彩色段
        for (let i = 0; i < remainingSegs; i++) {
            const angle = startAngle + angleStep * i + gapAngle / 2;
            this._drawSegment(g, angle, angleStep - gapAngle, this.colorActive);
        }

        console.log(`[StepsRing] ✅ Foreground drawn: ${remainingSegs} active segments`);

        // 每次减步数的缩放动画
        if (animate) {
            const n: Node = this.node;
            n.setScale(1.1, 1.1, 1);
            tween(n)
                .to(0.12, { scale: new math.Vec3(1, 1, 1) }, { easing: 'quadOut' })
                .start();
        }
    }

    /**
     * 绘制单个环形段（用多个小圆点密集排列模拟实心段）
     */
    private _drawSegment(g: Graphics, startAngleDeg: number, spanDeg: number, color: Color) {
        g.fillColor = color;

        // 用多个小圆点填充这个段
        const dotRadius = this.segmentThickness / 2;
        const numDots = Math.max(3, Math.ceil(spanDeg / 2));  // 每段至少3个点

        for (let i = 0; i < numDots; i++) {
            const angle = (startAngleDeg + (spanDeg * i) / (numDots - 1)) * Math.PI / 180;
            const x = this.radius * Math.cos(angle);
            const y = this.radius * Math.sin(angle);

            g.circle(x, y, dotRadius);
            g.fill();
        }
    }

    /**
     * 触达阈值时的脉冲动画
     */
    private _playPulseAnimation() {
        const n: Node = this.node;
        tween(n)
            .to(0.2, { scale: new math.Vec3(1.08, 1.08, 1) }, { easing: 'sineOut' })
            .to(0.2, { scale: new math.Vec3(1, 1, 1) }, { easing: 'sineIn' })
            .start();
    }
}
