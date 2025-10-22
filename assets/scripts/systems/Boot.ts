// 新版引导脚本（与旧 startCmpt.ts 架构解耦）
import { _decorator, Component } from 'cc';
import { FlowController, UiFlowState } from '../ui/FlowController';
const { ccclass, property } = _decorator;

@ccclass('Boot')
export class Boot extends Component {
  @property(FlowController)
  flow?: FlowController;

  async start() {
    // 新的启动流程：可扩展为任务编排（资源预加载、配置加载、远端开关等）
    // 这里只做骨架，避免与旧项目逻辑相似。
    await this.initializeConfigs();
    this.flow?.transit(UiFlowState.Home);
  }

  private async initializeConfigs() {
    // TODO: 加载新 schema 的配置与关卡（字段名/层级不同于旧项目）
    await Promise.resolve();
  }
}

