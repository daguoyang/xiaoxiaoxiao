import { PowerUpType, Bomb } from "../definitions/enumConst";
import { ViewName } from "../definitions/viewNameConst";
import { App } from "../core/app";
import { DataStore, DataKey } from "./dataStore";

/**
 * 全局函数，复用多的功能函数独立出来
 */
class Helper {
    private debugInfo: string[] = [];
    private index: number = 0;

    /** debug info */
    pushDebugInfo(str: string) {
        this.debugInfo.push(str);
        if (this.debugInfo.length > 10000) {
            this.debugInfo.shift();
        }
    }

    getDebugInfo(): string[] {
        return this.debugInfo;
    }

    clearDebugInfo() {
        this.debugInfo.splice(0);
    }


    /** create and get index */
    public getTileIndex() {
        return this.index++;
    }

    /** 获取指定等级的星数 */
    getStarScore(lv?: number) {
        return +DataStore.getData(DataKey.StarScore, 0);
    }

    /** 设置指定等级的星数 */
    setStarScore(lv: number, score: number) {
        const cur = this.getStarScore();
        return DataStore.setData(DataKey.StarScore, cur + score);
    }

    /** 是否已领星级宝箱 */
    getStarReward(lv: number): boolean {
        return DataStore.getBooleanData(DataKey.StarReward + lv, false);

    }

    /** 设置已领取星级宝箱 */
    setStarReward(lv: number) {
        return DataStore.setBooleanData(DataKey.StarReward + lv, true);
    }

    /** 是否已领等级宝箱 */
    getLevelReward(lv: number): boolean {
        return false
    }

    /** 设置已领取等级宝箱 */
    setStLevelward(lv: number) {
    }

    getGold() {
        return +DataStore.getData(DataKey.Gold);
    }

    setGold(gold: number) {
        let curent = +this.getGold();
        DataStore.setData(DataKey.Gold, (gold + curent) + "");
    }

    getIcon() {
        return +DataStore.getData(DataKey.Icon, 1);
    }

    setIcon(icon: number) {
        DataStore.setData(DataKey.Icon, String(icon));
    }
    getHeart() {
        let hert = +DataStore.getData(DataKey.Heart, 1);
        if (hert < 0) hert = 0;
        return hert;
    }

    setHeart(heart: number) {
        const num = this.getHeart() + heart;
        DataStore.setData(DataKey.Heart, String(num));
    }

    getBomb(type: Bomb) {
        switch (type) {
            case Bomb.hor:
                return +DataStore.getData(DataKey.BombHor, 3);
            case Bomb.ver:
                return +DataStore.getData(DataKey.BombVer, 3);
            case Bomb.bomb:
                return +DataStore.getData(DataKey.BombBomb, 3);
            case Bomb.allSame:
                return +DataStore.getData(DataKey.BombAllSame, 3);
        }
    }

    setBomb(type: Bomb, count: number) {
        const base = this.getBomb(type);
        const next = Math.max(0, base + count);
        const keyMap = {
            [Bomb.hor]: DataKey.BombHor,
            [Bomb.ver]: DataKey.BombVer,
            [Bomb.bomb]: DataKey.BombBomb,
            [Bomb.allSame]: DataKey.BombAllSame,
        } as const;
        const k = keyMap[type];
        if (k != null) DataStore.setData(k, String(next));
    }

    // ===================== 新增：刷新与锤子道具 =====================
    getRefreshTool() { return +DataStore.getData(DataKey.ToolRefresh, 0); }
    setRefreshTool(delta: number) {
        const next = Math.max(0, this.getRefreshTool() + delta);
        DataStore.setData(DataKey.ToolRefresh, String(next));
    }
    getHammerTool() { return +DataStore.getData(DataKey.ToolHammer, 0); }
    setHammerTool(delta: number) {
        const next = Math.max(0, this.getHammerTool() + delta);
        DataStore.setData(DataKey.ToolHammer, String(next));
    }

    /** 显示失败界面 */
    showLoseView() {
        App.view.openView(ViewName.Single.eloseView);
    }

}

export let GlobalFuncHelper = new Helper();




