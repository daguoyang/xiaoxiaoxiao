import { _decorator, Component, Node, tween, Vec3 } from 'cc';
import { BaseNodeCmpt } from '../../base/baseNodeCmpt';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { CocosHelper } from '../../helpers/cocosHelper';
import { PathMap } from '../../definitions/pathMap';
import { ToolsHelper } from '../../helpers/toolsHelper';
const { ccclass, property } = _decorator;

@ccclass('tipsViewCmpt')
export class NotificationWidget extends BaseViewCmpt {
    private originalLabelPos: Vec3 = null; // 保存原始文字位置

    onLoad() {
        super.onLoad();
        // 保存文字标签的原始位置
        const label = this.viewList.get(PathMap.tips.label);
        if (label) {
            this.originalLabelPos = label.position.clone();
        }
    }

    setTips(str: string) {
        const label = this.viewList.get(PathMap.tips.label);
        CocosHelper.updateLabelText(label, str, false);
        
        if (label) {
            // 先重置到原始位置
            if (this.originalLabelPos) {
                label.setPosition(this.originalLabelPos);
            }
            
            // 仅在体力奖励类提示时做位置微调，避免道具/炸弹类提示被误偏移出提示框
            const isHeartTip = /体力|心/.test(str);
            if (isHeartTip) {
                const currentPos = label.position;
                // 向下偏移到牌子区域（仅体力提示适用）
                label.setPosition(currentPos.x, currentPos.y - 60, currentPos.z);
                console.log(`💖 体力奖励提示位置微调: "${str}" 向下偏移60px`);
            }
        }
    }

    async setCloseFunc(cb: Function) {
        await ToolsHelper.delayTime(2);
        tween(this.node).to(0.5, { position: new Vec3(0, 1000) }).call(() => {
            cb && cb();
        }).start()
    }

    upMove() {
        let pos = this.node.position;
        let v3p = new Vec3(pos.x, pos.y + 100, pos.z);
        this.node.setPosition(v3p);
    }

}


