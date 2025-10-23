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
    private inited = false;
    onLoad() {
        super.onLoad();
        this.listView = this.viewList.get(PathMap.rank.scroll).getComponent(ScrollViewCmpt);
        App.event.on(EventName.User.InfoUpdate, this.onUserInfoUpdate, this);
        this.initData();
        this.inited = true;
    }

    onDisable() {
        // 防重复注册，避免隐藏/显示过程中重复绑定
        App.event.off(EventName.User.InfoUpdate, this);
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
        const u = App.user?.rankData;
        const name = u?.name || "Summer";
        const level = LevelConfig.getCurLevel();
        return { star: GlobalFuncHelper.getGold(), id: 0, level, icon: GlobalFuncHelper.getIcon(), name, time: "", rank: 0 } as RankData;
    }

    setRankList(list?: RankData[]) {
        const data = this._composeRankData(list);
        this.ensureScrollView();
        this.listView.initData({ list: data, target: this });
        this.listView.scrollToTop(1);
    }

    private _composeRankData(extra?: RankData[]): RankData[] {
        const base = RankConfig.getData();
        const merged = extra ? base.concat(extra) : base.slice();
        return this.computeRanks(merged);
    }

    private computeRanks(items: RankData[]): RankData[] {
        // 降序排序并返回新数组（避免原地修改）
        const sorted = Array.from(items).sort((a, b) => (b.level - a.level));
        return sorted.map((it, i) => ({ ...it, rank: i + 1 }));
    }

    private ensureScrollView() {
        if (this.listView) return;
        const node = this.viewList.get(PathMap.rank.scroll);
        this.listView = node ? node.getComponent(ScrollViewCmpt) : null;
    }
}


