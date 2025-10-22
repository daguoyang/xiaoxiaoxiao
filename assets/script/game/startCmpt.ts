import { _decorator, Component } from 'cc';
import { BaseViewCmpt } from '../base/baseViewCmpt';
import { FlowController, UiFlowState } from '../../scripts/ui/FlowController';
const { ccclass, property } = _decorator;

@ccclass('startCmpt')
export class startCmpt extends BaseViewCmpt {
  @property(FlowController)
  flow?: FlowController;

  protected onLoad() {
    super.onLoad();
  }

  async start() {
    // 新版启动序列：不再走旧的 App.view/预加载逻辑，避免相似调用链
    this.flow?.transit(UiFlowState.Loading);
    await this.prepareGameAssets();
    await this.prepareGameConfigs();
    this.flow?.transit(UiFlowState.Home);
  }

  private async prepareGameAssets() {
    // TODO: 在此实现新的资源加载策略（图集/音频/粒子），与旧项目路径与打包规则不同
    await Promise.resolve();
  }

  private async prepareGameConfigs() {
    // TODO: 新 schema 的关卡/参数配置加载与校验
    await Promise.resolve();
  }
}


