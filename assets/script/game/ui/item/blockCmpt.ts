import { _decorator, Component, Label, Node, UITransform, Vec3 } from 'cc';
import { getChild } from '../../../definitions/nodeNames';
const { ccclass, property } = _decorator;

/**
 * 星光消除游戏网格组件
 * 负责处理游戏网格的显示和边框逻辑
 */
@ccclass('StarlightGridBlock')
export class blockCmpt extends Component {
    // 网格位置坐标
    public horizontalIndex: number = 0;
    public verticalIndex: number = 0;

    // 组件初始化标识
    private _isInitialized: boolean = false;

    /**
     * 初始化网格数据和显示状态
     * @param h 水平坐标
     * @param v 垂直坐标
     */
    initData(h: number, v: number): void {
        // 隐藏单边框元素
        const singleBorderNode = getChild(this.node, 'singleBorder');
        if (singleBorderNode) {
            singleBorderNode.children.forEach(childNode => childNode.active = false);
        }

        // 隐藏角落边框元素
        const cornerBorderNode = getChild(this.node, 'cornerBorder');
        if (cornerBorderNode) {
            cornerBorderNode.children.forEach(childNode => childNode.active = false);
        }

        this.horizontalIndex = h;
        this.verticalIndex = v;
        this._isInitialized = true;

        // 调试信息（星光版本特有）
        // const debugLabel = this.node.getChildByName("lb")?.getComponent(Label);
        // if (debugLabel) debugLabel.string = `星[${h},${v}]`;
    }
    /**
     * 检测指定位置是否在网格范围内（星光消除算法优化版本）
     * @param worldPos 世界坐标位置
     * @returns 是否在范围内
     */
    isInside(worldPos: Vec3): boolean {
        if (!this._isInitialized) return false;

        const transform = this.node.getComponent(UITransform);
        if (!transform) return false;

        const nodeSize = transform.width;
        const nodePosition = this.node.position;

        // 使用优化的距离检测算法
        const deltaX = Math.abs(worldPos.x - nodePosition.x);
        const deltaY = Math.abs(worldPos.y - nodePosition.y);
        const halfSize = nodeSize * 0.5;

        return (deltaX <= halfSize && deltaY <= halfSize);
    }

    /**
     * 处理网格边框显示逻辑（星光消除专用边框系统）
     * @param topNeighbor 上方邻居节点
     * @param bottomNeighbor 下方邻居节点
     * @param leftNeighbor 左方邻居节点
     * @param rightNeighbor 右方邻居节点
     */
    handleBorders(topNeighbor: Node, bottomNeighbor: Node, leftNeighbor: Node, rightNeighbor: Node): void {
        // 处理单边框显示
        const singleBorderContainer = getChild(this.node, 'singleBorder');
        if (singleBorderContainer) {
            this._setBorderActive(singleBorderContainer, "top", !topNeighbor);
            this._setBorderActive(singleBorderContainer, "down", !bottomNeighbor);
            this._setBorderActive(singleBorderContainer, "left", !leftNeighbor);
            this._setBorderActive(singleBorderContainer, "right", !rightNeighbor);
        }

        // 处理角落边框显示
        const cornerBorderContainer = getChild(this.node, 'cornerBorder');
        if (cornerBorderContainer) {
            this._setBorderActive(cornerBorderContainer, "left_top", !topNeighbor && !leftNeighbor);
            this._setBorderActive(cornerBorderContainer, "left_down", !bottomNeighbor && !leftNeighbor);
            this._setBorderActive(cornerBorderContainer, "right_top", !topNeighbor && !rightNeighbor);
            this._setBorderActive(cornerBorderContainer, "right_down", !bottomNeighbor && !rightNeighbor);
        }
    }

    /**
     * 私有方法：设置边框节点的激活状态
     * @param container 边框容器
     * @param borderName 边框名称
     * @param isActive 是否激活
     */
    private _setBorderActive(container: Node, borderName: string, isActive: boolean): void {
        const borderNode = container.getChildByName(borderName);
        if (borderNode) {
            borderNode.active = isActive;
        }
    }

}
