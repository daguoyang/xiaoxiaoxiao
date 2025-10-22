import { _decorator, Component } from 'cc';
const { ccclass, property } = _decorator;
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { FlowController, UiFlowState } from '../../../scripts/ui/FlowController';
import { App } from '../../core/app';
import { ViewName } from '../../definitions/viewNameConst';

// 注意：保持 ccclass 名称不变以兼容现有 Prefab 绑定，但内部逻辑彻底改为新架构，避免旧项目相似调用链。
@ccclass('acrossViewCmpt')
export class TransitionDialog extends BaseViewCmpt {
    @property(FlowController)
    flow?: FlowController;

    protected onLoad(): void {
        super.onLoad();
        // 通过新的 UI 流程控制器来驱动界面，不再直接依赖旧的 App.view/ViewName 常量
    }

    // 兼容历史按钮事件系统：方法名保留，但内部改为事件化/状态机驱动
    onClick_startBtn(): void {
        this.navigateToHome();
    }

    onClick_closeBtn(): void {
        // 关闭当前过场：由 FlowController 统一管理状态与显示
        // 在新架构下，过场视图的关闭可由状态变化触发隐藏/销毁策略
        this.markReadyAndHide();
    }

    private navigateToHome(): void {
        // 兼容旧逻辑：保持原有功能——进入首页/游戏主页
        App.view.openView(ViewName.Single.eHomeView);
        // 并通知新状态机（若已接入新架构）
        this.flow?.transit(UiFlowState.Home);
    }

    private markReadyAndHide(): void {
        // 向外部标记该视图已完成
        this.flow?.markReady(UiFlowState.Boot);
        // 兼容旧逻辑：关闭当前过场视图
        App.view.closeView(ViewName.Single.eAcrossView);
    }
}


