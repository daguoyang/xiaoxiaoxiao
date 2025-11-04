/**
 * Paper-Note 按钮组件
 * 自动应用 Paper-Note 风格样式
 */

import { _decorator, Component, Button, Sprite, Label, Color, SpriteFrame } from 'cc';
import { PaperColors, PaperSizes, PaperAssets } from './PaperNoteDesignSystem';

const { ccclass, property, executeInEditMode } = _decorator;

export enum PaperButtonType {
    PRIMARY = 'primary',      // 主按钮（浅绿填充）
    SECONDARY = 'secondary',  // 次按钮（透明填充）
    CLOSE = 'close'           // 关闭按钮（深灰圆形）
}

@ccclass('PaperButton')
@executeInEditMode(true)
export class PaperButton extends Component {
    @property(Sprite)
    background: Sprite | null = null;  // 按钮背景 Sprite

    @property(Label)
    label: Label | null = null;  // 按钮文字 Label

    @property({ type: PaperButtonType })
    private _buttonType: PaperButtonType = PaperButtonType.PRIMARY;

    @property({
        type: PaperButtonType,
        displayName: '按钮类型',
        tooltip: '主按钮、次按钮或关闭按钮'
    })
    get buttonType(): PaperButtonType {
        return this._buttonType;
    }
    set buttonType(value: PaperButtonType) {
        this._buttonType = value;
        this._applyStyle();
    }

    @property({
        displayName: '按钮文字',
        tooltip: '按钮上显示的文字'
    })
    private _text: string = '按钮';

    @property({
        displayName: '按钮文字'
    })
    get text(): string {
        return this._text;
    }
    set text(value: string) {
        this._text = value;
        if (this.label) {
            this.label.string = value;
        }
    }

    onLoad() {
        // 确保有 Button 组件
        let button = this.node.getComponent(Button);
        if (!button) {
            button = this.node.addComponent(Button);
            button.transition = Button.Transition.SCALE;
            button.duration = 0.1;
            button.zoomScale = 0.95;
        }

        // 如果没有绑定，尝试自动查找
        if (!this.background) {
            this.background = this.node.getComponent(Sprite);
        }
        if (!this.label) {
            this.label = this.node.getComponentInChildren(Label);
        }

        this._applyStyle();
    }

    /**
     * 应用 Paper-Note 样式
     */
    private _applyStyle() {
        if (!this.background) {
            console.warn('[PaperButton] background sprite is null');
            return;
        }

        switch (this._buttonType) {
            case PaperButtonType.PRIMARY:
                this._applyPrimaryStyle();
                break;
            case PaperButtonType.SECONDARY:
                this._applySecondaryStyle();
                break;
            case PaperButtonType.CLOSE:
                this._applyCloseStyle();
                break;
        }

        console.log(`[PaperButton] Applied ${this._buttonType} style`);
    }

    /**
     * 应用主按钮样式
     */
    private _applyPrimaryStyle() {
        // 背景：浅绿色填充
        this.background.color = PaperColors.BTN_PRIMARY_BG;

        // 文字：深绿色
        if (this.label) {
            this.label.color = PaperColors.TEXT_PRIMARY;
            this.label.string = this._text;
        }
    }

    /**
     * 应用次按钮样式
     */
    private _applySecondaryStyle() {
        // 背景：透明
        this.background.color = new Color(255, 255, 255, 0);

        // 文字：深绿色
        if (this.label) {
            this.label.color = PaperColors.TEXT_PRIMARY;
            this.label.string = this._text;
        }
    }

    /**
     * 应用关闭按钮样式
     */
    private _applyCloseStyle() {
        // 背景：深灰半透明
        this.background.color = PaperColors.CLOSE_BTN_BG;

        // 文字：白色 "×"
        if (this.label) {
            this.label.color = PaperColors.CLOSE_BTN_TEXT;
            this.label.string = '×';
            this.label.fontSize = 20;
        }
    }

    /**
     * 设置按钮文字
     */
    setText(text: string) {
        this._text = text;
        if (this.label) {
            this.label.string = text;
        }
    }

    /**
     * 设置按钮类型
     */
    setType(type: PaperButtonType) {
        this._buttonType = type;
        this._applyStyle();
    }
}
