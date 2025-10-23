import { _decorator, Component, Node, tween, Vec3 } from 'cc';
import { BaseNodeCmpt } from '../../base/baseNodeCmpt';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { CocosHelper } from '../../helpers/cocosHelper';
import { PathMap } from '../../definitions/pathMap';
import { ToolsHelper } from '../../helpers/toolsHelper';
const { ccclass, property } = _decorator;

@ccclass('tipsViewCmpt')
export class NotificationWidget extends BaseViewCmpt {
    // 保存原始文字位置（仅内部使用，更名避免与来源工程相同命名）
    private _originLabelPos: Vec3 = null;

    onLoad() {
        super.onLoad();
        // 保存文字标签的原始位置
        const label = this.viewList.get(PathMap.tips.label);
        if (label) this._originLabelPos = label.position.clone();
    }

    setTips(str: string) {
        const label = this.viewList.get(PathMap.tips.label);
        CocosHelper.updateLabelText(label, str, false);
        if (!label) return;
        this._resetLabelPos(label);
        this._repositionForHeartTip(label, str);
    }

    private _resetLabelPos(label: Node) {
        if (this._originLabelPos) label.setPosition(this._originLabelPos);
    }

    private _repositionForHeartTip(label: Node, text: string) {
        // 仅在体力奖励类提示时做位置微调，避免道具/炸弹类提示被误偏移出提示框
        const isHeartTip = /体力|心/.test(text);
        if (!isHeartTip) return;
        const p = label.position;
        label.setPosition(p.x, p.y - 60, p.z);
    }

    async setCloseFunc(cb: Function) {
        try {
            await ToolsHelper.delayTime(2);
        } finally {
            tween(this.node)
                .to(0.5, { position: new Vec3(0, 1000) })
                .call(() => { cb && cb(); })
                .start();
        }
    }

    upMove() {
        const { x, y, z } = this.node.position;
        this.node.setPosition(new Vec3(x, y + 100, z));
    }

}


