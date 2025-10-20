import { _decorator, Component, Label, Node, UITransform, Vec3 } from 'cc';
import { getChild } from '../../../definitions/nodeNames';
const { ccclass, property } = _decorator;

@ccclass('BorderComponent')
export class BorderComponent extends Component {
    private gridX: number = 0;
    private gridY: number = 0;
    
    initialize(x: number, y: number) {
        const single = getChild(this.node, 'singleBorder');
        if (single) single.children.forEach(item => item.active = false);
        const corner = getChild(this.node, 'cornerBorder');
        if (corner) corner.children.forEach(item => item.active = false);
        this.gridX = x;
        this.gridY = y;
    }

    // 兼容性方法
    initData(h: number, v: number) {
        this.initialize(h, v);
    }
    
    isInside(pos: Vec3): boolean {
        let width = this.node.getComponent(UITransform).width;
        let curPos = this.node.position;
        if (Math.abs(pos.x - curPos.x) <= width / 2 && Math.abs(pos.y - curPos.y) <= width / 2) return true;
        return false;
    }

    setupBorders(top: Node, down: Node, left: Node, right: Node) {
        const single = getChild(this.node, 'singleBorder');
        const corner = getChild(this.node, 'cornerBorder');
        const edge = {
            top: 'top',
            down: 'down',
            left: 'left',
            right: 'right',
            lt: 'left_top',
            ld: 'left_down',
            rt: 'right_top',
            rd: 'right_down',
        } as const;
        if (single) {
            single.getChildByName(edge.top).active = !top;
            single.getChildByName(edge.down).active = !down;
            single.getChildByName(edge.left).active = !left;
            single.getChildByName(edge.right).active = !right;
        }
        if (corner) {
            corner.getChildByName(edge.lt).active = !top && !left;
            corner.getChildByName(edge.ld).active = !down && !left;
            corner.getChildByName(edge.rt).active = !top && !right;
            corner.getChildByName(edge.rd).active = !down && !right;
        }
    }

    // 兼容性方法
    handleBorders(top: Node, down: Node, left: Node, right: Node) {
        this.setupBorders(top, down, left, right);
    }

    // 兼容性属性
    get h(): number { return this.gridX; }
    set h(value: number) { this.gridX = value; }
    get v(): number { return this.gridY; }
    set v(value: number) { this.gridY = value; }
}
