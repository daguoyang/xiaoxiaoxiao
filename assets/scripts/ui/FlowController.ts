// 新版 UI 流程控制器（避免与旧架构重名与同路径）
import { _decorator, Component, EventTarget } from 'cc';
const { ccclass, property } = _decorator;

export enum UiFlowState {
  Boot = 'Boot',
  Home = 'Home',
  Loading = 'Loading',
  InGame = 'InGame',
  Result = 'Result',
}

export interface UiFlowEventMap {
  'flow:to': UiFlowState;
  'flow:ready': UiFlowState;
}

@ccclass('FlowController')
export class FlowController extends Component {
  private _state: UiFlowState = UiFlowState.Boot;
  private _bus = new EventTarget();

  public get state(): UiFlowState {
    return this._state;
  }

  onLoad() {
    // 初始状态改为 Boot，避免旧项目的 Home/Loading 既定流程
    this._state = UiFlowState.Boot;
  }

  public on<T extends keyof UiFlowEventMap>(type: T, cb: (p: UiFlowEventMap[T]) => void, target?: any) {
    this._bus.on(type as string, cb as any, target);
  }

  public off<T extends keyof UiFlowEventMap>(type: T, cb: (p: UiFlowEventMap[T]) => void, target?: any) {
    this._bus.off(type as string, cb as any, target);
  }

  public transit(to: UiFlowState) {
    if (this._state === to) return;
    this._state = to;
    this._bus.emit('flow:to', to);
  }

  public markReady(state: UiFlowState) {
    this._bus.emit('flow:ready', state);
  }
}

