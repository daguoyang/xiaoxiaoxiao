import { _decorator, Node, tween, v3, UITransform, view } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { EventName } from '../../definitions/eventName';
import { LevelConfig } from '../../definitions/levelConfig';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { GlobalFuncHelper } from '../../helpers/globalFuncHelper';
import { gridCmpt } from './item/gridCmpt';
import { ThemeManager } from '../../core/themeManager';
import { getChild } from '../../definitions/nodeNames';
import { PathMap } from '../../definitions/pathMap';
import { StarlightBoardView } from './gameViewCmpt';
const { ccclass, property } = _decorator;

@ccclass('resultViewCmpt')
export class GameResultController extends BaseViewCmpt {
    private isWin: boolean = false;
    private level: number = 0;
    private starCount: number = 0;
    private star: Node = null;

  onLoad() {
    super.onLoad();
    this.star = this.viewList.get(PathMap.result.star);
        // 兜底一次，避免极端情况下未触发动画时仍能适配
        this.applyResponsiveMargin();
        // 应用二风格（仅当开关打开）
    ThemeManager.apply('ui2/resultBoard', this.node);

    // 去掉结果页的“分享”按钮（只保留任务里的分享）
    const shareLose = this.viewList.get(`${PathMap.result.loseBtnRoot}/shareBtn`);
    if (shareLose) shareLose.active = false;
    const shareWin = this.viewList.get(`${PathMap.result.winRoot}/shareBtn`);
    if (shareWin) shareWin.active = false;
  }

  async loadExtraData(lv: number, isWin: boolean, coutArr: any[], starCount: number) {
        console.log(`结果弹窗加载数据 - 关卡:${lv}, 胜利:${isWin}, 星数:${starCount}, 目标状态:`, coutArr);
        
        if (isWin) {
            App.audio.play('level_complete_music');
        }
        else {
            App.audio.play('game_over_audio');
        }
        this.level = lv;
        this.starCount = starCount;
        this.isWin = isWin;
        this.viewList.get(PathMap.result.winRoot).active = isWin;
        this.viewList.get(PathMap.result.loseRoot).active = !isWin;
        // 状态切换后再做一次适配（等待一帧让布局完成）
        this.scheduleOnce(() => this.applyResponsiveMargin(), 0);
        
        // 检查各种可能的按钮路径
        let continueBtnWin = this.viewList.get(PathMap.result.winContinueBtn);
        let continueBtnLose = this.viewList.get(PathMap.result.loseContinueBtn);
        let nextBtnWin = this.viewList.get(PathMap.result.winNextBtn);
        let nextBtnLose = this.viewList.get(PathMap.result.loseNextBtn);
        let guanbiBtnWin = this.viewList.get(PathMap.result.winCloseBtn);
        let guanbiBtnLose = this.viewList.get(PathMap.result.loseCloseBtn);
        
        console.log(`按钮检查 - continueBtn win:${!!continueBtnWin} lose:${!!continueBtnLose}`);
        console.log(`按钮检查 - nextBtn win:${!!nextBtnWin} lose:${!!nextBtnLose}`);
        console.log(`按钮检查 - guanbiBtn win:${!!guanbiBtnWin} lose:${!!guanbiBtnLose}`);
        
        if (isWin) {
            LevelConfig.setLevelStar(lv, starCount);
            this.handleWin(coutArr);
            // 胜利奖励1点体力
            App.heartManager.addHeart(1);
            // 通知UI更新体力显示
            App.event.emit(EventName.Game.HeartUpdate);
            // 任务：关卡完成计数
            try { (await import('../../core/taskManager')).Tasks.onLevelCompleted(); } catch {}
        }
        else {
            this.handleLose();
        }
    }

    handleLose() {

    }

    /**
     * 让结果弹窗在横向留出边距，避免贴边/溢出
     * - 不改 UITransform 尺寸与父子关系，仅对容器做等比缩放
     */
    private applyResponsiveMargin() {
        const container = this.viewList.get(PathMap.result.animNode) || this.node;
        const screenW = view.getVisibleSize().width;
        const wantPadding = 72; // 总留白（左右各约36px），更大显示

        // 计算当前内容宽度：优先取 lose/win 的 bg 节点宽度；若无，则遍历子树最大 UITransform 宽度
        const tryPaths = [PathMap.result.loseBg, PathMap.result.winBg];
        let curWidth = 0;
        for (const p of tryPaths) {
            const n = this.viewList.get(p);
            if (n) {
                const t = n.getComponent(UITransform);
                if (t) {
                    curWidth = Math.max(curWidth, t.width * n.scale.x);
                }
            }
        }
        if (curWidth <= 0) {
            // 回退：遍历 animNode 子树的最大宽度
            const stack: Node[] = [container];
            while (stack.length) {
                const n = stack.pop();
                if (!n) break;
                const t = n.getComponent(UITransform);
                if (t) curWidth = Math.max(curWidth, t.width * n.scale.x);
                for (const c of n.children) stack.push(c);
            }
        }
        if (curWidth <= 0) return;

        const maxWidth = Math.max(1, screenW - wantPadding);
        const scale = Math.min(1, maxWidth / curWidth);
        const s = Math.min(1, Math.max(0.88, scale)); // 约束 [0.88,1]，更大显示
        container.setScale(s, s, 1);

        // 再次延迟一帧稳态确认（处理某些异步换图/字体布局）
        this.scheduleOnce(() => {
            const again = Math.min(1, Math.max(0.88, (Math.max(1, screenW - wantPadding)) / Math.max(1, this.estimateWidth(container))));
            container.setScale(again, again, 1);
        }, 0);
    }

    private estimateWidth(root: Node): number {
        let w = 0;
        const stack: Node[] = [root];
        while (stack.length) {
            const n = stack.pop();
            if (!n) break;
            const t = n.getComponent(UITransform);
            if (t) w = Math.max(w, t.width * n.scale.x);
            for (const c of n.children) stack.push(c);
        }
        return w;
    }

    // 覆盖基础打开动画：将目标缩放收敛到自适应比例，避免动画把比例拉回 1
    protected openAnim(cb?: Function) {
        const animNode = this.viewList.get(PathMap.result.animNode);
        if (animNode) {
            const screenW = view.getVisibleSize().width;
            const wantPadding = 72;
            const curWidth = Math.max(1, this.estimateWidth(animNode));
            const scale = Math.min(1, (screenW - wantPadding) / curWidth);
            const target = Math.min(1, Math.max(0.88, scale));
            animNode.setScale(0, 0, 1);
            tween(animNode)
                .to(0.2, { scale: v3(target, target, 1) }, { easing: 'backOut' })
                .call(() => { cb && cb(); })
                .start();
        } else {
            // 兜底：没有 animNode，直接回调
            cb && cb();
        }
    }

    handleWin(coutArr: any[]) {
        let target = this.viewList.get(PathMap.result.winTarget);
        target.children.forEach((item, idx) => {
            if (!coutArr) return;
            item.active = idx < coutArr.length;
            if (idx < coutArr.length) {
                item.getComponent(gridCmpt).setType(coutArr[idx][0]);
                let count = coutArr[idx][1]
                if (count == 0) {
                    item.getComponent(gridCmpt).showGou(true);
                }
                else {
                    item.getComponent(gridCmpt).setCount(count);
                }
            }
        });
        this.playStarAnim();
    }

    playStarAnim() {
        this.star.active = this.isWin;
        let count = this.starCount;
        if (this.isWin) {
            this.star.children.forEach((item, idx) => {
                const s = getChild(item, 'selectOn');
                if (s) s.active = idx + 1 <= count;
                item.setScale(0, 0, 0);
                tween(item).to(0.3 * (idx + 1), { scale: v3(1, 1, 1) }, { easing: 'backOut' }).start();
            });
        }
    }
    /** 下一关 */
    async handleNextLevel() {
        App.audio.play('ui_touch_feedback');
        GlobalFuncHelper.setGold(App.gameLogic.rewardGold);
        if (this.level == LevelConfig.getCurLevel()) {
            LevelConfig.nextLevel();
        }
        
        // 标记结果已处理，防止重复弹窗
        let gameView = App.view.getViewByName(ViewName.Single.eGameView);
        if (gameView) {
            let sweetMatchGameView = gameView.getComponent(StarlightBoardView);
            if (sweetMatchGameView) {
                sweetMatchGameView.resultShown = true;
            }
        }
        
        // 关闭视图并切换到主页
        App.view.closeView(ViewName.Single.eResultView);
        App.view.closeView(ViewName.Single.eGameView);
        App.view.openView(ViewName.Single.eHomeView, true);
    }
    /** 获取奖励 - 观看广告 */
    handleShareResult() {
        App.audio.play('ui_touch_feedback');
        (async () => {
            try { const { WxMgr } = await import('../../wx/wxManager'); WxMgr.shareForTask(); }
            catch (e) { console.warn('shareForTask failed:', e); }
        })();
    }
    /** 继续游戏按钮 */
    async handleGoOn() {
        App.audio.play('ui_touch_feedback');
        
        // 取消自动关闭定时器
        this.unscheduleAllCallbacks();
        
        console.log(`点击继续游戏按钮 - isWin: ${this.isWin}, level: ${this.level}`);
        
        if (this.isWin) {
            // 胜利状态：完成关卡，返回主页面准备下一关
            GlobalFuncHelper.setGold(App.gameLogic.rewardGold);
            if (this.level == LevelConfig.getCurLevel()) {
                LevelConfig.nextLevel();
            }
            
            // 标记结果已处理，防止重复弹窗
            let gameView = App.view.getViewByName(ViewName.Single.eGameView);
            if (gameView) {
                let sweetMatchGameView = gameView.getComponent(StarlightBoardView);
                if (sweetMatchGameView) {
                    sweetMatchGameView.resultShown = true;
                }
            }
            
            // 关闭视图并返回主页
            App.view.closeView(ViewName.Single.eResultView);
            App.view.closeView(ViewName.Single.eGameView);
            App.view.openView(ViewName.Single.eHomeView, true);
        } else {
            // 失败状态：购买道具继续当前关卡
            let count = +GlobalFuncHelper.getGold();
            if (count < 200) {
                App.view.showMsgTips("金币不足")
                ;(async () => {
                    try {
                        const { Advertise } = await import('../../wx/advertise');
                        Advertise.showVideoAds();
                    } catch (e) {
                        console.warn('lazy load advertise failed:', e);
                    }
                })();
                return;
            }
            
            GlobalFuncHelper.setGold(-200);
            App.event.emit(EventName.Game.UpdataGold);
            App.event.emit('GoOn');
        }
    }

    /** 关闭按钮 - 返回主页面 */
    async handleCloseDialog() {
        
        // 取消自动关闭定时器
        this.unscheduleAllCallbacks();
        
        if (this.isWin) {
            // 胜利状态下点击关闭按钮，执行与继续游戏相同的逻辑
            console.log(`胜利状态关闭，执行继续游戏逻辑`);
            GlobalFuncHelper.setGold(App.gameLogic.rewardGold);
            if (this.level == LevelConfig.getCurLevel()) {
                LevelConfig.nextLevel();
            }
        }
        
        console.log(`开始关闭视图并返回主页...`);
        
        // 标记结果已处理，防止重复弹窗
        let gameView = App.view.getViewByName(ViewName.Single.eGameView);
        if (gameView) {
            let sweetMatchGameView = gameView.getComponent(StarlightBoardView);
            if (sweetMatchGameView) {
                sweetMatchGameView.resultShown = true;
                console.log(`关闭按钮设置resultShown=true`);
            }
        }
        
        // 直接关闭所有视图并返回主页
        App.view.closeView(ViewName.Single.eResultView);
        App.view.closeView(ViewName.Single.eGameView);
        App.view.openView(ViewName.Single.eHomeView, true);
        console.log(`关闭按钮处理完成`);
    }

    /** 自动关闭胜利弹窗 */
    autoWinClose() {
        if (this.isWin) {
            console.log(`自动关闭胜利弹窗并跳转主页`);
            
            // 发放奖励
            GlobalFuncHelper.setGold(App.gameLogic.rewardGold);
            if (this.level == LevelConfig.getCurLevel()) {
                LevelConfig.nextLevel();
            }
            
            // 标记结果已处理
            let gameView = App.view.getViewByName(ViewName.Single.eGameView);
            if (gameView) {
                let sweetMatchGameView = gameView.getComponent(StarlightBoardView);
                if (sweetMatchGameView) {
                    sweetMatchGameView.resultShown = true;
                }
            }
            
            // 关闭弹窗并跳转
            App.view.closeView(ViewName.Single.eResultView);
            App.view.closeView(ViewName.Single.eGameView);
            App.view.openView(ViewName.Single.eHomeView, true);
            console.log(`自动跳转完成`);
        }
    }
    
    // 兼容旧的按钮绑定系统
    async onClick_nextBtn() { await this.handleNextLevel(); }
    onClick_shareBtn() { this.handleShareResult(); }
    async onClick_continueBtn() { await this.handleGoOn(); }
    async onClick_guanbiBtn() { await this.handleCloseDialog(); }
    onClick_closeBtn() { 
        // 通过视图管理器正确关闭，确保从allView Map中删除
        App.view.closeView(ViewName.Single.eResultView); 
    }
}
