import { _decorator, Node, Sprite, UITransform, v3 } from 'cc';
import ScrollItemCmpt from '../../../base/scrollItemCmpt';
import { LevelConfig } from '../../../definitions/levelConfig';
import { ViewName } from '../../../definitions/viewNameConst';
import { App } from '../../../core/app';
import { CocosHelper } from '../../../helpers/cocosHelper';
import { getChild } from '../../../definitions/nodeNames';
import { PathMap } from '../../../definitions/pathMap';
const { ccclass, property } = _decorator;

@ccclass('mapCmpt')
export class mapCmpt extends ScrollItemCmpt {
    private index: number = 0;
    private avatarMarker: Node = null;

    onLoad() {
        // 绑定多个按钮回调，兼容两套命名
        for (let i = 1; i < 9; i++) {
            const fn = this.activateLevel.bind(this);
            this[`onSelectLevel${i}`] = fn;
            this[`onClick_${i}`] = fn;
        }
        super.onLoad();
        this.avatarMarker = this.viewList.get(PathMap.mapItem.local);
    }

    initData(pageIdx: number) {
        this.index = pageIdx;
        const mapRoot = this.pickMapRoot(pageIdx);
        const curLevel = App.gameLogic.curLevel;
        // 顺序渲染 1..8 的关卡项
        for (let slot = 1; slot <= 8; slot++) {
            const node = mapRoot.getChildByName(`${slot}`);
            this.renderLevelItem(node, this.toAbsIndex(pageIdx, slot), curLevel);
        }
    }

    private toAbsIndex(pageIdx: number, slot: number) { return (pageIdx - 1) * 8 + slot; }

    private pickMapRoot(pageIndex: number): Node {
        // pageIndex: 1-based, 对应 map1..map8
        const which = pageIndex % 8 === 0 ? 8 : pageIndex % 8;
        let chosen: Node = null;
        for (const child of this.node.children) {
            const on = (child.name === `map${which}`);
            child.active = on;
            if (on) chosen = child;
        }
        return chosen || this.node;
    }

    private renderLevelItem(item: Node, absIdx: number, curLevel: number) {
        if (!item) return;
        CocosHelper.updateLabelText(getChild(item, 'levelLabel'), absIdx);
        const sp = item.getComponent(Sprite);
        if (sp) sp.grayscale = absIdx > curLevel;
        // 将关卡按钮缩放到 0.9 倍（仅设置一次）
        if (!item['_scaleSet']) {
            item.setScale(0.9, 0.9, 1);
            item['_scaleSet'] = true;
        }
        this.updateStars(item, absIdx);
    }

    private updateStars(levelNode: Node, levelIndex: number) {
        const curLevel = App.gameLogic.curLevel;
        const starNum = Number(LevelConfig.getLevelStar(levelIndex) || 0);

        // 只要玩过（levelIndex < curLevel）就显示星星
        const visible = levelIndex < curLevel;
        for (let n = 1; n <= 3; n++) {
            const star = levelNode.getChildByName(`star${n}`);
            if (!star) continue;
            star.active = visible;
            if (visible) {
                const sNode = getChild(star, 'selectOn');
                if (sNode) sNode.active = n <= starNum;
            }
        }

        // 当前关卡显示头像
        if (levelIndex === curLevel) {
            const ui = this.node.getComponent(UITransform);
            if (ui && this.avatarMarker) {
                const pos = ui.convertToNodeSpaceAR(levelNode.worldPosition);
                this.avatarMarker.active = true;
                this.avatarMarker.setPosition(v3(pos.x, pos.y + 60, 1));
                this.updateLocalAvatar();
            }
        }
    }

    activateLevel(item: Node) {
        App.audio.play('ui_touch_feedback');
        const cur = App.gameLogic.curLevel;
        const idx = this.toAbsIndex(this.index, Number(item.name));
        if (idx > cur) {
            App.view.showMsgTips("请先完成前面的关卡");
            return;
        }
        App.view.openView(ViewName.Single.eChallengeView, idx);
    }

    /** 更新地图标记头像 */
    updateLocalAvatar() {
        if (this.avatarMarker && App.user?.rankData) {
            CocosHelper.updateUserHeadSpriteAsync(this.avatarMarker, App.user.rankData.icon);
        }
    }
}
