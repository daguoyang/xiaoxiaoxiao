import { _decorator } from "cc";
import { BaseNodeCmpt } from "./baseNodeCmpt";
const { ccclass } = _decorator;

@ccclass("scrollItemCmpt")
class ScrollableItemComponent extends BaseNodeCmpt {
    protected onLoad(): void {
        super.onLoad();
        this.addEvent();
    }

    initData(...args: any) {}
    protected addEvent() {}
    protected delEvent() {}
}

export default ScrollableItemComponent;
export { ScrollableItemComponent as ScrollItemCmpt };
