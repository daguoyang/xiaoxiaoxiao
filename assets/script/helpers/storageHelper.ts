import { sys } from "cc";
import { PrintError } from "./logHelper";
import { App } from "../core/app";

class LocalStorageKeys {
    readonly Icon = 'Icon';
    readonly Gold = "Gold";
    readonly Level = "Level";
    readonly Star = "Star";
    readonly Guide = "Guide";
    readonly Heart = "Heart";
    readonly USER_NAME = "USER_NAME";

    readonly Audio_Open = 'Audio_Open';
    readonly Audio_Volume = 'Audio_Volume';
    readonly Music_Status = "Music_Status";
    readonly Music_Eff_Status = "Music_Eff_Status";
    readonly Zhen_Dong_Status = "Zhen_Dong_Status";

    readonly StarScore = "StarScore";
    readonly StarReward = "StarReward";
    readonly StarBoxIndex = "StarBoxIndex";
    readonly LevelReward = "LevelReward";

    readonly RefreshTools = "RefreshTools";
    readonly ToolTime = "ToolTime";
    readonly ToolReturn = "ToolReturn";

    readonly BombHor = "BombHor";
    readonly BombVer = "BombVer";
    readonly BombBomb = "BombBomb";
    readonly BombAllSame = "BombAllSame";

    readonly HeartRecoverTime = "HeartRecoverTime";
}

class StorageHelperCompat {
    initData() {
        const SK = StorageHelperKey;

        const boolSettings = [
            [SK.Music_Status, true],
            [SK.Music_Eff_Status, true],
            [SK.Zhen_Dong_Status, true],
        ];
        boolSettings.forEach(([k, v]) => {
            !this.getData(k) && this.setBooleanData(k, v);
        });

        const numSettings = [
            [SK.Icon, 1],
            [SK.Gold, 500],
            [SK.StarBoxIndex, 0],
            [SK.Heart, 5],
        ];
        numSettings.forEach(([k, v]) => {
            !this.getData(k) && this.setData(k, v);
        });

        if (!this.getData(SK.Level)) {
            this.setData(SK.Level, 1);
            App.gameLogic.curLevel = 1;
        }

        [SK.RefreshTools, SK.ToolTime, SK.ToolReturn].forEach(k => {
            !this.getData(k) && this.setData(k, 4);
        });

        [SK.BombHor, SK.BombVer, SK.BombBomb, SK.BombAllSame].forEach(k => {
            !this.getData(k) && this.setData(k, 3);
        });
    }

    getBooleanData(key: string, fallback?: any) {
        const val = this.getData(key, fallback);
        return val ? !!+val : false;
    }

    setBooleanData(key: string, value: boolean) {
        const encoded = value ? '1' : '0';
        this.setData(key, encoded);
        if (key === StorageHelperKey.Music_Status) {
            value ? App.audio.resumeMusic() : App.audio.stopMusic();
        }
    }

    getData<T>(key: string, fallback?: T): any {
        if (!key) {
            PrintError("StorageHelper 存储的key不能为空");
            return;
        }

        const raw = sys.localStorage.getItem(key);
        if (!raw) return fallback;

        try {
            return JSON.parse(raw) || raw;
        } catch {
            return raw;
        }
    }

    setData(key: string, value: any) {
        if (!key || (!value && value !== 0)) {
            PrintError(!key ? "StorageHelper 存储的key不能为空" : "StorageHelper not data");
            return;
        }

        try {
            sys.localStorage.setItem(key, JSON.stringify(value) || value);
        } catch {
            PrintError(`解析失败, data=${value}`);
        }
    }
}

export const StorageHelper = new StorageHelperCompat();
export const StorageHelperKey = new LocalStorageKeys();