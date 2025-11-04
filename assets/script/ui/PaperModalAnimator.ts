/**
 * Paper-Note 弹窗动画组件
 * 提供统一的入场动画
 */

import { _decorator, Component, Node, tween, Vec3, UIOpacity } from 'cc';
import { PaperAnimations } from './PaperNoteDesignSystem';

const { ccclass, property } = _decorator;

@ccclass('PaperModalAnimator')
export class PaperModalAnimator extends Component {
    @property({
        displayName: '自动播放',
        tooltip: '节点激活时自动播放入场动画'
    })
    autoPlay: boolean = true;

    @property({
        displayName: '动画时长',
        tooltip: '入场动画时长（秒）'
    })
    duration: number = PaperAnimations.MODAL_ENTER_DURATION;

    @property({
        displayName: 'Y 轴偏移',
        tooltip: '入场动画 Y 轴偏移量'
    })
    offsetY: number = PaperAnimations.MODAL_ENTER_OFFSET_Y;

    private _originalPosition: Vec3 = new Vec3();
    private _uiOpacity: UIOpacity | null = null;

    onEnable() {
        if (this.autoPlay) {
            this.playEnterAnimation();
        }
    }

    /**
     * 播放入场动画
     */
    playEnterAnimation() {
        // 保存原始位置
        this._originalPosition = this.node.position.clone();

        // 获取或添加 UIOpacity 组件
        this._uiOpacity = this.node.getComponent(UIOpacity);
        if (!this._uiOpacity) {
            this._uiOpacity = this.node.addComponent(UIOpacity);
        }

        // 设置初始状态
        const startPos = new Vec3(
            this._originalPosition.x,
            this._originalPosition.y + this.offsetY,
            this._originalPosition.z
        );
        this.node.setPosition(startPos);
        this._uiOpacity.opacity = PaperAnimations.MODAL_ENTER_FROM_ALPHA;

        // 播放动画
        tween(this.node)
            .to(this.duration, {
                position: this._originalPosition
            }, {
                easing: 'cubicOut'
            })
            .start();

        tween(this._uiOpacity)
            .to(this.duration, {
                opacity: PaperAnimations.MODAL_ENTER_TO_ALPHA * 255  // UIOpacity 使用 0-255
            }, {
                easing: 'cubicOut'
            })
            .start();

        console.log('[PaperModalAnimator] Enter animation played');
    }

    /**
     * 播放退出动画
     */
    playExitAnimation(callback?: () => void) {
        if (!this._uiOpacity) {
            this._uiOpacity = this.node.getComponent(UIOpacity);
        }

        const endPos = new Vec3(
            this._originalPosition.x,
            this._originalPosition.y + this.offsetY,
            this._originalPosition.z
        );

        tween(this.node)
            .to(this.duration, {
                position: endPos
            }, {
                easing: 'cubicIn'
            })
            .call(() => {
                if (callback) callback();
            })
            .start();

        if (this._uiOpacity) {
            tween(this._uiOpacity)
                .to(this.duration, {
                    opacity: 0
                }, {
                    easing: 'cubicIn'
                })
                .start();
        }

        console.log('[PaperModalAnimator] Exit animation played');
    }
}
