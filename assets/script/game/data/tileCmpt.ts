import { _decorator } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
const { ccclass, property } = _decorator;

@ccclass('TileCmpt')
export class TileCmpt extends BaseViewCmpt {
    /** 颜色类型 */
    // 保留占位，后续可注入数据与渲染逻辑（不影响现有功能）
    protected _kind: number = -1;
    public setKind(k: number) { this._kind = k; }
}
