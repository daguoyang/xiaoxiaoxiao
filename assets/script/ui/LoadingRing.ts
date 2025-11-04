/**
 * 圆环加载进度组件
 * 用于加载场景，根据进度值（0-1）绘制圆环
 */

import { _decorator, Component, Graphics, Color, math, Sprite, UITransform, Node } from 'cc';
const { ccclass, property, executeInEditMode } = _decorator;

@ccclass('LoadingRing')
@executeInEditMode(true)  // 编辑器内也可见
export class LoadingRing extends Component {
    @property(Graphics)
    ringBg!: Graphics; // 灰色底环

    @property(Graphics)
    ringFg!: Graphics; // 彩色进度环

    @property(Graphics)
    ringBorder!: Graphics; // 描边圆环（可选）

    @property(Sprite)
    overlay: Sprite | null = null; // 材质覆盖层（可选，用于 Jelly 效果）

    @property
    radius: number = 80;  // 外圈半径

    @property
    thickness: number = 20;  // 环厚度（线宽）

    @property
    segments: number = 60;  // 总段数（用于平滑效果）

    @property
    dotRadius: number = 6;  // 圆点半径

    // 描边配置
    @property
    enableBorder: boolean = true;  // 是否启用描边

    @property
    borderWidth: number = 3;  // 描边宽度

    @property(Color)
    borderColor: Color = new Color(0xFF, 0xD7, 0x00, 255); // 描边颜色 #FFD700 金色

    // 颜色配置
    @property(Color)
    colorProgress: Color = new Color(0x00, 0xE0, 0xB8, 255); // 进度色 #00E0B8 薄荷青

    @property(Color)
    colorBg: Color = new Color(0xC9, 0xD4, 0xE0, 200); // 背景色 #C9D4E0 灰色半透明

    private _progress: number = 0; // 当前进度 0-1
    private _dirty: boolean = true; // 是否需要重绘

    onLoad() {
        console.log('[LoadingRing] onLoad, radius=' + this.radius + ', thickness=' + this.thickness);
        console.log('[LoadingRing] onLoad: ringBg=' + !!this.ringBg + ', ringFg=' + !!this.ringFg);
        // 不在 onLoad 中绘制，等待外部设置 ringBg/ringFg 后再调用 setProgress
        // this.setProgress(0);
    }

    onEnable() {
        console.log('[LoadingRing] onEnable - marking dirty');
        this._dirty = true;
        this._apply();
    }

    lateUpdate(_dt: number) {
        if (this._dirty) {
            console.log('[LoadingRing] lateUpdate - applying dirty changes');
            this._apply();
            this._dirty = false;
        }
    }

    /**
     * 应用更改（用于编辑器模式下的自动刷新）
     */
    private _apply() {
        if (this.ringBg && this.ringFg) {
            console.log('[LoadingRing] _apply called, redrawing...');
            this._drawAll();
            this._updateOverlay();
        } else {
            console.log('[LoadingRing] _apply skipped, Graphics not ready');
        }
    }

    /**
     * 更新材质覆盖层位置和大小
     */
    private _updateOverlay() {
        if (!this.overlay) {
            return;
        }

        const overlayNode = this.overlay.node;
        if (!overlayNode) {
            return;
        }

        // 设置覆盖层尺寸为圆环外径
        const diameter = (this.radius + this.thickness / 2) * 2;
        const overlayUI = overlayNode.getComponent(UITransform);
        if (overlayUI) {
            overlayUI.setContentSize(diameter, diameter);
            overlayUI.setAnchorPoint(0.5, 0.5);
        }

        // 居中对齐
        overlayNode.setPosition(0, 0, 0);

        console.log('[LoadingRing] Overlay updated: size=' + diameter);
    }

    /**
     * 设置进度（0-1）
     */
    setProgress(progress: number) {
        this._progress = math.clamp(progress, 0, 1);
        console.log('[LoadingRing] setProgress:', (this._progress * 100).toFixed(1) + '%');
        this._drawAll();
        this._updateOverlay();
    }

    private _drawAll() {
        this._drawBg();
        this._drawFg();
        this._drawBorder();
    }

    /**
     * 绘制灰色背景环
     */
    private _drawBg() {
        const g = this.ringBg;
        if (!g) {
            console.warn('[LoadingRing] ringBg Graphics is null, skipping draw');
            return;
        }

        console.log('[LoadingRing] Drawing background ring (solid arc)...');
        g.clear();
        g.lineWidth = this.thickness;
        g.strokeColor = this.colorBg;

        // 绘制完整的圆环（360度）
        const startAngle = -90 * Math.PI / 180; // 12点方向
        const endAngle = 270 * Math.PI / 180;   // 回到12点（360度）

        g.circle(0, 0, this.radius);
        g.stroke();

        console.log('[LoadingRing] Background ring drawn: solid circle at radius=' + this.radius + ', thickness=' + this.thickness);
    }

    /**
     * 绘制彩色进度环
     */
    private _drawFg() {
        const g = this.ringFg;
        if (!g) {
            console.warn('[LoadingRing] ringFg Graphics is null, skipping draw');
            return;
        }

        console.log('[LoadingRing] Drawing foreground arc, progress=' + (this._progress * 100).toFixed(1) + '%');
        g.clear();

        if (this._progress <= 0) {
            console.log('[LoadingRing] Progress is 0, skipping foreground draw');
            return;
        }

        g.lineWidth = this.thickness;
        g.strokeColor = this.colorProgress;
        console.log('[LoadingRing] foreground strokeColor set to:', this.colorProgress.toHEX());

        // 计算进度对应的角度
        const startAngle = -90 * Math.PI / 180; // 12点方向（-90度）
        const progressAngle = this._progress * 360; // 进度角度（0-360度）
        const endAngle = (-90 + progressAngle) * Math.PI / 180;

        console.log('[LoadingRing] Drawing arc from -90° to ' + (-90 + progressAngle) + '° (progress: ' + progressAngle + '°)');

        // 绘制圆弧
        g.arc(0, 0, this.radius, startAngle, endAngle, false);
        g.stroke();

        console.log('[LoadingRing] Foreground arc drawn: ' + progressAngle.toFixed(1) + '° at radius=' + this.radius);
    }

    /**
     * 绘制描边圆环
     */
    private _drawBorder() {
        if (!this.enableBorder) {
            return;
        }

        const g = this.ringBorder;
        if (!g) {
            console.warn('[LoadingRing] ringBorder Graphics is null, skipping border');
            return;
        }

        console.log('[LoadingRing] Drawing border ring...');
        g.clear();

        // 绘制外圈描边
        g.lineWidth = this.borderWidth;
        g.strokeColor = this.borderColor;

        const outerRadius = this.radius + this.thickness / 2 + this.borderWidth / 2;
        g.circle(0, 0, outerRadius);
        g.stroke();

        // 绘制内圈描边
        const innerRadius = this.radius - this.thickness / 2 - this.borderWidth / 2;
        g.circle(0, 0, innerRadius);
        g.stroke();

        console.log('[LoadingRing] Border ring drawn: outer=' + outerRadius + ', inner=' + innerRadius + ', width=' + this.borderWidth);
    }
}
