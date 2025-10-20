import { _decorator, Node } from 'cc';
import ScrollItemCmpt from '../../../base/scrollItemCmpt';
import { RankData } from '../../../definitions/enumConst';
import { App } from '../../../core/app';
import { CocosHelper } from '../../../helpers/cocosHelper';
import { PathMap } from '../../../definitions/pathMap';
const { ccclass, property } = _decorator;

@ccclass('rankItemCmpt')
export class rankItemCmpt extends ScrollItemCmpt {
  private head: Node = null;
  private lbName: Node = null;
  private lbLevel: Node = null;
  private lbRank: Node = null;
  private lbBei: Node = null;

  onLoad() {
    super.onLoad();
    this.head = this.viewList.get(PathMap.rankItem.head);
    this.lbName = this.viewList.get(PathMap.rankItem.lbName);
    this.lbRank = this.viewList.get(PathMap.rankItem.lbRank);
    this.lbLevel = this.viewList.get(PathMap.rankItem.lbLevel);
    this.lbBei = this.viewList.get(PathMap.rankItem.lbBei);
  }

  private setActive(name: string, on: boolean) {
    const n = this.viewList.get(name);
    if (n) n.active = on;
  }

  initData(data: RankData) {
    const isSelf = data.name === App.user.rankData.name;
    this.setActive('self', isSelf);

    // 文本更新
    CocosHelper.updateLabelText(this.lbBei, data.level);
    CocosHelper.updateLabelText(this.lbName, data.name);
    CocosHelper.updateLabelText(this.lbLevel, data.level);

    // 排名显示逻辑：100名以外显示99+
    const rankText = data.rank > 100 ? '99+' : `${data.rank}`;
    CocosHelper.updateLabelText(this.lbRank, rankText);

    // 名次前三使用专属标识
    this.setActive('1', data.rank === 1);
    this.setActive('2', data.rank === 2);
    this.setActive('3', data.rank === 3);
    this.setActive('lbRank', data.rank > 3);

    CocosHelper.updateUserHeadSpriteAsync(this.head, data.icon);
  }
}


