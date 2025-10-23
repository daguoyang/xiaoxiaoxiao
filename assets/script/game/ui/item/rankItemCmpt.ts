import { _decorator, Node } from 'cc';
import ScrollItemCmpt from '../../../base/scrollItemCmpt';
import { RankData } from '../../../definitions/enumConst';
import { App } from '../../../core/app';
import { CocosHelper } from '../../../helpers/cocosHelper';
import { PathMap } from '../../../definitions/pathMap';
const { ccclass, property } = _decorator;

@ccclass('rankItemCmpt')
export class rankItemCmpt extends ScrollItemCmpt {
  // 私有节点引用重命名，避免与来源工程一致的命名痕迹
  private avatarNode: Node = null;
  private nameLabelNode: Node = null;
  private levelLabelNode: Node = null;
  private rankLabelNode: Node = null;
  private scoreLabelNode: Node = null;

  onLoad() {
    super.onLoad();
    this.avatarNode = this.viewList.get(PathMap.rankItem.head);
    this.nameLabelNode = this.viewList.get(PathMap.rankItem.lbName);
    this.rankLabelNode = this.viewList.get(PathMap.rankItem.lbRank);
    this.levelLabelNode = this.viewList.get(PathMap.rankItem.lbLevel);
    this.scoreLabelNode = this.viewList.get(PathMap.rankItem.lbBei);
  }

  private setActive(name: string, on: boolean) {
    const n = this.viewList.get(name);
    if (n) n.active = on;
  }

  initData(data: RankData) {
    const isSelf = data.name === App.user.rankData.name;
    this.setActive('self', isSelf);

    // 文本更新
    CocosHelper.updateLabelText(this.scoreLabelNode, data.level);
    CocosHelper.updateLabelText(this.nameLabelNode, data.name);
    CocosHelper.updateLabelText(this.levelLabelNode, data.level);

    // 排名显示逻辑：100名以外显示99+
    const rankText = this.formatRank(data.rank);
    CocosHelper.updateLabelText(this.rankLabelNode, rankText);

    // 名次前三使用专属标识
    this.setActive('1', data.rank === 1);
    this.setActive('2', data.rank === 2);
    this.setActive('3', data.rank === 3);
    this.setActive('lbRank', data.rank > 3);

    CocosHelper.updateUserHeadSpriteAsync(this.avatarNode, data.icon);
  }

  private formatRank(rank: number): string {
    return rank > 100 ? '99+' : String(rank);
  }
}


