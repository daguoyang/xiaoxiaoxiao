/**
 * Paper-Note Chip 开关组件
 * 用于音效/音乐等开关控制
 */

import { _decorator, Component, Sprite, Label, Node, Color, Button } from 'cc';
import { PaperColors, PaperSizes } from './PaperNoteDesignSystem';

const { ccclass, property, executeInEditMode } = _decorator;

export enum ChipState {
    ON = 'on',
    OFF = 'off'
}

@ccclass('PaperChipToggle')
@executeInEditMode(true)
export class PaperChipToggle extends Component {
    @property(Sprite)
    background: Sprite | null = null;  // 背景 Sprite (btn_outline_9)

    @property(Sprite)
    icon: Sprite | null = null;  // 左侧图标

    @property(Label)
    stateLabel: Label | null = null;  // 状态文字（"开"/"关"）

    @property({ type: ChipState })
    private _state: ChipState = ChipState.OFF;

    @property({
        type: ChipState,
        displayName: '当前状态',
        tooltip: '开关的当前状态'
    })
    get state(): ChipState {
        return this._state;
    }
    set state(value: ChipState) {
        this._state = value;
        this._updateVisual();
    }

    private _onToggleCallback: ((newState: ChipState) => void) | null = null;

    onLoad() {
        // 绑定点击事件
        const button = this.node.getComponent(Button);
        if (!button) {
            const btn = this.node.addComponent(Button);
            btn.transition = Button.Transition.SCALE;
            btn.duration = 0.1;
            btn.zoomScale = 0.95;
        }

        this.node.on(Node.EventType.TOUCH_END, this.onToggle, this);

        // 初始化视觉状态
        this._updateVisual();
    }

    onDestroy() {
        this.node.off(Node.EventType.TOUCH_END, this.onToggle, this);
    }

    /**
     * 设置切换回调
     */
    setToggleCallback(callback: (newState: ChipState) => void) {
        this._onToggleCallback = callback;
    }

    /**
     * 切换状态
     */
    onToggle() {
        this.state = this.state === ChipState.ON ? ChipState.OFF : ChipState.ON;

        if (this._onToggleCallback) {
            this._onToggleCallback(this.state);
        }
    }

    /**
     * 设置状态（不触发回调）
     */
    setState(newState: ChipState, silent: boolean = false) {
        this._state = newState;
        this._updateVisual();

        if (!silent && this._onToggleCallback) {
            this._onToggleCallback(this._state);
        }
    }

    /**
     * 更新视觉状态
     */
    private _updateVisual() {
        if (!this.background) {
            console.warn('[PaperChipToggle] background sprite is null');
            return;
        }

        const isOn = this._state === ChipState.ON;

        // 设置背景颜色
        this.background.color = isOn ? PaperColors.CHIP_ON_BG : PaperColors.CHIP_OFF_BG;

        // 设置描边颜色（通过 grayscale 模拟，或使用自定义 shader）
        // 注意：Cocos Creator Sprite 没有直接的描边颜色属性
        // 这里我们通过修改整体颜色来模拟
        // 更准确的方式是使用两个 Sprite 或自定义 shader

        // 更新文字
        if (this.stateLabel) {
            this.stateLabel.string = isOn ? '开' : '关';
            this.stateLabel.color = isOn ? PaperColors.OK_GREEN : PaperColors.TEXT_SUB;
        }

        console.log(`[PaperChipToggle] State updated to: ${this._state}`);
    }
}
