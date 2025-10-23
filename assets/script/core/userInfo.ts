import { sys } from "cc";
import { RankData } from "../definitions/enumConst";
import { EventName } from "../definitions/eventName";
import { Router } from "../net/routers";
import { GlobalFuncHelper } from "../helpers/globalFuncHelper";
import { DataStore, DataKey } from "../helpers/dataStore";
import { App } from "./app";
import { SingletonClass } from "./InstanceManager";

/**
 * 用户管理
 */
export class UserInfo extends SingletonClass<UserInfo> implements UserInfo {
    /** 排行数据 */
    public rankData: RankData = {
        star: 0,
        id: 0,
        level: 0,
        icon: GlobalFuncHelper.getIcon(),
        name: "",
        gold: 0,
        rank: 0,
        time: "",
    }

    public pid: number = 0;

    public updateRankData(data: RankData) {
        if (!data) return;
        // 返回新对象，避免外部持有旧引用产生不可预期修改
        this.rankData = { ...this.rankData, ...data } as RankData;
    }

    init(...args: any[]): void {
        this._initDefaultName();
        this._bindEvents();
        this._emitInitialUpdate();
    }

    private _initDefaultName() {
        // 设置默认用户名，如果微信授权成功会被替换
        this.rankData.name = "Summer";
        const savedName = DataStore.getData(DataKey.USER_NAME);
        if (typeof savedName === 'string' && savedName.trim() !== '') {
            this.rankData.name = savedName;
        }
    }

    private _bindEvents() {
        App.event.on(Router.rut_login, this.evtLogin, this);
        App.event.on(EventName.User.InfoUpdate, this.onUserInfoUpdate, this);
    }

    private _emitInitialUpdate() {
        setTimeout(() => {
            console.log('UserInfo 初始化完成，用户名:', this.rankData.name);
            App.event.emit(EventName.User.InfoUpdate, { name: this.rankData.name });
        }, 100);
    }

    /**
     * 用户信息更新事件处理
     * @param data 用户信息数据
     */
    onUserInfoUpdate(data: any): void {
        if (data && typeof data.name === 'string') {
            this.rankData.name = data.name;
            // 保存到本地存储
            DataStore.setData(DataKey.USER_NAME, data.name);
            console.log('用户名已更新:', data.name);
        }
    }

    evtLogin(data) {
        this.pid = data?.msg?.user?.pid ?? 0;
        console.log('pid:', this.pid);
    }
}//电子邮件zheliyo@qq.com
//官网https://zheliyo.com
