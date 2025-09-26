import { _decorator } from 'cc';
import { BaseViewCmpt } from '../base/baseViewCmpt';
const { ccclass } = _decorator;

@ccclass('startCmpt')
export class startCmpt extends BaseViewCmpt {
  // 轻量生命周期占位，保留行为与导出不变
  onLoad() {
    super.onLoad();
  }

  start() {}

  update(_dt: number) {}
}


