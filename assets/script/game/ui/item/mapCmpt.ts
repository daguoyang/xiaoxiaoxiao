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
        for (let i = 1; i < 9; i++) {
            this[`onSelectLevel${i}`] = this.activateLevel.bind(this);
            // 兼容按钮绑定系统
            this[`onClick_${i}`] = this.activateLevel.bind(this);
        }
        super.onLoad();
        this.avatarMarker = this.viewList.get(PathMap.mapItem.local);
    }

    initData(i: number) {
        this.index = i;
        const curMap = this.pickMapRoot(i);
        const lv = App.gameLogic.curLevel;
        for (let m = 1; m < 9; m++) {
            const item = curMap.getChildByName(`${m}`);
            const absIdx = (i - 1) * 8 + m;
            this.renderLevelItem(item, absIdx, lv);
        }
    }

    private pickMapRoot(pageIndex: number): Node {
        const mapIndex = pageIndex % 8 === 0 ? 8 : pageIndex % 8;
        let chosen: Node = null;
        this.node.children.forEach(item => {
            item.active = (item.name === `map${mapIndex}`);
            if (item.active) chosen = item;
        });
        return chosen || this.node;
    }

    private renderLevelItem(item: Node, absIdx: number, curLevel: number) {
        if (!item) return;
        CocosHelper.updateLabelText(getChild(item, 'levelLabel'), absIdx);
        item.getComponent(Sprite).grayscale = absIdx > curLevel;
        // 将关卡按钮缩放到 0.9 倍
        if (!item['_scaleSet']) {
            item.setScale(0.9, 0.9, 1);
            item['_scaleSet'] = true;
        }
        this.updateStars(item, absIdx);
    }

    private updateStars(starNode: Node, idx: number) {
        let lv = App.gameLogic.curLevel;
        let starNum = +LevelConfig.getLevelStar(idx) || 0;

        // 核心修复：只要关卡已玩过（idx < lv）就显示星星，不管星数多少
        let shouldShowStars = idx < lv;

        // 添加防御性检查
        for (let n = 1; n < 4; n++) {
            const starNodeChild = starNode.getChildByName(`star${n}`);
            if (starNodeChild) {
                starNodeChild.active = shouldShowStars;

                // 设置星星的显示状态（亮星/暗星）
            if (shouldShowStars) {
                const sNode = getChild(starNodeChild, 'selectOn');
                if (sNode) sNode.active = n <= starNum;
            }
            }
        }

        // 当前关卡显示头像
        if (idx == lv) {
            let pos = this.node.getComponent(UITransform).convertToNodeSpaceAR(starNode.worldPosition);
            this.avatarMarker.active = true;
            this.avatarMarker.setPosition(v3(pos.x, pos.y + 60, 1));
            this.updateLocalAvatar();
        }
    }

    activateLevel(item: Node) {
        App.audio.play('ui_touch_feedback');
        let lv = App.gameLogic.curLevel;
        let idx = (this.index - 1) * 8 + +item.name;
        if (idx > lv) {
            App.view.showMsgTips("请先完成前面的关卡");
            return;
        }
        App.view.openView(ViewName.Single.eChallengeView, idx);
    }

    /** 更新地图标记头像 */
    updateLocalAvatar() {
        if (this.avatarMarker && App.user && App.user.rankData) {
            CocosHelper.updateUserHeadSpriteAsync(this.avatarMarker, App.user.rankData.icon);
        }
    }
}
