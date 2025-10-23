import { _decorator, Node, Vec3 } from 'cc';
import { BaseNodeCmpt } from '../base/baseNodeCmpt';
import { App } from '../core/app';
import { EventName } from './eventName';
const { ccclass, property } = _decorator;

@ccclass('cameraCmpt')
export class cameraCmpt extends BaseNodeCmpt {
    private originPos: Vec3 = null;
    private offset = 5;
    onLoad() {
        super.onLoad();
        this.originPos = this.node.getPosition();
        App.event.on(EventName.UI.MoveCarmera, this._onMove, this);
    }
    private _onMove(percent: number) {
        const y = percent * this.offset;
        this.node.setPosition(this.originPos.x, this.originPos.y - y, this.originPos.z);
    }
}


