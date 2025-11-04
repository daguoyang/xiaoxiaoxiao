/**
 * Paper-Note 自动样式应用器
 * 完全自动，无需绑定任何节点！
 *
 * 使用方法：
 * 1. 添加到 prefab 根节点
 * 2. 勾选 Auto Apply
 * 3. 保存
 * 4. 运行游戏
 *
 * 就这样！它会自动找到所有节点并应用 Paper-Note 样式
 */

import { _decorator, Component, Node, Sprite, Label, Button, SpriteFrame, resources, Color, UIOpacity } from 'cc';
import { PaperColors, PaperAssets } from './PaperNoteDesignSystem';
import { PaperModalAnimator } from './PaperModalAnimator';

const { ccclass, property } = _decorator;

@ccclass('PaperAutoStyler')
export class PaperAutoStyler extends Component {
    @property({
        displayName: '自动应用样式',
        tooltip: '启动时自动查找所有节点并应用 Paper-Note 样式'
    })
    autoApply: boolean = true;

    @property({
        displayName: '应用背景',
        tooltip: '自动查找并应用纸质背景'
    })
    applyBackgrounds: boolean = true;

    @property({
        displayName: '应用按钮',
        tooltip: '自动查找并应用按钮样式'
    })
    applyButtons: boolean = true;

    @property({
        displayName: '应用文字',
        tooltip: '自动查找并应用文字颜色'
    })
    applyTexts: boolean = true;

    @property({
        displayName: '添加动画',
        tooltip: '自动添加弹窗动画组件'
    })
    addAnimation: boolean = true;

    @property({
        displayName: '详细日志',
        tooltip: '输出详细的应用日志'
    })
    verbose: boolean = true;

    private _panel9Slice: SpriteFrame | null = null;
    private _button9Slice: SpriteFrame | null = null;
    private _stylesApplied = false;

    onLoad() {
        // 不在 onLoad 执行，避免和 ThemeManager 冲突
    }

    start() {
        if (this.autoApply && !this._stylesApplied) {
            this._loadAssets().then(() => {
                this.applyAllStyles();
            });
        }
    }

    /**
     * 加载 9-Slice 资源
     */
    private async _loadAssets(): Promise<void> {
        return new Promise((resolve) => {
            let loadCount = 0;
            const totalCount = 2;

            const checkComplete = () => {
                loadCount++;
                if (loadCount >= totalCount) {
                    resolve();
                }
            };

            // 加载面板背景
            resources.load(PaperAssets.PANEL_9SLICE + '/spriteFrame', SpriteFrame, (err, spriteFrame) => {
                if (!err) {
                    this._panel9Slice = spriteFrame;
                    if (this.verbose) console.log('[PaperAutoStyler] Panel 9-slice loaded');
                } else {
                    console.warn('[PaperAutoStyler] Failed to load panel 9-slice:', err);
                }
                checkComplete();
            });

            // 加载按钮背景
            resources.load(PaperAssets.BUTTON_9SLICE + '/spriteFrame', SpriteFrame, (err, spriteFrame) => {
                if (!err) {
                    this._button9Slice = spriteFrame;
                    if (this.verbose) console.log('[PaperAutoStyler] Button 9-slice loaded');
                } else {
                    console.warn('[PaperAutoStyler] Failed to load button 9-slice:', err);
                }
                checkComplete();
            });
        });
    }

    /**
     * 应用所有样式
     */
    applyAllStyles() {
        // 检测是否已经被 ThemeManager 处理过
        // ThemeManager 处理过的节点会有特定的颜色值
        const sprites = this.node.getComponentsInChildren(Sprite);
        let themeManagerApplied = false;

        for (const sprite of sprites) {
            const color = sprite.color;
            // 检查是否是 ThemeManager 应用的米白色 #FFF7ED (255, 247, 237)
            if (color.r === 255 && color.g === 247 && color.b === 237) {
                themeManagerApplied = true;
                break;
            }
        }

        if (themeManagerApplied) {
            console.log('[PaperAutoStyler] ThemeManager 已处理，跳过自动应用');
            this._stylesApplied = true;
            return;
        }

        console.log('[PaperAutoStyler] ===== 开始应用 Paper-Note 样式 =====');
        console.log('[PaperAutoStyler] 目标节点:', this.node.name);

        if (this.applyBackgrounds) {
            this._applyBackgroundStyles();
        }

        if (this.applyButtons) {
            this._applyButtonStyles();
        }

        if (this.applyTexts) {
            this._applyTextStyles();
        }

        if (this.addAnimation) {
            this._addAnimationComponent();
        }

        this._stylesApplied = true;
        console.log('[PaperAutoStyler] ===== Paper-Note 样式应用完成！ =====');
    }

    /**
     * 应用背景样式
     */
    private _applyBackgroundStyles() {
        console.log('[PaperAutoStyler] 查找背景节点...');

        // 查找所有 Sprite 组件
        const sprites = this.node.getComponentsInChildren(Sprite);
        let bgCount = 0;

        sprites.forEach(sprite => {
            const node = sprite.node;
            const nodeName = node.name.toLowerCase();

            // 判断是否是背景节点
            // 背景通常名字包含 bg, background, panel, board 等
            // 或者尺寸很大（宽度或高度 > 300）
            const isBackground =
                nodeName.includes('bg') ||
                nodeName.includes('background') ||
                nodeName.includes('panel') ||
                nodeName.includes('board') ||
                (sprite.node.getComponent('UITransform') &&
                 (sprite.node.getComponent('UITransform').width > 300 ||
                  sprite.node.getComponent('UITransform').height > 300));

            // 排除按钮
            const isButton = node.getComponent(Button) !== null;

            if (isBackground && !isButton) {
                // 不使用 9-slice 图片，直接应用纯色
                // 保留原有的 sprite frame（如果有的话）
                // 只改变颜色为米白色
                sprite.color = PaperColors.PAPER;

                // 如果有 9-slice 图片，也可以应用（但颜色覆盖会让阴影不明显）
                if (this._panel9Slice && sprite.spriteFrame === null) {
                    sprite.spriteFrame = this._panel9Slice;
                    sprite.type = Sprite.Type.SLICED;
                }

                bgCount++;
                if (this.verbose) {
                    console.log(`[PaperAutoStyler] ✓ 背景 ${bgCount}: ${node.name} → 米白色 #FFF7ED`);
                }
            }
        });

        console.log(`[PaperAutoStyler] 共应用 ${bgCount} 个背景（纯色模式）`);
    }

    /**
     * 应用按钮样式
     */
    private _applyButtonStyles() {
        console.log('[PaperAutoStyler] 查找按钮节点...');

        // 查找所有 Button 组件
        const buttons = this.node.getComponentsInChildren(Button);
        let btnCount = 0;

        buttons.forEach(button => {
            const node = button.node;
            const sprite = node.getComponent(Sprite);
            const nodeName = node.name.toLowerCase();

            // 排除关闭按钮（通常很小，或者名字包含 close）
            const isCloseBtn =
                nodeName.includes('close') ||
                (sprite && sprite.node.getComponent('UITransform') &&
                 sprite.node.getComponent('UITransform').width < 50);

            if (isCloseBtn) {
                // 关闭按钮：深灰半透明 + 白色文字
                if (sprite) {
                    sprite.color = PaperColors.CLOSE_BTN_BG;
                }
                const label = node.getComponentInChildren(Label);
                if (label) {
                    label.string = '×';
                    label.fontSize = 20;
                    label.color = PaperColors.CLOSE_BTN_TEXT;
                }
                if (this.verbose) {
                    console.log(`[PaperAutoStyler] ✓ 关闭按钮: ${node.name}`);
                }
            } else {
                // 普通按钮
                if (sprite && this._button9Slice) {
                    sprite.spriteFrame = this._button9Slice;
                    sprite.type = Sprite.Type.SLICED;

                    // 判断是主按钮还是次按钮
                    // 主按钮通常名字包含 primary, ok, start, confirm, restart, retry 等
                    const isPrimary =
                        nodeName.includes('primary') ||
                        nodeName.includes('ok') ||
                        nodeName.includes('start') ||
                        nodeName.includes('confirm') ||
                        nodeName.includes('restart') ||
                        nodeName.includes('retry') ||
                        nodeName.includes('next') ||
                        nodeName.includes('continue') ||
                        nodeName.includes('go');

                    if (isPrimary) {
                        // 主按钮：浅绿色
                        sprite.color = PaperColors.BTN_PRIMARY_BG;
                        if (this.verbose) {
                            console.log(`[PaperAutoStyler] ✓ 主按钮: ${node.name}`);
                        }
                    } else {
                        // 次按钮：透明
                        sprite.color = PaperColors.BTN_SECONDARY_BG;
                        if (this.verbose) {
                            console.log(`[PaperAutoStyler] ✓ 次按钮: ${node.name}`);
                        }
                    }
                }

                // 按钮文字：深绿色
                const label = node.getComponentInChildren(Label);
                if (label) {
                    label.color = PaperColors.TEXT_PRIMARY;
                }
            }

            btnCount++;
        });

        console.log(`[PaperAutoStyler] 共应用 ${btnCount} 个按钮`);
    }

    /**
     * 应用文字样式
     */
    private _applyTextStyles() {
        console.log('[PaperAutoStyler] 查找文字节点...');

        // 查找所有 Label 组件
        const labels = this.node.getComponentsInChildren(Label);
        let textCount = 0;

        labels.forEach(label => {
            const node = label.node;
            const parentNode = node.parent;
            const nodeName = node.name.toLowerCase();

            // 排除按钮内的文字（已经单独处理）
            if (parentNode && parentNode.getComponent(Button)) {
                return;
            }

            // 根据字号和名字判断文字类型
            const isTitle =
                label.fontSize >= 30 ||
                nodeName.includes('title') ||
                nodeName.includes('label');

            if (isTitle) {
                // 标题：深绿色，大字号
                label.color = PaperColors.TEXT_PRIMARY;
                if (this.verbose) {
                    console.log(`[PaperAutoStyler] ✓ 标题: ${node.name} (字号 ${label.fontSize})`);
                }
            } else {
                // 普通文字：灰色
                label.color = PaperColors.TEXT_SUB;
                if (this.verbose) {
                    console.log(`[PaperAutoStyler] ✓ 文字: ${node.name} (字号 ${label.fontSize})`);
                }
            }

            textCount++;
        });

        console.log(`[PaperAutoStyler] 共应用 ${textCount} 个文字`);
    }

    /**
     * 添加动画组件
     */
    private _addAnimationComponent() {
        console.log('[PaperAutoStyler] 添加动画组件...');

        // 查找 animNode
        let animNode: Node | null = null;

        // 方法1：查找名字包含 anim 的节点
        const children = this.node.children;
        for (const child of children) {
            if (child.name.toLowerCase().includes('anim')) {
                animNode = child;
                break;
            }
        }

        // 方法2：使用第一个子节点
        if (!animNode && children.length > 0) {
            animNode = children[0];
        }

        if (animNode) {
            let animator = animNode.getComponent(PaperModalAnimator);
            if (!animator) {
                animator = animNode.addComponent(PaperModalAnimator);
                animator.autoPlay = true;
                animator.duration = 0.2;
                animator.offsetY = 24;
                console.log(`[PaperAutoStyler] ✓ 动画组件已添加到: ${animNode.name}`);
            } else {
                console.log(`[PaperAutoStyler] - 动画组件已存在: ${animNode.name}`);
            }
        } else {
            console.warn('[PaperAutoStyler] ! 未找到 animNode，跳过动画');
        }
    }

    /**
     * 重新应用样式（可手动调用）
     */
    reApplyStyles() {
        this._stylesApplied = false;
        this._loadAssets().then(() => {
            this.applyAllStyles();
        });
    }
}
