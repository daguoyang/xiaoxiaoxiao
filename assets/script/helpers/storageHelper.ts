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

    // 新增：刷新与锤子道具计数
    readonly ToolRefresh = "ToolRefresh";
    readonly ToolHammer = "ToolHammer";

    readonly BombHor = "BombHor";
    readonly BombVer = "BombVer";
    readonly BombBomb = "BombBomb";
    readonly BombAllSame = "BombAllSame";

    readonly HeartRecoverTime = "HeartRecoverTime";

    // Daily task keys
    readonly Task_LastReset = 'Task_LastReset';
    readonly Task_Sign_Done = 'Task_Sign_Done';
    readonly Task_Level_Count = 'Task_Level_Count';
    readonly Task_Level_Done = 'Task_Level_Done';
    readonly Task_Tool_Count = 'Task_Tool_Count';
    readonly Task_Tool_Done = 'Task_Tool_Done';
    readonly Task_Share_Done = 'Task_Share_Done';
}

class StorageHelperCompat {
    initData() {
        const SK = StorageHelperKey;
        const ensure = (key: string, val: any, isBool = false) => {
            if (this.getData(key) === undefined || this.getData(key) === null) {
                isBool ? this.setBooleanData(key, !!val) : this.setData(key, val);
            }
        };

        // bool defaults
        ensure(SK.Music_Status, true, true);
        ensure(SK.Music_Eff_Status, true, true);
        ensure(SK.Zhen_Dong_Status, true, true);

        // numeric defaults
        ensure(SK.Icon, 1);
        ensure(SK.Gold, 500);
        ensure(SK.StarBoxIndex, 0);
        ensure(SK.Heart, 5);

        if (!this.getData(SK.Level)) {
            this.setData(SK.Level, 1);
            App.gameLogic.curLevel = 1;
        }

        [SK.RefreshTools, SK.ToolTime, SK.ToolReturn].forEach(k => ensure(k, 4));
        // 新增道具默认值（可按需调整）
        ensure(SK.ToolRefresh, 2);
        ensure(SK.ToolHammer, 2);
        [SK.BombHor, SK.BombVer, SK.BombBomb, SK.BombAllSame].forEach(k => ensure(k, 3));
    }

    getBooleanData(key: string, fallback?: any) {
        const raw = this.getData(key);
        if (raw === undefined || raw === null) return !!fallback;
        return !!+raw;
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
        if (raw === null || raw === undefined || raw === '') return fallback;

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
            const data = typeof value === 'string' ? value : JSON.stringify(value);
            sys.localStorage.setItem(key, data);
        } catch {
            PrintError(`解析失败, data=${value}`);
        }
    }
}

export const StorageHelper = new StorageHelperCompat();
export const StorageHelperKey = new LocalStorageKeys();
