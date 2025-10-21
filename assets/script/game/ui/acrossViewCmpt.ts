import { _decorator, Component, Node } from 'cc';
const { ccclass, property } = _decorator;
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
@ccclass('acrossViewCmpt')
export class TransitionDialog extends BaseViewCmpt {
    onLoad() {
        super.onLoad();
    }

    // 加载扩展数据并关闭加载界面
    loadExtraData() {
        App.view.closeView(ViewName.Single.eLoadingView);

    }

    // 兼容历史按钮事件系统
    onClick_startBtn() {
        this.performNavigation();
    }

    onClick_closeBtn() {
        // 通过视图管理器正确关闭，确保从allView Map中删除
        App.view.closeView(ViewName.Single.eAcrossView);
    }

    // 执行场景导航
    performNavigation() {
        App.view.openView(ViewName.Single.eHomeView);
    }
}


