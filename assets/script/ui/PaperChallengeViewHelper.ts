/**
 * challengeView Paper-Note 风格辅助类
 * 用于在运行时自动应用 Paper-Note 样式
 */

import { _decorator, Component, Node, Sprite, Label, SpriteFrame, resources, Widget } from 'cc';
import { PaperColors, PaperSizes, PaperAssets } from './PaperNoteDesignSystem';
import { PaperModalAnimator } from './PaperModalAnimator';
import { PaperButtonType } from './PaperButton';

const { ccclass, property } = _decorator;

@ccclass('PaperChallengeViewHelper')
export class PaperChallengeViewHelper extends Component {
    @property({
        displayName: '自动应用样式',
        tooltip: '启动时自动应用 Paper-Note 样式'
    })
    autoApply: boolean = true;

    @property(Node)
    animNode: Node | null = null;  // 动画节点

    @property(Node)
    background: Node | null = null;  // 背景节点

    @property(Node)
    titleNode: Node | null = null;  // 主标题节点

    @property(Node)
    subtitleNode: Node | null = null;  // 副标题节点

    @property(Node)
    targetCard: Node | null = null;  // 目标卡片节点

    @property(Node)
    btnStart: Node | null = null;  // 开始按钮（"出发！"）

    @property(Node)
    closeBtn: Node | null = null;  // 关闭按钮

    onLoad() {
        if (this.autoApply) {
            this.applyPaperStyle();
        }
    }

    /**
     * 应用 Paper-Note 样式
     */
    applyPaperStyle() {
        console.log('[PaperChallengeViewHelper] Applying Paper-Note style...');

        // 1. 应用背景样式
        this._applyBackground();

        // 2. 应用标题样式
        this._applyTitles();

        // 3. 应用目标卡片样式
        this._applyTargetCard();

        // 4. 应用开始按钮样式
        this._applyStartButton();

        // 5. 应用关闭按钮
        this._applyCloseButton();

        // 6. 添加动画组件
        this._applyAnimation();

        // 7. 应用所有文字颜色
        this._applyTextColors();

        console.log('[PaperChallengeViewHelper] Paper-Note style applied!');
    }

    /**
     * 应用背景样式
     */
    private _applyBackground() {
        if (!this.background) {
            console.warn('[PaperChallengeViewHelper] background node is null');
            return;
        }

        const sprite = this.background.getComponent(Sprite);
        if (sprite) {
            // 设置颜色为米白色
            sprite.color = PaperColors.PAPER;

            // 加载 panel_paper_9 sprite frame
            resources.load(PaperAssets.PANEL_9SLICE + '/spriteFrame', SpriteFrame, (err, spriteFrame) => {
                if (!err && sprite && sprite.isValid) {
                    sprite.spriteFrame = spriteFrame;
                    sprite.type = Sprite.Type.SLICED;
                    console.log('[PaperChallengeViewHelper] Background sprite loaded');
                }
            });
        }
    }

    /**
     * 应用标题样式
     */
    private _applyTitles() {
        // 主标题
        if (this.titleNode) {
            const label = this.titleNode.getComponent(Label);
            if (label) {
                label.color = PaperColors.TEXT_PRIMARY;
                label.fontSize = PaperFonts.SIZE_TITLE;
                console.log('[PaperChallengeViewHelper] Main title style applied');
            }
        }

        // 副标题
        if (this.subtitleNode) {
            const label = this.subtitleNode.getComponent(Label);
            if (label) {
                label.color = PaperColors.TEXT_SUB;
                label.fontSize = PaperFonts.SIZE_SUBTITLE;
                console.log('[PaperChallengeViewHelper] Subtitle style applied');
            }
        }
    }

    /**
     * 应用目标卡片样式
     */
    private _applyTargetCard() {
        if (!this.targetCard) {
            console.warn('[PaperChallengeViewHelper] targetCard is null');
            return;
        }

        const sprite = this.targetCard.getComponent(Sprite);
        if (sprite) {
            // 设置颜色为米白色
            sprite.color = PaperColors.PAPER;

            // 加载 panel_paper_9 sprite frame
            resources.load(PaperAssets.PANEL_9SLICE + '/spriteFrame', SpriteFrame, (err, spriteFrame) => {
                if (!err && sprite && sprite.isValid) {
                    sprite.spriteFrame = spriteFrame;
                    sprite.type = Sprite.Type.SLICED;
                    console.log('[PaperChallengeViewHelper] Target card sprite loaded');
                }
            });
        }
    }

    /**
     * 应用开始按钮样式
     */
    private _applyStartButton() {
        if (!this.btnStart) {
            console.warn('[PaperChallengeViewHelper] btnStart is null');
            return;
        }

        const sprite = this.btnStart.getComponent(Sprite);
        if (sprite) {
            // 加载按钮 sprite frame
            resources.load(PaperAssets.BUTTON_9SLICE + '/spriteFrame', SpriteFrame, (err, spriteFrame) => {
                if (!err && sprite && sprite.isValid) {
                    sprite.spriteFrame = spriteFrame;
                    sprite.type = Sprite.Type.SLICED;
                    sprite.color = PaperColors.BTN_PRIMARY_BG;
                }
            });
        }

        // 应用文字颜色
        const label = this.btnStart.getComponentInChildren(Label);
        if (label) {
            label.color = PaperColors.TEXT_PRIMARY;
        }

        console.log('[PaperChallengeViewHelper] Start button style applied');
    }

    /**
     * 应用关闭按钮
     */
    private _applyCloseButton() {
        if (!this.closeBtn) {
            console.log('[PaperChallengeViewHelper] closeBtn is null, please create manually');
            return;
        }

        const sprite = this.closeBtn.getComponent(Sprite);
        if (sprite) {
            sprite.color = PaperColors.CLOSE_BTN_BG;
        }

        const label = this.closeBtn.getComponentInChildren(Label);
        if (label) {
            label.string = '×';
            label.fontSize = 20;
            label.color = PaperColors.CLOSE_BTN_TEXT;
        }

        // 设置 Widget 外悬定位
        let widget = this.closeBtn.getComponent(Widget);
        if (!widget) {
            widget = this.closeBtn.addComponent(Widget);
        }
        widget.isAlignTop = true;
        widget.isAlignRight = true;
        widget.top = PaperSizes.CLOSE_BTN_OFFSET;
        widget.right = PaperSizes.CLOSE_BTN_OFFSET;
        widget.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;

        console.log('[PaperChallengeViewHelper] Close button applied');
    }

    /**
     * 应用动画组件
     */
    private _applyAnimation() {
        if (!this.animNode) {
            console.warn('[PaperChallengeViewHelper] animNode is null');
            return;
        }

        let animator = this.animNode.getComponent(PaperModalAnimator);
        if (!animator) {
            animator = this.animNode.addComponent(PaperModalAnimator);
            animator.autoPlay = true;
            animator.duration = 0.2;
            animator.offsetY = 24;
            console.log('[PaperChallengeViewHelper] PaperModalAnimator added');
        }
    }

    /**
     * 应用所有文字颜色
     */
    private _applyTextColors() {
        // 查找所有 Label 组件并应用颜色
        const labels = this.node.getComponentsInChildren(Label);
        labels.forEach(label => {
            // 跳过已经处理的节点
            if (label.node === this.titleNode ||
                label.node === this.subtitleNode ||
                label.node.parent === this.btnStart ||
                label.node.parent === this.closeBtn) {
                return;
            }

            // 大字号使用主文字颜色
            if (label.fontSize >= 30) {
                label.color = PaperColors.TEXT_PRIMARY;
            } else {
                // 其他文字使用辅助颜色
                label.color = PaperColors.TEXT_SUB;
            }
        });

        console.log('[PaperChallengeViewHelper] Text colors applied');
    }
}

// 导入字体大小常量（修复未定义的引用）
import { PaperFonts } from './PaperNoteDesignSystem';
