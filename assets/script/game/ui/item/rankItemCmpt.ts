import { _decorator, Node, Label, Button, Color, UITransform, Graphics } from 'cc';
import ScrollItemCmpt from '../../../base/scrollItemCmpt';
import { RankData } from '../../../definitions/enumConst';
import { App } from '../../../core/app';
import { CocosHelper } from '../../../helpers/cocosHelper';
import { PathMap } from '../../../definitions/pathMap';
import { Tasks, DailyTaskState } from '../../../core/taskManager';
const { ccclass, property } = _decorator;

@ccclass('rankItemCmpt')
export class rankItemCmpt extends ScrollItemCmpt {
  // 私有节点引用重命名，避免与来源工程一致的命名痕迹
  private avatarNode: Node = null;
  private nameLabelNode: Node = null;
  private levelLabelNode: Node = null;
  private rankLabelNode: Node = null;
  private scoreLabelNode: Node = null;
  private signBtn: Node | null = null;
  private actionBtn: Node | null = null;
  private rewardMiniNode: Node | null = null;
  // ===== 可在 Creator 检查器里调的样式参数 =====
  @property({ tooltip: '保留 Creator 设置的字号和颜色（不被脚本覆盖）' })
  respectCreatorStyle: boolean = true;
  @property({ tooltip: '标题字体大小' })
  titleFontSize: number = 26;
  @property({ type: Color, tooltip: '标题颜色' })
  titleColor: Color = new Color(255, 250, 240, 255);

  @property({ tooltip: '奖励小字字体大小' })
  rewardFontSize: number = 18;
  @property({ type: Color, tooltip: '奖励小字颜色' })
  rewardColor: Color = new Color(255, 255, 200, 255);

  @property({ tooltip: '按钮文字大小' })
  buttonFontSize: number = 24;
  @property({ type: Color, tooltip: '按钮文字颜色' })
  buttonTextColor: Color = new Color(20, 50, 20, 255);

  @property({ tooltip: '按钮描边线宽' })
  buttonStrokeWidth: number = 3.5;
  @property({ type: Color, tooltip: '按钮描边颜色(含透明度)' })
  buttonStrokeColor: Color = new Color(255, 255, 255, 220);
  @property({ type: Color, tooltip: '按钮填充颜色(含透明度)' })
  buttonFillColor: Color = new Color(255, 255, 255, 30);
  @property({ tooltip: '按钮圆角' })
  buttonCornerRadius: number = 14;

  onLoad() {
    super.onLoad();
    this.avatarNode = this.viewList.get(PathMap.rankItem.head);
    this.nameLabelNode = this.viewList.get(PathMap.rankItem.lbName);
    this.rankLabelNode = this.viewList.get(PathMap.rankItem.lbRank);
    this.levelLabelNode = this.viewList.get(PathMap.rankItem.lbLevel);
    this.scoreLabelNode = this.viewList.get(PathMap.rankItem.lbBei);
    // 标记这些节点跳过主题系统的颜色覆盖
    [this.nameLabelNode, this.levelLabelNode, this.scoreLabelNode].forEach(n => { if (n) (n as any)['__skipTheme'] = true; });

    // 即刻响应“分享完成”事件：不等列表整体刷新也把按钮文字改成“领取”
    try {
      const updateShareBtn = () => {
        const btn = this.viewList.get(PathMap.rankItem.lbBei);
        if (!btn) return;
        const setAll = (txt: string) => {
          const labels: Label[] = [];
          const mine = btn.getComponent(Label); if (mine) labels.push(mine);
          const stack = [...btn.children];
          while (stack.length) { const n = stack.pop(); if (!n) break; const l = n.getComponent(Label); if (l) labels.push(l); if (n.children?.length) stack.push(...n.children); }
          labels.forEach(l => { l.string = txt; });
        };
        // 切换文字
        setAll('领取');
        // 重新绑定点击为“领取”
        const rightBtn = btn.getComponent(Button) || btn.addComponent(Button);
        btn.off(Button.EventType.CLICK);
        btn.on(Button.EventType.CLICK, async () => {
          const ok = (await import('../../../core/taskManager')).Tasks.claim('share1');
          App.view.showMsgTips(ok ? '领取成功，道具各+1' : '已领取');
          this.refreshTasksView();
        });
      };
      App.event.on('Task.ShareDone', updateShareBtn, this);
    } catch {}
  }

  private setActive(name: string, on: boolean) {
    const n = this.viewList.get(name);
    if (n) n.active = on;
  }

  initData(data: RankData | (DailyTaskState & { kind?: 'task' })) {
    // 任务模式
    if ((data as any).title && (data as any).desc) {
      const t = data as DailyTaskState;
      // 标题、描述、奖励（两行布局：标题 + 描述/进度；奖励右置/同行）
      const nameLabel = this.nameLabelNode?.getComponent(Label);
      const descLabel = this.levelLabelNode?.getComponent(Label);
      const rewardLabel = this.scoreLabelNode?.getComponent(Label);
      const stateLabel = this.rankLabelNode?.getComponent(Label);

      const prog = `${Math.min(t.progress, t.total)}/${t.total}`;
      const tr = this.node.getComponent(UITransform);
      const width = tr ? tr.width : 560;
      const leftX = -width / 2 + 120; // 标题/描述左起点
      const textMaxW = Math.max(200, width * 0.52);

      if (nameLabel) {
        nameLabel.string = t.title;
        if (!this.respectCreatorStyle) {
          nameLabel.fontSize = this.titleFontSize;
          nameLabel.color = this.titleColor;
        }
      } else {
        CocosHelper.updateLabelText(this.nameLabelNode, t.title);
      }

      // 取消左侧“进度”展示，复用该标签用于标题后的奖励小字（保持 prefab 布局，供 Creator 手调）
      if (descLabel) {
        descLabel.string = this.getRewardMiniText(t);
        if (!this.respectCreatorStyle) {
          descLabel.fontSize = this.rewardFontSize;
          descLabel.color = this.rewardColor;
        }
        this.levelLabelNode.active = true;
      }

      // 复用原右侧“lbBei”节点作为按钮容器，避免新节点在某些布局下被遮挡
      const rightBtnNode = this.scoreLabelNode;
      let rightLabel = rightBtnNode?.getComponent(Label);
      if (!rightLabel) rightLabel = rightBtnNode.addComponent(Label);
      const rightUT = rightBtnNode.getComponent(UITransform) || rightBtnNode.addComponent(UITransform);
      if (!rightUT.width || !rightUT.height) rightUT.setContentSize(120, 44);
      const rightBtn = rightBtnNode.getComponent(Button) || rightBtnNode.addComponent(Button);
      // 底图子节点（避免与 Label 混绘导致不可见）
      let bg = rightBtnNode.getChildByName('btnBg');
      if (!bg) {
        bg = new Node('btnBg');
        rightBtnNode.addChild(bg);
        bg.setSiblingIndex(0);
      }
      const bgUT = bg.getComponent(UITransform) || bg.addComponent(UITransform);
      bgUT.setContentSize((rightUT.width || 120) + 12, (rightUT.height || 44) + 8);
      const g = bg.getComponent(Graphics) || bg.addComponent(Graphics);
      g.clear();
      g.lineWidth = this.buttonStrokeWidth;
      g.strokeColor = this.buttonStrokeColor as any;
      g.fillColor = this.buttonFillColor as any;
      g.roundRect(-bgUT.width/2, -bgUT.height/2, bgUT.width, bgUT.height, this.buttonCornerRadius);
      g.fill();
      g.stroke();

      // 隐藏左侧“已/未”，由右侧按钮负责状态
      if (stateLabel) stateLabel.string = '';
      if (this.rankLabelNode) this.rankLabelNode.active = false;

      // 隐藏前三名标识，仅保留普通文本位
      this.setActive('1', false);
      this.setActive('2', false);
      this.setActive('3', false);
      this.setActive('lbRank', true);

      // 图标保持 prefab 原位置，供 Creator 手调
      if (this.avatarNode) { this.avatarNode.active = true; }

      // 签到按钮（仅签到任务显示）
      // 右侧按钮：根据不同任务配置
      // 设置按钮文字样式（也可在 Creator 里直接改 lbBei 的 Label）
      if (!this.respectCreatorStyle) {
        rightLabel.fontSize = this.buttonFontSize || rightLabel.fontSize;
        rightLabel.color = this.buttonTextColor || rightLabel.color;
      }
      rightLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
      rightLabel.verticalAlign = Label.VerticalAlign.CENTER;
      rightBtnNode.setSiblingIndex(rightBtnNode.parent.children.length - 1);
      const setBtnText = (txt: string) => {
        // 设置本节点及其子节点的所有 Label 文本（适配某些皮肤把文字放在子层级）
        const labels: Label[] = [];
        const mine = rightBtnNode.getComponent(Label); if (mine) labels.push(mine);
        const stack = [...rightBtnNode.children];
        while (stack.length) {
          const n = stack.pop(); if (!n) break;
          const l = n.getComponent(Label); if (l) labels.push(l);
          if (n.children && n.children.length) stack.push(...n.children);
        }
        labels.forEach(l => { l.string = txt; });
      };

      if (t.id === 'sign') {
        setBtnText(t.done ? '已签到' : '签到');
        rightBtn.interactable = !t.done;
        rightBtnNode.off(Button.EventType.CLICK);
        rightBtnNode.on(Button.EventType.CLICK, () => {
          const ok = Tasks.signIn();
          if (ok) App.view.showMsgTips('签到成功，获得200金币');
          else App.view.showMsgTips('今天已签到');
          this.refreshTasksView();
        });
      } else {
        setBtnText(this.resolveButtonText(t));
        rightBtn.interactable = !(t.done && t.claimed);
        rightBtnNode.off(Button.EventType.CLICK);
        rightBtnNode.on(Button.EventType.CLICK, () => this.handleTaskButton(t));
      }
      return;
    }

    // 排行模式（保留原有逻辑，防止其他引用）
    const rank = data as RankData;
    const isSelf = rank.name === App.user.rankData.name;
    this.setActive('self', isSelf);
    CocosHelper.updateLabelText(this.scoreLabelNode, rank.level);
    CocosHelper.updateLabelText(this.nameLabelNode, rank.name);
    CocosHelper.updateLabelText(this.levelLabelNode, rank.level);
    const rankText = this.formatRank(rank.rank);
    CocosHelper.updateLabelText(this.rankLabelNode, rankText);
    this.setActive('1', rank.rank === 1);
    this.setActive('2', rank.rank === 2);
    this.setActive('3', rank.rank === 3);
    this.setActive('lbRank', rank.rank > 3);
    CocosHelper.updateUserHeadSpriteAsync(this.avatarNode, rank.icon);
  }

  private refreshTasksView() {
    // 触发父视图的刷新（rankCmpt 被复用为任务列表）
    try {
      const parent = this.node?.parent?.parent; // item -> content -> scroll
      const rankView = parent?.parent?.parent?.getComponent('rankCmpt') as any;
      rankView?.refreshTasks?.();
    } catch {}
  }

  private resolveButtonText(t: DailyTaskState): string {
    switch (t.id) {
      case 'level3':
        if (!t.done) return `${t.progress}/${t.total}`;
        return t.claimed ? '已领取' : '领取';
      case 'tool2':
        if (!t.done) return `${t.progress}/${t.total}`;
        return t.claimed ? '已领取' : '领取';
      case 'share1':
        if (!t.done) return '分享';
        return t.claimed ? '已领取' : '领取';
      case 'sign':
        return ''; // 单独按钮
    }
    return '';
  }

  private async handleTaskButton(t: DailyTaskState) {
    switch (t.id) {
      case 'level3': {
        if (!t.done) {
          App.view.showMsgTips(`还差 ${Math.max(0, t.total - t.progress)} 关`);
          return;
        }
        const ok = (await import('../../../core/taskManager')).Tasks.claim('level3');
        App.view.showMsgTips(ok ? '领取成功 +500金币' : '已领取');
        this.refreshTasksView();
        break;
      }
      case 'tool2': {
        if (!t.done) {
          App.view.showMsgTips(`再使用 ${Math.max(0, t.total - t.progress)} 次道具`);
          return;
        }
        const ok = (await import('../../../core/taskManager')).Tasks.claim('tool2');
        App.view.showMsgTips(ok ? '领取成功 +300金币' : '已领取');
        this.refreshTasksView();
        break;
      }
      case 'share1': {
        if (!t.done) {
          try { const { WxMgr } = await import('../../../wx/wxManager'); await WxMgr.shareForTask(); }
          catch (e) { console.warn('shareForTask error:', e); }
          // 等待分享回调完成后再刷新，确保按钮切换到“领取”；再延迟一次兜底
          this.refreshTasksView();
          this.scheduleOnce(() => this.refreshTasksView(), 0.2);
          return;
        }
        const ok = (await import('../../../core/taskManager')).Tasks.claim('share1');
        App.view.showMsgTips(ok ? '领取成功，道具各+1' : '已领取');
        this.refreshTasksView();
        break;
      }
    }
  }

  private getRewardMiniText(t: DailyTaskState): string {
    switch (t.id) {
      case 'sign': return '金币+200';
      case 'level3': return '金币+500';
      case 'tool2': return '金币+300';
      case 'share1': return '道具均+1';
    }
    return '';
  }

  private formatRank(rank: number): string {
    return rank > 100 ? '99+' : String(rank);
  }
}


