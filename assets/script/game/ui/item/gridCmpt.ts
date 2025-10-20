import { _decorator, Component, Node, Vec3, UITransform, Label, isValid } from 'cc';
import { App } from '../../../core/app';
import { isSpecialTile } from '../../../definitions/powerUpHelper';
import { getChild, buildTypeSpriteName, NodeAlias } from '../../../definitions/nodeNames';
const { ccclass, property } = _decorator;

@ccclass('gridCmpt')
export class gridCmpt extends Component {
    /** 横纵轴编号 */
    public h: number = 0;
    public v: number = 0;
    public type: number = -1;
    public obstacleValue: number = 0;
    public data: { h: number, v: number }

    public initData(h: number, v: number) {
        this.h = h;
        this.v = v;
        this.data = { h: h, v: v }
        if (this.type == -1) {
            this.type = Math.floor(Math.random() * App.gameLogic.blockCount);
            // this.type = Math.floor(Math.random() * 6);
        }

        const iconNode = getChild(this.node, 'tileIcon');
        if (iconNode && iconNode.children) {
            iconNode.children.forEach(item => {
                item.active = false;
                if (item.name == `Match${this.type}`) {
                    item.active = true;
                }
            });
        } else {
            console.warn(`❌ 找不到 'icon' 节点或其 children 属性在 gridCmpt.initData [${h},${v}]`);
        }

        this.showPos(h, v);
    }

    showPos(h: number = this.h, v: number = this.v) {
        let lb = getChild(this.node, 'labelSlot');
        // lb.getComponent(Label).string = `(${h},${v})`;
        lb.active = false;
    }

    isInside(pos: Vec3): boolean {
        let width = this.node.getComponent(UITransform).width;
        let curPos = this.node.position;
        if (Math.abs(pos.x - curPos.x) <= width / 2 && Math.abs(pos.y - curPos.y) <= width / 2) return true;
        return false;
    }

    /** 选中状态 */
    setSelected(bool: boolean) {
        if (!isValid(this)) return;

        const iconNode = getChild(this.node, 'tileIcon');
        if (iconNode && iconNode.children) {
            iconNode.children.forEach(item => {
                if (item.active) {
                    const mark = getChild(item, 'selectOn');
                    if (mark) mark.active = bool;
                }
            });
        } else {
            console.warn(`❌ 找不到 'icon' 节点或其 children 属性在 gridCmpt.setSelected`);
        }
    }

    getMoveState() {
        return false;
    }

    private visualType: number = -1; // 存储显示类型

    setType(type: number) {
        if (!isValid(this)) return;
        this.type = type;

        const iconNode = getChild(this.node, 'tileIcon');
        const toolsNode = getChild(this.node, 'powerTools');

        if (isSpecialTile(this.type)) {
            // 特效元素：优先使用tools节点，如果不存在则在icon节点中查找
            let found = false;

            // 方案1：尝试使用tools节点
            if (toolsNode && toolsNode.children) {
                // 隐藏普通icon
                if (iconNode && iconNode.children) {
                    iconNode.children.forEach(item => item.active = false);
                }
                if (iconNode) iconNode.active = false;

                const toolResourceName = buildTypeSpriteName(this.type);
                toolsNode.children.forEach(item => {
                    item.active = false;
                    if (item.name == toolResourceName) {
                        item.active = true;
                        found = true;
                    }
                });

                if (found) {
                    toolsNode.active = true;
                } else {
                    // 尝试备用命名
                    const fallbackNames = [`tool${this.type}`, `${NodeAlias.altTypePrefix}${this.type}`, buildTypeSpriteName(this.type - 1)];
                    for (const fallbackName of fallbackNames) {
                        toolsNode.children.forEach(item => {
                            if (item.name == fallbackName) {
                                item.active = true;
                                found = true;
                                toolsNode.active = true;
                            }
                        });
                        if (found) break;
                    }
                }
            }

            // 方案2：如果tools节点不存在或没找到资源，回退到icon节点
            if (!found && iconNode && iconNode.children) {
                if (toolsNode) {
                    toolsNode.active = false;
                    toolsNode.children?.forEach(item => item.active = false);
                }
                iconNode.active = true;

                // 在icon节点中查找特效资源
                const powerUpNames = [buildTypeSpriteName(this.type), `${NodeAlias.altTypePrefix}${this.type}`, `Power${this.type}`, `Effect${this.type}`];
                for (const powerUpName of powerUpNames) {
                    iconNode.children.forEach(item => {
                        item.active = false;
                        if (item.name == powerUpName) {
                            item.active = true;
                            found = true;
                        }
                    });
                    if (found) break;
                }

                // 如果还是没找到，使用一个可用的普通糖果作为占位
                if (!found) {
                    const fallbackType = this.type % 6; // 映射到0-5的普通类型
                    iconNode.children.forEach(item => {
                        item.active = false;
                        if (item.name == buildTypeSpriteName(fallbackType)) {
                            item.active = true;
                            found = true;
                        }
                    });
                }
            }

            if (!found) {
                console.warn(`❌ 特效元素 ${this.type} 无法找到合适的显示资源`);
            }
        } else {
            // 普通元素：使用icon节点显示
            if (toolsNode) {
                toolsNode.active = false;
                toolsNode.children?.forEach(item => item.active = false);
            }
            if (iconNode) {
                iconNode.active = true;
                if (iconNode.children) {
                    iconNode.children.forEach(item => {
                        item.active = false;
                        if (item.name == `Match${this.type}`) {
                            item.active = true;
                        }
                    });
                }
            }
        }
    }
    setCount(count: number) {
        let lb = getChild(this.node, 'labelSlot');
        lb.getComponent(Label).string = `${count}`;
        let okNode = getChild(this.node, 'okMark');
        if (okNode) {
            okNode.active = count == 0;
        }
    }
    showGou(bool: boolean) {
        const g = getChild(this.node, 'tickMark');
        if (g) g.active = bool;
    }
}
