import { _decorator, Node } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
const { ccclass } = _decorator;

// 停用视图的最小占位实现（保留 @ccclass 名称以避免 Prefab 丢失脚本）
@ccclass('buyViewCmpt')
export class ShopController extends BaseViewCmpt {
  onLoad() { super.onLoad(); }
  loadExtraData() {}
  // 兼容旧事件绑定
  onClick_itemBtn(_btn: Node) {}
  onClick_closeBtn() { App.view.closeView(ViewName.Single.eBuyView); }
}
