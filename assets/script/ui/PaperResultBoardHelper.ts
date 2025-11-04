/**
 * resultBoard Paper-Note 风格辅助类
 * 用于在运行时自动应用 Paper-Note 样式
 */

import { _decorator, Component, Node, Sprite, Label, SpriteFrame, resources, UITransform, Widget } from 'cc';
import { PaperColors, PaperSizes, PaperAssets } from './PaperNoteDesignSystem';
import { PaperModalAnimator } from './PaperModalAnimator';
import { PaperButton, PaperButtonType } from './PaperButton';

const { ccclass, property } = _decorator;

@ccclass('PaperResultBoardHelper')
export class PaperResultBoardHelper extends Component {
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
    titleNode: Node | null = null;  // 标题节点

    @property(Node)
    btnPrimary: Node | null = null;  // 主按钮（"再来一次"）

    @property(Node)
    btnSecondary: Node | null = null;  // 次按钮（"回到地图"）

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
        console.log('[PaperResultBoardHelper] Applying Paper-Note style...');

        // 1. 应用背景样式
        this._applyBackground();

        // 2. 应用标题样式
        this._applyTitle();

        // 3. 应用按钮样式
        this._applyButtons();

        // 4. 应用关闭按钮
        this._applyCloseButton();

        // 5. 添加动画组件
        this._applyAnimation();

        // 6. 应用所有文字颜色
        this._applyTextColors();

        console.log('[PaperResultBoardHelper] Paper-Note style applied!');
    }

    /**
     * 应用背景样式
     */
    private _applyBackground() {
        if (!this.background) {
            console.warn('[PaperResultBoardHelper] background node is null');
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
                    console.log('[PaperResultBoardHelper] Background sprite loaded');
                }
            });
        }
    }

    /**
     * 应用标题样式
     */
    private _applyTitle() {
        if (!this.titleNode) {
            console.warn('[PaperResultBoardHelper] titleNode is null');
            return;
        }

        const label = this.titleNode.getComponent(Label);
        if (label) {
            label.color = PaperColors.TEXT_PRIMARY;
            label.fontSize = PaperSizes.BUTTON_HEIGHT;
            console.log('[PaperResultBoardHelper] Title style applied');
        }
    }

    /**
     * 应用按钮样式
     */
    private _applyButtons() {
        // 主按钮
        if (this.btnPrimary) {
            this._applyButtonStyle(this.btnPrimary, PaperButtonType.PRIMARY);
        }

        // 次按钮
        if (this.btnSecondary) {
            this._applyButtonStyle(this.btnSecondary, PaperButtonType.SECONDARY);
        }
    }

    /**
     * 应用单个按钮样式
     */
    private _applyButtonStyle(btnNode: Node, type: PaperButtonType) {
        const sprite = btnNode.getComponent(Sprite);
        if (sprite) {
            // 加载按钮 sprite frame
            resources.load(PaperAssets.BUTTON_9SLICE + '/spriteFrame', SpriteFrame, (err, spriteFrame) => {
                if (!err && sprite && sprite.isValid) {
                    sprite.spriteFrame = spriteFrame;
                    sprite.type = Sprite.Type.SLICED;

                    // 设置颜色
                    if (type === PaperButtonType.PRIMARY) {
                        sprite.color = PaperColors.BTN_PRIMARY_BG;
                    } else if (type === PaperButtonType.SECONDARY) {
                        sprite.color = PaperColors.BTN_SECONDARY_BG;
                    }
                }
            });
        }

        // 应用文字颜色
        const label = btnNode.getComponentInChildren(Label);
        if (label) {
            label.color = PaperColors.TEXT_PRIMARY;
        }

        console.log(`[PaperResultBoardHelper] Button ${type} style applied`);
    }

    /**
     * 应用关闭按钮
     */
    private _applyCloseButton() {
        if (!this.closeBtn) {
            // 如果没有关闭按钮，创建一个
            if (this.animNode) {
                this.closeBtn = this._createCloseButton(this.animNode);
            }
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

        console.log('[PaperResultBoardHelper] Close button applied');
    }

    /**
     * 创建关闭按钮
     */
    private _createCloseButton(parent: Node): Node | null {
        // 这个方法只是占位，实际创建需要在 prefab 中手动完成
        console.log('[PaperResultBoardHelper] Please create close button manually in prefab');
        return null;
    }

    /**
     * 应用动画组件
     */
    private _applyAnimation() {
        if (!this.animNode) {
            console.warn('[PaperResultBoardHelper] animNode is null');
            return;
        }

        let animator = this.animNode.getComponent(PaperModalAnimator);
        if (!animator) {
            animator = this.animNode.addComponent(PaperModalAnimator);
            animator.autoPlay = true;
            animator.duration = 0.2;
            animator.offsetY = 24;
            console.log('[PaperResultBoardHelper] PaperModalAnimator added');
        }
    }

    /**
     * 应用所有文字颜色
     */
    private _applyTextColors() {
        // 查找所有 Label 组件并应用颜色
        const labels = this.node.getComponentsInChildren(Label);
        labels.forEach(label => {
            // 跳过按钮文字（已经单独处理）
            const parentName = label.node.parent?.name || '';
            if (parentName.includes('btn') || parentName.includes('Button')) {
                return;
            }

            // 如果是标题，使用主文字颜色
            if (label.node === this.titleNode || label.fontSize >= 30) {
                label.color = PaperColors.TEXT_PRIMARY;
            } else {
                // 其他文字使用辅助颜色
                label.color = PaperColors.TEXT_SUB;
            }
        });

        console.log('[PaperResultBoardHelper] Text colors applied');
    }
}
