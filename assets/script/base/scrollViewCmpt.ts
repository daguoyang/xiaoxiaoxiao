
import { instantiate, Node, ScrollView, size, UITransform, Vec3, Widget, _decorator } from "cc";
import { EventName } from "../definitions/eventName";
import { App } from "../core/app";
import ScrollItemCmpt from "./scrollItemCmpt";
const { ccclass, property } = _decorator;

export interface InitData {
    list: any[],
    target?: any
}

@ccclass("scrollViewCmpt")
export class ScrollViewComponent extends ScrollView {

    @property(Node)
    scrollItem: Node = null;

    @property
    gap: number = 5;

    private visibleCount: number = 0;
    private itemPool: any[] = [];
    private positionCache: any[] = [];
    private lowerBound: number = -100000;
    private dataSource: any = null;

    start(): void {
        super.start();
        this.node.on("scrolling", this.scrolling, this);
        this.scrollItem.active = false;
    }

    resetContentSize(dataList: any[]) {
        const w = this.node.getComponent(Widget);
        w?.updateAlignment();

        const itemHeight = this.scrollItem.getComponent(UITransform).height;
        const totalHeight = dataList.length * (itemHeight + this.gap);
        const viewWidth = this.node.getComponent(UITransform).width;
        const viewHeight = this.node.getComponent(UITransform).height;

        this.content.getComponent(UITransform).setContentSize(size(viewWidth, totalHeight));

        const capacity = Math.ceil(viewHeight / (itemHeight + this.gap));
        this.visibleCount = Math.min(capacity, dataList.length);
    }

    initData(dataObj: InitData) {
        const { list: dataList, target } = dataObj;
        this.dataSource = dataObj;
        this.resetContentSize(dataList);

        this.itemPool.forEach(elem => elem.active = false);

        const itemHeight = this.scrollItem.getComponent(UITransform).height;
        const halfItem = itemHeight / 2;
        this.positionCache = dataList.map((_, i) => -(itemHeight + this.gap) * i - (halfItem + this.gap));

        for (let i = 0; i <= this.visibleCount && i < dataList.length; i++) {
            let elem: Node = this.itemPool[i] || (() => {
                const newElem = instantiate(this.scrollItem);
                this.content.addChild(newElem);
                this.itemPool.push(newElem);
                return newElem;
            })();

            elem.active = true;
            elem.getComponent(ScrollItemCmpt)?.initData(dataList[i], target);
            elem.setPosition(new Vec3(0, this.positionCache[i], 0));
        }
    }

    updateItemInfo(elem, index) {
        if (!elem) return;
        const component: ScrollItemCmpt = elem.getComponent(ScrollItemCmpt);
        const data = this.dataSource.list[index];
        if (component && data) {
            component.initData(data, this.dataSource.target);
        }
    }

    scrolling() {
        if (!this.itemPool[0]) return;
        App.event.emit(EventName.Game.Scrolling, this.node);

        const viewTransform = this.node.getComponent(UITransform);
        const itemHeight = this.scrollItem.getComponent(UITransform).height;
        const halfView = viewTransform.height / 2;
        const containerWorld = this.node.parent?.getComponent(UITransform).convertToWorldSpaceAR(this.node.getPosition());

        if (!containerWorld) return;

        for (const elem of this.itemPool) {
            if (!elem?.parent) continue;

            const local = elem.getPosition();
            const world = elem.parent.getComponent(UITransform).convertToWorldSpaceAR(local);
            const currentIdx = this.positionCache.indexOf(local.y);

            if (world.y >= containerWorld.y + halfView + itemHeight) {
                const nextIdx = currentIdx + this.visibleCount + 1;
                if (nextIdx < this.positionCache.length) {
                    elem.setPosition(0, this.positionCache[nextIdx], 0);
                    this.updateItemInfo(elem, nextIdx);
                }
            } else if (world.y < this.lowerBound) {
                const prevIdx = currentIdx - this.visibleCount - 1;
                if (prevIdx >= 0) {
                    elem.setPosition(0, this.positionCache[prevIdx], 0);
                    this.updateItemInfo(elem, prevIdx);
                }
            }
        }

        if (this.lowerBound === -100000 && this.itemPool.length > 0) {
            this.lowerBound = containerWorld.y - halfView - itemHeight;
        }
    }
}

export { ScrollViewComponent as ScrollViewCmpt };
