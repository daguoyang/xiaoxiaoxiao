import { sys } from "cc";
import { RankData } from "../definitions/enumConst";
import { EventName } from "../definitions/eventName";
import { Router } from "../net/routers";
import { GlobalFuncHelper } from "../helpers/globalFuncHelper";
import { DataStore as StorageHelper, DataKey as StorageHelperKey } from "../helpers/dataStore";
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
        this.rankData = data;
    }

    init(...args: any[]): void {
        // 设置默认用户名，如果微信授权成功会被替换
        this.rankData.name = "Summer";

        // 尝试从本地存储获取用户名
        const savedName = StorageHelper.getItem(StorageHelperKey.USER_NAME);
        if (savedName && savedName !== "") {
            this.rankData.name = savedName;
        }

        App.event.on(Router.rut_login, this.evtLogin, this);

        // 监听用户信息更新事件
        App.event.on(EventName.User.InfoUpdate, this.onUserInfoUpdate, this);

        // 初始化完成后立即触发一次用户信息更新事件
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
        if (data && data.name) {
            this.rankData.name = data.name;
            // 保存到本地存储
            StorageHelper.setItem(StorageHelperKey.USER_NAME, data.name);
            console.log('用户名已更新:', data.name);
        }
    }

    evtLogin(data) {
        this.pid = data.msg.user.pid;
        console.log('-------------------- pid -------------------');
        console.log('-------------------- pid -------------------');
        console.log('-------------------- pid -------------------');
        console.log(this.pid);
    }
}//电子邮件zheliyo@qq.com
//官网https://zheliyo.com
