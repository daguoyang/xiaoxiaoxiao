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
import { StorageHelper, StorageHelperKey } from '../../helpers/storageHelper';
import { rankItemCmpt } from './item/rankItemCmpt';
const { ccclass, property } = _decorator;

@ccclass('rankCmpt')
export class RankCmpt extends BaseViewCmpt {
    private scrollView: ScrollViewCmpt = null;
    onLoad() {
        super.onLoad();
        this.scrollView = this.viewList.get('rankScroll').getComponent(ScrollViewCmpt);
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

    initData() { this.evtRankList(null); }

    evtRankList(_: any) {
        const entry = this.buildSelfRankEntry();
        this.setRankList([entry]);
    }

    private buildSelfRankEntry(): RankData {
        const userName = App.user.rankData.name || "Summer";
        return {
            star: GlobalFuncHelper.getGold(),
            id: 0,
            level: LevelConfig.getCurLevel(),
            icon: GlobalFuncHelper.getIcon(),
            name: userName,
            time: "",
            rank: 0,
        };
    }

    setRankList(list?: RankData[]) {
        let arr = RankConfig.getData();
        if (list) arr = arr.concat(list);
        arr.sort((a, b) => b.level - a.level);
        arr.forEach((it, i) => it.rank = i + 1);
        this.ensureScrollView();
        this.scrollView.initData({ list: arr, target: this });
        this.scrollView.scrollToTop(1);
    }

    private ensureScrollView() {
        if (!this.scrollView) {
            this.scrollView = this.viewList.get('rankScroll').getComponent(ScrollViewCmpt);
        }
    }
}


