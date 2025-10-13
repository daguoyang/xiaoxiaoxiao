import { PowerUpType, Bomb } from "../definitions/enumConst";
import { ViewName } from "../definitions/viewNameConst";
import { App } from "../core/app";
import { DataStore as StorageHelper, DataKey as StorageHelperKey } from "./dataStore";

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
        return +StorageHelper.getData(StorageHelperKey.StarScore, 0);
    }

    /** 设置指定等级的星数 */
    setStarScore(lv: number, score: number) {
        const cur = this.getStarScore();
        return StorageHelper.setData(StorageHelperKey.StarScore, cur + score);
    }

    /** 是否已领星级宝箱 */
    getStarReward(lv: number): boolean {
        return StorageHelper.getBooleanData(StorageHelperKey.StarReward + lv, false);

    }

    /** 设置已领取星级宝箱 */
    setStarReward(lv: number) {
        return StorageHelper.setBooleanData(StorageHelperKey.StarReward + lv, true);
    }

    /** 是否已领等级宝箱 */
    getLevelReward(lv: number): boolean {
        return false
    }

    /** 设置已领取等级宝箱 */
    setStLevelward(lv: number) {
    }

    getGold() {
        return +StorageHelper.getData(StorageHelperKey.Gold);
    }

    setGold(gold: number) {
        let curent = +this.getGold();
        StorageHelper.setData(StorageHelperKey.Gold, (gold + curent) + "");
    }

    getIcon() {
        return +StorageHelper.getData(StorageHelperKey.Icon, 1);
    }

    setIcon(icon: number) {
        StorageHelper.setData(StorageHelperKey.Icon, String(icon));
    }
    getHeart() {
        let hert = +StorageHelper.getData(StorageHelperKey.Heart, 1);
        if (hert < 0) hert = 0;
        return hert;
    }

    setHeart(heart: number) {
        const num = this.getHeart() + heart;
        StorageHelper.setData(StorageHelperKey.Heart, String(num));
    }

    getBomb(type: Bomb) {
        switch (type) {
            case Bomb.hor:
                return +StorageHelper.getData(StorageHelperKey.BombHor, 3);
            case Bomb.ver:
                return +StorageHelper.getData(StorageHelperKey.BombVer, 3);
            case Bomb.bomb:
                return +StorageHelper.getData(StorageHelperKey.BombBomb, 3);
            case Bomb.allSame:
                return +StorageHelper.getData(StorageHelperKey.BombAllSame, 3);
        }
    }

    setBomb(type: Bomb, count: number) {
        const base = this.getBomb(type);
        const next = Math.max(0, base + count);
        const keyMap = {
            [Bomb.hor]: StorageHelperKey.BombHor,
            [Bomb.ver]: StorageHelperKey.BombVer,
            [Bomb.bomb]: StorageHelperKey.BombBomb,
            [Bomb.allSame]: StorageHelperKey.BombAllSame,
        } as const;
        const k = keyMap[type];
        if (k != null) StorageHelper.setData(k, String(next));
    }

    /** 显示失败界面 */
    showLoseView() {
        App.view.openView(ViewName.Single.eloseView);
    }

}

export let GlobalFuncHelper = new Helper();




