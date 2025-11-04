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
    radius: number = 58;

    @property
    thickness: number = 12;

    @property
    gapDeg: number = 2;

    // 颜色配置
    @property(Color)
    colorRemainA: Color = new Color(0x28, 0xD0, 0x7F, 255); // 正常-起点 #28D07F

    @property(Color)
    colorRemainB: Color = new Color(0x14, 0xB3, 0xCC, 255); // 正常-终点 #14B3CC

    @property(Color)
    colorWarn: Color = new Color(0xFF, 0xC4, 0x4D, 255); // 25% #FFC44D

    @property(Color)
    colorDanger: Color = new Color(0xFF, 0x6A, 0x5E, 255); // 10% #FF6A5E

    @property(Color)
    colorBg: Color = new Color(0xBF, 0xC6, 0xD6, 217); // 灰底 85% opacity

    private _max = 20;
    private _used = 0;
    private _lastThreshold = 0; // 0=normal, 1=warn(25%), 2=danger(10%)

    // ---------------- public API ----------------

    /**
     * 初始化环形进度条
     * @param maxSteps 最大步数
     */
    setup(maxSteps: number) {
        this._max = Math.max(1, Math.round(maxSteps));
        this._used = 0;
        this._lastThreshold = 0;
        this._drawAll(false);
    }

    /**
     * 设置已使用的步数
     * @param usedSteps 已用步数（0..max）
     * @param animate 是否播放动画
     */
    setUsed(usedSteps: number, animate = true) {
        const prev = this._used;
        this._used = math.clamp(Math.round(usedSteps), 0, this._max);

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
     * 绘制灰色底段
     */
    private _drawBg() {
        const g = this.ringBg;
        g.clear();
        g.lineWidth = this.thickness;
        g.lineCap = Graphics.LineCap.ROUND;
        g.strokeColor = this.colorBg;

        const seg = 360 / this._max;
        for (let i = 0; i < this._max; i++) {
            const a0 = (seg * i + this.gapDeg / 2) * Math.PI / 180;
            const a1 = (seg * (i + 1) - this.gapDeg / 2) * Math.PI / 180;
            g.arc(0, 0, this.radius, a0, a1, false);
            g.stroke();
        }
    }

    /**
     * 绘制彩色剩余段
     */
    private _drawFg(animate: boolean) {
        const remain = this._max - this._used;
        const g = this.ringFg;
        g.clear();
        g.lineWidth = this.thickness;
        g.lineCap = Graphics.LineCap.ROUND;

        // 阈值色选择
        let colA = this.colorRemainA;
        let colB = this.colorRemainB;
        const ratio = remain / this._max;

        if (ratio <= 0.10) {
            colA = this.colorDanger;
            colB = this.colorDanger;
        } else if (ratio <= 0.25) {
            colA = this.colorWarn;
            colB = this.colorWarn;
        }

        const seg = 360 / this._max;
        for (let i = 0; i < remain; i++) {
            const a0 = (seg * i + this.gapDeg / 2) * Math.PI / 180;
            const a1 = (seg * (i + 1) - this.gapDeg / 2) * Math.PI / 180;

            // 简易"渐变"效果：段内前半用 A，后半用 B
            const mid = (a0 + a1) / 2;

            g.strokeColor = colA;
            g.arc(0, 0, this.radius, a0, mid, false);
            g.stroke();

            g.strokeColor = colB;
            g.arc(0, 0, this.radius, mid, a1, false);
            g.stroke();
        }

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
