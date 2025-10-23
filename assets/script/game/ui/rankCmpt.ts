import { _decorator, Component, Node } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ScrollViewCmpt } from '../../base/scrollViewCmpt';
import { RankData } from '../../definitions/enumConst';
import { EventName } from '../../definitions/eventName';
import { LevelConfig } from '../../definitions/levelConfig';
import { RankConfig } from '../../definitions/rankConfig';
import { App } from '../../core/app';
import { Net } from '../../net/net';
import { Router } from '../../net/routers';
import { GlobalFuncHelper } from '../../helpers/globalFuncHelper';
import { rankItemCmpt } from './item/rankItemCmpt';
import { PathMap } from '../../definitions/pathMap';
const { ccclass, property } = _decorator;

@ccclass('rankCmpt')
export class RankCmpt extends BaseViewCmpt {
    private listView: ScrollViewCmpt = null; // 私有成员命名保持差异化
    onLoad() {
        super.onLoad();
        this.listView = this.viewList.get(PathMap.rank.scroll).getComponent(ScrollViewCmpt);
        App.event.on(EventName.User.InfoUpdate, this.onUserInfoUpdate, this);
        this.initData();
    }

    /**
     * 用户信息更新处理
     */
    onUserInfoUpdate(data: any) {
        console.log('排行榜收到用户信息更新:', data);
        // 重新初始化排行榜数据以反映用户名变更
        this.initData();
    }

    onDestroy() {
        super.onDestroy();
        App.event.off(EventName.User.InfoUpdate, this);
    }

    initData() { this.refreshRankList(); }

    refreshRankList() { this.setRankList([this.getSelfEntry()]); }

    private getSelfEntry(): RankData {
        const { name } = App.user.rankData;
        return {
            star: GlobalFuncHelper.getGold(),
            id: 0,
            level: LevelConfig.getCurLevel(),
            icon: GlobalFuncHelper.getIcon(),
            name: name || "Summer",
            time: "",
            rank: 0,
        };
    }

    setRankList(list?: RankData[]) {
        let arr = RankConfig.getData();
        if (list) arr = arr.concat(list);
        arr = this.computeRanks(arr);
        this.ensureScrollView();
        this.listView.initData({ list: arr, target: this });
        this.listView.scrollToTop(1);
    }

    private computeRanks(items: RankData[]): RankData[] {
        // 以等级降序排名，并标注 rank 字段
        const arr = items.slice().sort((a, b) => b.level - a.level);
        arr.forEach((it, i) => (it.rank = i + 1));
        return arr;
    }

    private ensureScrollView() {
        if (!this.listView) {
            this.listView = this.viewList.get(PathMap.rank.scroll).getComponent(ScrollViewCmpt);
        }
    }
}


