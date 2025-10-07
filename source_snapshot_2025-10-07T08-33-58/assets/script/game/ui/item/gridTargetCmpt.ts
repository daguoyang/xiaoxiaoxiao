/**
 * 星光消除游戏 - 网格目标拖拽组件
 * 负责处理游戏网格的拖拽交互和目标指示功能
 */

import { _decorator, Component, Node, Vec3, Vec2, UITransform, tween, Tween } from 'cc';
import { EventName } from '../../../definitions/eventName';
import { App } from '../../../core/app';
const { ccclass, property } = _decorator;

/** 星光消除网格拖拽状态枚举 */
export enum StarlightDragState {
    IDLE = 0,
    DRAGGING = 1,
    SNAPPING = 2
}

@ccclass('StarlightGridTargetComponent')
export class gridTargetCmpt extends Component {
    /** 组件初始位置 */
    private _initialPosition: Vec3 = Vec3.ZERO;

    /** 当前拖拽状态 */
    private _dragState: StarlightDragState = StarlightDragState.IDLE;

    /** 拖拽偏移值 - 星光消除特有 */
    private readonly DRAG_OFFSET_Y: number = 200;

    /** 吸附范围阈值 */
    private readonly SNAP_THRESHOLD: number = 35;

    /** 缩放参数 */
    private readonly NORMAL_SCALE: Vec3 = new Vec3(0.6, 0.6, 0.6);
    private readonly DRAG_SCALE: Vec3 = Vec3.ONE;

    /** 星光消除拖拽交互状态标记 */
    private _starlightDragActive: boolean = false;

    /** 星光消除原始坐标记录 */
    private _starlightOriginPosition: Vec3 = Vec3.ZERO;

    onLoad() {
        this._initializeStarlightEvents();
    }

    onDestroy() {
        App.event.offAll(this);
    }

    /** 初始化星光消除事件系统 */
    private _initializeStarlightEvents(): void {
        App.event.on(EventName.Game.TouchStart, this.handleStarlightTouchStart, this);
        App.event.on(EventName.Game.TouchMove, this.handleStarlightTouchMove, this);
        App.event.on(EventName.Game.TouchEnd, this.handleStarlightTouchEnd, this);
    }

    /** 星光消除触摸开始处理 */
    handleStarlightTouchStart(touchPoint: Vec2) {
        if (this._starlightDragActive) return;

        const worldPos = this.node.parent.getComponent(UITransform)
            .convertToNodeSpaceAR(new Vec3(touchPoint.x, touchPoint.y, 1));
        this._starlightOriginPosition = this.node.getPosition();

        const transform = this.node.getComponent(UITransform);
        const isWithinBounds = this._checkStarlightBounds(worldPos, transform);

        if (isWithinBounds) {
            this._activateStarlightDrag(worldPos);
        }
    }

    /** 检查星光消除拖拽边界 */
    private _checkStarlightBounds(position: Vec3, transform: UITransform): boolean {
        const deltaX = Math.abs(position.x - this._starlightOriginPosition.x);
        const deltaY = Math.abs(position.y - this._starlightOriginPosition.y);
        return deltaX <= transform.width / 2 && deltaY <= transform.height / 2;
    }

    /** 激活星光消除拖拽模式 */
    private _activateStarlightDrag(position: Vec3): void {
        App.audio.play('ui_touch_feedback');
        this._starlightDragActive = true;
        this._dragState = StarlightDragState.DRAGGING;

        position.y += this.DRAG_OFFSET_Y;
        this.node.setPosition(position);
        this.node.setScale(this.DRAG_SCALE);
    }

    /** 星光消除触摸移动处理 */
    handleStarlightTouchMove(touchPoint: Vec2) {
        if (!this._starlightDragActive) return;

        const worldPos = this.node.parent.getComponent(UITransform)
            .convertToNodeSpaceAR(new Vec3(touchPoint.x, touchPoint.y, 1));
        worldPos.y += this.DRAG_OFFSET_Y;
        this.node.setPosition(worldPos);
    }

    /** 星光消除触摸结束处理 */
    handleStarlightTouchEnd(touchPoint: Vec2) {
        if (!this._starlightDragActive) return;

        App.event.emit(EventName.Game.GuildEvent,
            new Vec3(touchPoint.x, touchPoint.y + 100, 1));

        this._processStarlightSnap();
        this._starlightDragActive = false;
        this._dragState = StarlightDragState.IDLE;
    }

    /** 处理星光消除吸附逻辑 */
    private _processStarlightSnap(): void {
        const currentPos = this.node.position;
        const isInSnapRange = Math.abs(currentPos.x) < this.SNAP_THRESHOLD &&
                             Math.abs(currentPos.y) < this.SNAP_THRESHOLD;

        if (isInSnapRange) {
            this._dragState = StarlightDragState.SNAPPING;
            this._executeStarlightSnap();
        } else {
            this._resetStarlightPosition();
        }
    }

    /** 执行星光消除吸附 */
    private _executeStarlightSnap(): void {
        tween(this.node)
            .to(0.2, { position: Vec3.ZERO, scale: this.NORMAL_SCALE })
            .call(() => {
                this._dragState = StarlightDragState.IDLE;
            })
            .start();
    }

    /** 重置星光消除位置 */
    private _resetStarlightPosition(): void {
        tween(this.node)
            .to(0.3, {
                position: this._starlightOriginPosition,
                scale: this.NORMAL_SCALE
            })
            .call(() => {
                this._dragState = StarlightDragState.IDLE;
            })
            .start();
    }
}


