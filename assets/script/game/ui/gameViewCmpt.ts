import { _decorator, Node, v3, UITransform, instantiate, Vec3, tween, Prefab, Vec2, Sprite, isValid, SpriteFrame, assetManager, Color, ParticleSystem2D, Button, Label, Widget, Texture2D, ImageAsset } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { PowerUpType, Bomb, Constant, LevelData, NavigationIndex, PageIndex } from '../../definitions/enumConst';
import { EventName } from '../../definitions/eventName';
import { LevelConfig } from '../../definitions/levelConfig';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { SoundType } from '../../core/audioManager';
import ThemeManager from '../../core/themeManager';
import { CocosHelper } from '../../helpers/cocosHelper';
import { GlobalFuncHelper } from '../../helpers/globalFuncHelper';
import { ResLoadHelper } from '../../helpers/resLoadHelper';
import { ToolsHelper } from '../../helpers/toolsHelper';
// Advertise is loaded lazily to avoid bloating the first screen bundle
import { GameGridManager } from './gridManagerCmpt';
import { NodeAlias } from '../../definitions/nodeNames';
import { PathMap } from '../../definitions/pathMap';
import { isSpecialTile, describeSpecial } from '../../definitions/powerUpHelper';
import { gridCmpt } from './item/gridCmpt';
import { getChild, buildTypeSpriteName } from '../../definitions/nodeNames';
import { rocketCmpt } from './item/rocketCmpt';
import { SelfRotatingComponent } from '../../base/rotateSelf';
import { SHARD_TINT_BY_TYPE, DEFAULT_ORANGE_COLOR } from '../../definitions/shardTintConfig';
import { StepsRing } from '../../ui/StepsRing';
const { ccclass, property } = _decorator;

@ccclass('gameViewCmpt')
export class StarlightBoardView extends BaseViewCmpt {
    // 临时开关：用现有底栏按钮替换为“锤子/刷新”以便测试（不改预制）
    private readonly debugNewTools: boolean = false;
    // 临时开关：是否在运行时动态往底栏注入两个测试按钮
    private readonly injectTestingButtons: boolean = false;
    /**  ui */
    private gridMgr: GameGridManager = null;
    private gridNode: Node = null;
    private effNode: Node = null;
    private target1: Node = null;
    private target2: Node = null;
    private targetBg: Node = null;
    private lbStep: Node = null;
    private stepsRing: StepsRing = null;
    private spPro: Node = null;
    private star: Node = null;
    private lbTool1: Node = null;
    private lbTool2: Node = null;
    private lbTool3: Node = null;
    private lbTool4: Node = null;
    private addBtn1: Node = null;
    private addBtn2: Node = null;
    private addBtn3: Node = null;
    private addBtn4: Node = null;
    private headAvatar: Node = null;
    /**   */
    private gridPre: Prefab = null;
    private particlePre: Prefab = null;
    private rocketPre: Prefab = null;
    private swirlFrames: SpriteFrame[] | null = null; // 五消触发旋转帧序列缓存
    private blockArr: Node[][] = []
    private blockPosArr: Vec3[][] = [];
    private hideList = [];
    /** Row and column count - fixed 9x9 board */
    private H: number = 9;
    private V: number = 9;
    private hasStartedTouch: boolean = false;
    private curTwo: gridCmpt[] = [];
    private shouldStartChange: boolean = false;
    /** Level data */
    private level: number = 0;
    private stepCount: number = 0;
    private data: LevelData = null;
    private coutArr: any[] = [];
    private curScore: number = 0;
    private starCount: number = 0;
    private hasWon: boolean = false;
    private resultShown: boolean = false; // 标记结果弹窗是否已经显示并处理过
    private flyingAnimationCount: number = 0; // 正在飞行的动画数量
    private needCheckAfterAnimation: boolean = false; // Check game state after animation completes
    // 防止抽屉点击被多次触发（出现后立刻消失）
    private _drawerToggling: boolean = false;

    // Hint system related variables
    private idleTimer: any = null;
    private hintTimer: any = null;
    private shouldShowHint: boolean = false;
    private hintElements: {pos1: {h: number, v: number}, pos2: {h: number, v: number}} | null = null;
    private readonly IDLE_TIME = 30000; // 30 seconds idle time
    private readonly HINT_INTERVAL = 1500; // Hint interval 1.5 seconds

    // 仅用于记录每个类型（type）是否已输出过一次日志，方便定位胡萝卜的 type
    private _loggedTypes = new Set<number>();

    // Sky-Shuffle 动画标志
    private isAnimating: boolean = false;

    onLoad() {
        for (let i = 1; i < 5; i++) {
            this[`onAddTool${i}`] = this.onClickAddButton.bind(this);
            this[`onUseTool${i}`] = this.onClickToolButton.bind(this);
            // Button binding system compatibility
            this[`onClick_addBtn${i}`] = this.onClickAddButton.bind(this);
            this[`onClick_toolBtn${i}`] = this.onClickToolButton.bind(this);
        }
        super.onLoad();
        App.audio.play('ambient_melody', SoundType.Music, true);
        this.gridMgr = this.viewList.get(PathMap.gameView.gridManager).getComponent(GameGridManager);
        this.gridNode = this.viewList.get(PathMap.gameView.gridNode);
        this.effNode = this.viewList.get(PathMap.gameView.effNode);
        this.targetBg = this.viewList.get(PathMap.gameView.targetBg);
        this.target1 = this.viewList.get(PathMap.gameView.target1);
        this.target2 = this.viewList.get(PathMap.gameView.target2);
        this.lbStep = this.viewList.get(PathMap.gameView.lbStep);
        const stepsRingNode = this.viewList.get(PathMap.gameView.stepsRing);
        console.log('[GameView] stepsRingNode found:', !!stepsRingNode, 'path:', PathMap.gameView.stepsRing);
        if (stepsRingNode) {
            this.stepsRing = stepsRingNode.getComponent(StepsRing);
            console.log('[GameView] StepsRing component:', !!this.stepsRing);
        } else {
            console.warn('[GameView] stepsRing node not found! Check if it exists in prefab at path:', PathMap.gameView.stepsRing);
        }
        this.spPro = this.viewList.get(PathMap.gameView.spPro);
        this.star = this.viewList.get(PathMap.gameView.star);
        this.lbTool1 = this.viewList.get(PathMap.gameView.lbTool(1));
        this.lbTool2 = this.viewList.get(PathMap.gameView.lbTool(2));
        this.lbTool3 = this.viewList.get(PathMap.gameView.lbTool(3));
        this.lbTool4 = this.viewList.get(PathMap.gameView.lbTool(4));
        this.addBtn1 = this.viewList.get(PathMap.gameView.addBtn(1));
        this.addBtn2 = this.viewList.get(PathMap.gameView.addBtn(2));
        this.addBtn3 = this.viewList.get(PathMap.gameView.addBtn(3));
        this.addBtn4 = this.viewList.get(PathMap.gameView.addBtn(4));
        this.headAvatar = this.viewList.get(PathMap.gameView.headAvatar);
        // Apply theme: gameplayHud (only active in variant B, doesn't change hierarchy/size/UUID)
        ThemeManager.apply('gameplayHud', this.node);
    }

    addEvents() {
        super.addEvents();
        App.event.on('PointerBegin', this.evtPointerBegin, this);
        App.event.on('PointerDrag', this.evtPointerDrag, this);
        App.event.on('PointerEnd', this.evtPointerEnd, this);
        App.event.on('GoOn', this.evtGoOn, this);
        App.event.on('Replay', this.evtReplay, this);
        // 新增：监听道具数量刷新事件（广告奖励、其他视图改变数量时触发）
        App.event.on(EventName.Game.ToolCountRefresh, this.updateToolsInfo, this);
    }

    // ===================== 新增：刷新与锤子道具 =====================
    private isUsingHammer: boolean = false;
    private _usingRefresh: boolean = false;

    // UI 绑定入口（预制上把按钮命名为 refreshBtn / hammerBtn 并绑定）
    onClick_refreshBtn() { this.useRefreshTool(); }
    onClick_hammerBtn() { this.prepareHammerTool(); }
    // 观看广告获取：刷新/锤子
    async onClick_addRefreshBtn() {
        App.audio.play('ui_touch_feedback');
        try {
            const { Advertise } = await import('../../wx/advertise');
            Advertise.showVideoAdsForRefresh(() => {
                App.view.showMsgTips('获得刷新道具');
                this.updateToolsInfo();
            });
        } catch (e) { console.warn('add refresh failed', e); }
    }
    async onClick_addHammerBtn() {
        App.audio.play('ui_touch_feedback');
        try {
            const { Advertise } = await import('../../wx/advertise');
            Advertise.showVideoAdsForHammer(() => {
                App.view.showMsgTips('获得锤子道具');
                this.updateToolsInfo();
            });
        } catch (e) { console.warn('add hammer failed', e); }
    }

    private async useRefreshTool() {
        if (this._usingRefresh) return;
        const count = GlobalFuncHelper.getRefreshTool();
        if (count <= 0) { App.view.showMsgTips('刷新道具不足'); return; }
        this._usingRefresh = true;
        GlobalFuncHelper.setRefreshTool(-1);
        try {
            await this.shuffleBoard();
            await this.scanAndEliminateCombos();
            this.resetHintTimer();
        } finally {
            this._usingRefresh = false;
            try { this.updateToolsInfo(); } catch {}
        }
    }

    private prepareHammerTool() {
        const count = GlobalFuncHelper.getHammerTool();
        if (count <= 0) { App.view.showMsgTips('锤子道具不足'); return; }
        this.isUsingHammer = true;
        App.view.showMsgTips('请选择一个方块进行敲除');
    }
    /** Initialize */
    async loadExtraData(lv: number) {
        App.view.closeView(ViewName.Single.eHomeView);
        try {
            const { Advertise } = await import('../../wx/advertise');
            Advertise.showInterstitialAds();
        } catch (e) {
            console.warn('lazy load advertise failed:', e);
        }
        this.level = lv;
        this.data = await LevelConfig.getLevelData(lv);
        App.gameLogic.blockCount = this.data.blockCount;
        this.flyingAnimationCount = 0; // 重置飞行动画计数器
        this.needCheckAfterAnimation = false; // 重置检查标记
        this.resultShown = false; // 重置结果弹窗显示标记

        // Initialize hint system
        this.initHintSystem();
        this.setLevelInfo();
        this.updateHeadAvatar();
        if (!this.gridPre) {
            this.gridPre = await ResLoadHelper.loadPieces(ViewName.Pieces.grid);
            this.particlePre = await ResLoadHelper.loadPieces(ViewName.Pieces.particle);
            this.rocketPre = await ResLoadHelper.loadPieces(ViewName.Pieces.rocket);
        }
        await this.initLayout();
        // UI: 4 + 更多抽屉；设置悬浮到右上角
        try {
            this.setupMoreDrawerUI();
            this.setupFloatingSettingBtn();
            this.forceSetupMoreUIHard();
            // 再次延迟一次，防止其他异步逻辑（皮肤/主题）晚于本次修改覆盖
            this.scheduleOnce(() => {
                try {
                    this.setupMoreDrawerUI();
                    this.setupFloatingSettingBtn();
                    this.forceSetupMoreUIHard();
                } catch (e) { console.warn('deferred setup UI error', e); }
            }, 0.1);
            // 第三次更晚的兜底
            this.scheduleOnce(() => {
                try {
                    this.setupMoreDrawerUI();
                    this.setupFloatingSettingBtn();
                    this.forceSetupMoreUIHard();
                    const drawer = this.node.getChildByName('toolDrawer') || this.node.getChildByPath('bottom/toolDrawer');
                    console.log('[debug] drawer:', !!drawer, drawer?.position);
                } catch (e) { console.warn('deferred2 setup UI error', e); }
            }, 0.35);
        } catch (e) {
            console.warn('setup UI (more drawer / floating setting) error', e);
        }
    }
    /*********************************************  UI information *********************************************/
    /*********************************************  UI information *********************************************/
    /*********************************************  UI information *********************************************/
    /** Set level information */
    setLevelInfo() {
        let data = this.data;
        let idArr = data.mapData[0].m_id;
        let ctArr = data.mapData[0].m_ct;
        let mkArr = data.mapData[0].m_mk;  // 🎯 使用正确的目标数量字段
        console.log(`关卡${this.level}初始化目标数据:`, {idArr, ctArr, mkArr});
        this.coutArr = [];
        for (let i = 0; i < idArr.length; i++) {
            // 🎯 恢复原始显示逻辑公式
            let temp = [idArr[i], ctArr[i] + 10];
            if (ctArr[i] < 10) {
                temp = [idArr[i], ctArr[i] + 30];
            }
            console.log(`目标${i}: 类型${idArr[i]}, 配置数量${ctArr[i]}, 显示数量${temp[1]}`);
            this.coutArr.push(temp);
        }
        console.log(`关卡${this.level}最终目标数组:`, this.coutArr);
        // 🎯 恢复原始步数显示逻辑公式
        let steps = this.data.moveCount - 10 > 0 ? this.data.moveCount - 10 : this.data.moveCount;
        this.stepCount = steps;
        // 初始化环形步数进度条
        if (this.stepsRing) {
            this.stepsRing.setup(steps);
        }
        this.updateTargetCount();
        this.updateStep();
        this.updateScorePercent();
        this.updateToolsInfo();
    }
    /** Tool/Power-up information */
    updateToolsInfo() {
        if (!this.viewList || !isValid(this.node)) {
            console.warn('游戏组件已销毁，跳过 updateToolsInfo');
            return;
        }

        // Production mode - normal tool management
        const isTestMode = false; // Set to false in production version
        
        let bombCount = GlobalFuncHelper.getBomb(Bomb.bomb);
        let horCount = GlobalFuncHelper.getBomb(Bomb.hor);
        let verCount = GlobalFuncHelper.getBomb(Bomb.ver);
        let allCount = GlobalFuncHelper.getBomb(Bomb.allSame);

        // Display specific tool counts
        CocosHelper.updateLabelText(this.lbTool1, bombCount);
        CocosHelper.updateLabelText(this.lbTool2, horCount);
        CocosHelper.updateLabelText(this.lbTool3, verCount);
        CocosHelper.updateLabelText(this.lbTool4, allCount);
        this.addBtn1.active = bombCount <= 0;
        this.addBtn2.active = horCount <= 0;
        this.addBtn3.active = verCount <= 0;
        this.addBtn4.active = allCount <= 0;

        // 同步抽屉里的 刷新/锤子 数量显示
        try { this.updateDrawerToolCounts(); } catch {}
    }

    // 为抽屉按钮创建/更新右上角数量角标，缩放风格与底部一致
    private updateDrawerToolCounts() {
        const drawer = this.node.getChildByName('toolDrawer');
        if (!drawer || !drawer.isValid) return;
        // 参考底栏角标位置和字体大小，保持风格一致
        const refPrompt = this.viewList?.get?.(PathMap.gameView.toolPrompt(1));
        const refLb = refPrompt?.getComponentInChildren(Label);
        const refPos = refPrompt?.position?.clone?.() || v3(38.544, 47.267, 0);
        const refFont = refLb?.fontSize || 26;
        const sync = (btnName: string, count: number) => {
            const btn = drawer.getChildByName(btnName);
            if (!btn) return;
            let prompt = btn.getChildByName('prompt');
            if (!prompt) {
                prompt = new Node('prompt');
                btn.addChild(prompt);
                const ui = prompt.addComponent(UITransform); ui.setContentSize(14.46, 37.8);
                prompt.setPosition(refPos);
                const labNode = new Node('lb');
                prompt.addChild(labNode);
                const lui = labNode.addComponent(UITransform); lui.setContentSize(14.46, 37.8);
                const lb = labNode.addComponent(Label); lb.fontSize = refFont; lb.cacheMode = Label.CacheMode.BITMAP;
            }
            const lab = prompt.getComponentInChildren(Label);
            if (lab) lab.string = String(Math.max(0, count));
            // 显示控制：有数量则展示数字，没数量展示+号
            const addN = btn.getChildByName('addBtn') || btn.getChildByName('addBtn1') || btn.getChildByName('addBtn5') || btn.getChildByName('addBtn6')
                || prompt.getChildByName('addBtn') || prompt.getChildByName('addBtn1') || prompt.getChildByName('addBtn5') || prompt.getChildByName('addBtn6');
            if (prompt) prompt.active = count > 0;
            if (addN) addN.active = count <= 0;
        };
        sync('refreshBtn', GlobalFuncHelper.getRefreshTool());
        sync('hammerBtn', GlobalFuncHelper.getHammerTool());
    }

    /** Update elimination target count */
    updateTargetCount() {
        if (!this.viewList || !isValid(this.node)) {
            console.warn('游戏组件已销毁，跳过 updateTargetCount');
            return;
        }
        
        let arr = this.coutArr;
        console.log(`更新目标显示, 当前目标数组:`, arr);
        this.target1.active = arr.length <= 2;
        this.target2.active = arr.length > 2;
        let target = arr.length <= 2 ? this.target1 : this.target2;
        target.children.forEach((item, idx) => {
            item.active = idx < arr.length;
            if (idx < arr.length) {
                console.log(`设置目标${idx}: 类型${arr[idx][0]}, 数量${arr[idx][1]}`);
                item.getComponent(gridCmpt).setType(arr[idx][0]);
                item.getComponent(gridCmpt).setCount(arr[idx][1]);
            }
        });
        this.checkResult();
    }
    /** Update star progress and score */
    updateScorePercent() {
        if (!this.viewList || !isValid(this.node)) return;
        const scores = this.data.scores;
        const max = scores[scores.length - 1];
        const percent = Math.min(1, this.curScore / max);
        this._setProgressWidth(percent * 190);
        this._layoutStars(scores, max);
    }

    private _setProgressWidth(width: number) {
        this.spPro.getComponent(UITransform).width = width;
    }

    private _layoutStars(scores: number[], max: number) {
        this.star.children.forEach((item, idx) => {
            const per = scores[idx] / max;
            item.setPosition(v3(per * 180, 0, 1));
            const reached = this.curScore >= scores[idx];
            const s = getChild(item, 'selectOn');
            if (s) s.active = reached;
            if (reached) this.starCount = idx + 1;
        });
    }

    /** Update avatar */
    updateHeadAvatar() {
        if (this.headAvatar && App.user && App.user.rankData) {
            CocosHelper.updateUserHeadSpriteAsync(this.headAvatar, App.user.rankData.icon);
        }
    }

    /** Update step count */
    updateStep() {
        if (!this.viewList || !isValid(this.node)) {
            console.warn('游戏组件已销毁，跳过 updateStep');
            return;
        }

        if (this.stepCount < 0) this.stepCount = 0;
        CocosHelper.updateLabelText(this.lbStep, this.stepCount);

        // 更新环形步数进度条
        if (this.stepsRing && this.data) {
            const maxSteps = this.data.moveCount - 10 > 0 ? this.data.moveCount - 10 : this.data.moveCount;
            const usedSteps = maxSteps - this.stepCount;
            this.stepsRing.setUsed(usedSteps, true);
        }
    }
    /** Check end game result */
    checkResult() {
        console.log(`🔍 checkResult调用 - 关卡${this.level}, 已胜利:${this.hasWon}, 剩余步数:${this.stepCount}, 飞行动画:${this.flyingAnimationCount}`);
        if (this.hasWon) return;
        let count = 0;
        for (let i = 0; i < this.coutArr.length; i++) {
            if (this.coutArr[i][1] == 0) {
                count++;
            }
        }
        console.log(`📊 目标完成情况: ${count}/${this.coutArr.length}`);
        if (count == this.coutArr.length) {
            // win
            this.hasWon = true;
            console.log(`🏆 游戏胜利！关卡${this.level}, 剩余步数:${this.stepCount}, 当前飞行动画:${this.flyingAnimationCount}`);
            
            // 统一处理：无论是否有剩余步数，都先等待当前所有动画完成
            if (this.flyingAnimationCount > 0) {
                console.log(`🔄 还有${this.flyingAnimationCount}个飞行动画，等待完成后再处理胜利逻辑`);
                // 在动画完成的回调中会检查hasWon状态并继续处理
                return;
            }
            
            // 如果没有飞行动画，立即处理剩余步数或弹窗
            if (this.stepCount > 0) {
                console.log(`📦 有剩余步数，执行handleLastSteps`);
                this.handleLastSteps();
            } else {
                console.log(`⚡ 没有剩余步数，等待所有动画完成后弹出胜利弹窗`);
                if (!this.resultShown) {
                    this.resultShown = true;
                    this.checkAndShowWinDialog();
                }
            }
        }
        else if (this.stepCount <= 0 && count != this.coutArr.length) {
            //lose
            if (this.flyingAnimationCount <= 0) {
                // 没有飞行动画，立即失败
                App.view.openView(ViewName.Single.eResultView, this.level, false);
            } else {
                // 有飞行动画，标记需要在动画完成后检查
                this.needCheckAfterAnimation = true;
            }
        }
    }

    /** Handle remaining steps after winning */
    async handleLastSteps() {
        let step = this.stepCount;
        
        for (let i = 0; i < step; i++) {
            await ToolsHelper.delayTime(0.1);
            this.stepCount--;
            this.updateStep();
            this.throwTools();
        }
        await ToolsHelper.delayTime(1);
        this.checkAllBomb();
    }
    
    /**
     * Calculate total bonus score for remaining steps
     */
    private calculateTotalStepBonus(remainingSteps: number): number {
        // Calculate total bonus based on current level score configuration
        const maxRatio = Math.max(...this.data.blockRatio);
        const bonusPerStep = Math.floor(maxRatio * 2); // 每步奖励倍数
        const totalBonus = bonusPerStep * remainingSteps;
        console.log(`步数奖励计算: 最高分数${maxRatio} × 2倍 × ${remainingSteps}步 = ${totalBonus}分`);
        return totalBonus;
    }

    /** Check if there are any bombs remaining in grid */
    async checkAllBomb() {
        if (!isValid(this)) return;
        let isHaveBomb: boolean = false;
        for (let i = 0; i < this.H; i++) {
            for (let j = 0; j < this.V; j++) {
                let item = this.blockArr[i][j];
                if (item && this.isBomb(item.getComponent(gridCmpt))) {
                    isHaveBomb = true;
                    this.handleBomb(item.getComponent(gridCmpt), true);
                }
            }
        }
        await ToolsHelper.delayTime(1);
        if (!isHaveBomb && this.hasWon && !this.resultShown) {
            this.resultShown = true;
            this.checkAndShowWinDialog();
        }
    }

    throwTools(bombType: number = -1, worldPosition: Vec3 = null, isRemainingStep: boolean = false) {
        App.audio.play("rocket_launch_sound")
        let originPos = worldPosition || this.lbStep.worldPosition;
        let p1 = this.effNode.getComponent(UITransform).convertToNodeSpaceAR(originPos);
        let particle = instantiate(this.particlePre);
        this.effNode.addChild(particle);
        particle.setPosition(p1);
        particle.children.forEach(item => {
            item.active = item.name == NodeAlias.moveParticle;
        });
        let item: gridCmpt = this.getRandomBlock();
        if (item) {
            let p2 = this.effNode.getComponent(UITransform).convertToNodeSpaceAR(item.node.worldPosition);
            tween(particle).to(1, { position: p2 }).call(async () => {
                particle.destroy();
                let rand = bombType == -1 ? Math.floor(Math.random() * 3) + 8 : bombType;
                item && item.setType(rand);
                
                // 🎯 只有剩余步数的炸弹才自动爆炸，玩家道具不自动爆炸
                if (item && this.isBomb(item) && isRemainingStep) {
                    console.log(`剩余步数炸弹立即爆炸: 位置(${item.h},${item.v}), 类型:${item.type}`);
                    await ToolsHelper.delayTime(0.3); // 短暂延迟让玩家看到炸弹
                    await this.handleBomb(item, true);
                }
            }).start();
        }
    }

    getRandomBlock() {
        // 避免无穷递归：限定随机尝试次数，否则线性扫描保证找到或返回空
        for (let k = 0; k < 10; k++) {
            const h = Math.floor(Math.random() * this.H);
            const v = Math.floor(Math.random() * this.V);
            const node = this.blockArr?.[h]?.[v];
            const comp = node?.getComponent(gridCmpt);
            if (comp && comp.type < 7) return comp;
        }
        for (let i = 0; i < this.H; i++) {
            for (let j = 0; j < this.V; j++) {
                const node = this.blockArr?.[i]?.[j];
                const comp = node?.getComponent(gridCmpt);
                if (comp && comp.type < 7) return comp;
            }
        }
        return null as any;
    }

    evtGoOn() {
        this.stepCount += 5;
        this.shouldStartChange = false;
        this.hasStartedTouch = false;
        this.updateStep();
        // Close result dialog, continue game
        App.view.closeView(ViewName.Single.eResultView);
    }

    /*********************************************  gameLogic *********************************************/
    /*********************************************  gameLogic *********************************************/
    /*********************************************  gameLogic *********************************************/
    /** Touch event (begin) */
    async evtPointerBegin(p: Vec2) {
        console.log(this.hasStartedTouch, this.shouldStartChange)
        this.handleProtected();
        if (this.shouldStartChange) return;
        if (this.hasStartedTouch) return;
        // If already won, no more operations allowed
        if (this.hasWon) return;
        if (this.stepCount <= 0) {
            App.view.showMsgTips("步数不足");
            App.view.openView(ViewName.Single.eResultView, this.level, false);
            return;
        }

        // User action, reset hint timer
        this.resetHintTimer();
        let pos = this.gridNode.getComponent(UITransform).convertToNodeSpaceAR(new Vec3(p.x, p.y, 1));
        let bc = this.checkClickOnBlock(pos);
        // 若处于锤子模式：敲除单个非特效块（只执行一次）
        if (this.isUsingHammer) {
            this.isUsingHammer = false;
            if (bc && !this.isBomb(bc)) {
                GlobalFuncHelper.setHammerTool(-1);

                // 播放消除音效（与普通消除相同）
                App.audio.play('match_elimination');

                // 创建碎片粒子特效
                let particle = instantiate(this.particlePre);
                this.effNode.addChild(particle);
                particle.children.forEach(item => {
                    item.active = +item.name == bc.type;
                })
                // 应用碎片着色（胡萝卜等特殊类型）
                this.applyShardTintForElement(particle, bc);
                particle.setPosition(this.blockPosArr[bc.h][bc.v]);

                const node = this.blockArr[bc.h][bc.v];
                this.blockArr[bc.h][bc.v] = null;
                if (node) tween(node).to(0.15, { scale: v3(0.1,0.1,1) }).call(()=> node.destroy()).start();
                await this.checkMoveDown();
                try { this.updateToolsInfo(); } catch {}
                return; // 本次点击消耗掉锤子，不进入交换逻辑
            } else {
                App.view.showMsgTips('请选择普通方块');
                return;
            }
        }
        this.curTwo = [];
        if (bc) {
            bc.setSelected(true);
            this.curTwo.push(bc);
            console.log(bc.data);
            this.hasStartedTouch = true;
        }
        // await this.checkMoveDown();
    }
    /** Touch event (drag) */
    evtPointerDrag(p: Vec2) {
        if (this.shouldStartChange) return;
        if (!this.hasStartedTouch) return;
        let pos = this.gridNode.getComponent(UITransform).convertToNodeSpaceAR(new Vec3(p.x, p.y, 1));
        let bc = this.checkClickOnBlock(pos);
        if (bc && this.curTwo[0]) {
            let isNeighborResult = App.gameLogic.isNeighbor(bc, this.curTwo[0]);
            if (isNeighborResult) {
                bc.setSelected(true);
                this.curTwo.push(bc);
                this.shouldStartChange = true;
                this.startChangeCurTwoPos();
            }
        }
    }
    /** Touch event (end) */
    async evtPointerEnd(p: Vec2) {
        if (this.shouldStartChange) return;
        if (!this.hasStartedTouch) return;
        let pos = this.gridNode.getComponent(UITransform).convertToNodeSpaceAR(new Vec3(p.x, p.y, 1));
        let bc = this.checkClickOnBlock(pos);
        /** Clicked on bomb */
        if (bc && (this.isBomb(bc)) && this.curTwo.length == 1) {
            console.log("直接点击炸弹，类型:", bc.type, "位置:", bc.h, bc.v, "curTwo:", this.curTwo.map(item => item ? item.type : 'null'));
            // Click power-up element to trigger, reduce step count
            this.stepCount--;
            this.updateStep();
            await this.handleBomb(bc);
        }
        this.hasStartedTouch = false;
        this.shouldStartChange = false;
        this.resetSelected();
    }

    private isRecording: boolean = false;
    /** Protection layer to prevent game interruption from unexpected player operations */
    handleProtected() {
        if ((this.shouldStartChange || this.hasStartedTouch) && !this.isRecording) {
            this.isRecording = true;
            this.scheduleOnce(() => {
                if (isValid(this)) {
                    this.isRecording = false;
                    this.shouldStartChange = false;
                    this.hasStartedTouch = false;
                }
            }, 5)
        }
    }
    /** Check if it's a bomb */
    isBomb(bc: gridCmpt) {
        return isSpecialTile(bc.type);
    }

    /** Handle bomb trigger */
    async handleBomb(bc: gridCmpt, isResult: boolean = false) {
        console.log(`handleBomb 被调用，炸弹类型:${bc.type}, 位置:(${bc.h},${bc.v}), isResult:${isResult}`);
        if (this.isBomb(bc)) {
            // 若是五消，被触发时先播放自旋特效（全路径都统一）
            if (bc.type === Bomb.allSame) {
                try { await this.playFiveMatchEffect(bc); } catch {}
            }
            let bombList = [];
            let list2 = [];
            let list: gridCmpt[] = await this.getBombList(bc);
            console.log(`主炸弹影响了${list.length}个元素`);
            bombList.push(list);
            
            // 收集所有连锁炸弹，但分别处理五消和其他炸弹
            let chainedFiveMatches: gridCmpt[] = [];
            let chainedOtherBombs: gridCmpt[] = [];
            
            console.log(`检查${list.length}个元素中的连锁炸弹`);
            for (let i = 0; i < list.length; i++) {
                console.log(`检查元素${i}: 位置(${list[i].h},${list[i].v}), 类型:${list[i].type}, 是否炸弹:${this.isBomb(list[i])}`);
                if (list[i].h == bc.h && list[i].v == bc.v) {
                    console.log("跳过原炸弹位置");
                    continue;
                }
                if (this.isBomb(list[i])) {
                    if (list[i].type === Bomb.allSame) {
                        console.log(`连锁反应中发现五消，位置:(${list[i].h},${list[i].v})`);
                        chainedFiveMatches.push(list[i]);
                    } else {
                        console.log(`连锁反应中发现其他炸弹，位置:(${list[i].h},${list[i].v}), 类型:${list[i].type}`);
                        chainedOtherBombs.push(list[i]);
                    }
                }
            }
            
            // 处理连锁的其他炸弹（非五消），需要递归处理更深层的连锁
            let processedBombs = new Set<string>(); // 防止重复处理
            let pendingBombs = [...chainedOtherBombs];
            
            while (pendingBombs.length > 0) {
                let bomb = pendingBombs.shift();
                let bombKey = `${bomb.h},${bomb.v}`;
                if (processedBombs.has(bombKey)) continue;
                
                console.log(`处理连锁炸弹: 位置(${bomb.h},${bomb.v}), 类型:${bomb.type}`);
                let chainedList = await this.getBombList(bomb);
                console.log(`连锁炸弹影响了${chainedList.length}个元素`);
                bombList.push(chainedList);
                processedBombs.add(bombKey);
                
                // 检查这个连锁炸弹是否又波及了其他炸弹（包括五消）
                for (let affected of chainedList) {
                    if (affected.h == bomb.h && affected.v == bomb.v) continue; // 跳过炸弹本身
                    let affectedKey = `${affected.h},${affected.v}`;
                    if (this.isBomb(affected) && !processedBombs.has(affectedKey)) {
                        if (affected.type === Bomb.allSame) {
                            console.log(`深层连锁发现五消，位置:(${affected.h},${affected.v})`);
                            if (!chainedFiveMatches.some(fm => fm.h === affected.h && fm.v === affected.v)) {
                                chainedFiveMatches.push(affected);
                            }
                        } else {
                            console.log(`深层连锁发现其他炸弹，位置:(${affected.h},${affected.v}), 类型:${affected.type}`);
                            pendingBombs.push(affected);
                        }
                    }
                }
            }
            
            // 单独处理连锁的五消，确保它们的特效100%触发
            for (let fiveMatch of chainedFiveMatches) {
                console.log(`单独处理被波及的五消，位置:(${fiveMatch.h},${fiveMatch.v})`);
                // 连锁触发的五消也补齐触发特效
                try { await this.playFiveMatchEffect(fiveMatch); } catch {}
                let fiveMatchAffected = await this.getBombList(fiveMatch);
                console.log(`五消处理完成，影响了${fiveMatchAffected.length}个元素`);
                bombList.push(fiveMatchAffected);
            }
            
            let func = (pc: gridCmpt) => {
                for (let i = 0; i < list2.length; i++) {
                    if (list2[i].h == pc.h && list2[i].v == pc.v) {
                        return true;
                    }
                }
                return false;
            }
            for (let i = 0; i < bombList.length; i++) {
                for (let j = 0; j < bombList[i].length; j++) {
                    let item = bombList[i][j];
                    if (!func(item)) {
                        list2.push(item);
                    }
                }
            }

            await this.handleSamelistBomb(list2);
            await this.checkAgain(isResult);
            return true;
        }
        return false;
    }

    /** Get list of elements affected by power-up */
    async getBombList(bc: gridCmpt): Promise<gridCmpt[]> {
        let list: gridCmpt[] = [];
        switch (bc.type) {
            case Bomb.hor:
                for (let i = 0; i < this.H; i++) {
                    let item = this.blockArr[i][bc.v];
                    if (item) {
                        list.push(item.getComponent(gridCmpt));
                    }
                }
                App.audio.play("line_clear_audio")
                let rocket1 = instantiate(this.rocketPre);
                this.effNode.addChild(rocket1);
                if (bc.node) {
                    rocket1.setPosition(bc.node.position);
                } else {
                    rocket1.setPosition(this.blockPosArr[bc.h][bc.v]);
                }
                rocket1.getComponent(rocketCmpt).initData(bc.type);
                break;
            case Bomb.ver:
                for (let i = 0; i < this.V; i++) {
                    let item = this.blockArr[bc.h][i];
                    if (item) {
                        list.push(item.getComponent(gridCmpt));
                    }
                }
                App.audio.play("line_clear_audio")
                let rocket = instantiate(this.rocketPre);
                this.effNode.addChild(rocket);
                if (bc.node) {
                    rocket.setPosition(bc.node.position);
                } else {
                    rocket.setPosition(this.blockPosArr[bc.h][bc.v]);
                }
                rocket.getComponent(rocketCmpt).initData(bc.type);
                break;
            case Bomb.bomb:
                for (let i = bc.h - 2; i < bc.h + 2 && i < this.V; i++) {
                    for (let j = bc.v - 2; j < bc.v + 2 && j < this.V; j++) {
                        if (i < 0 || j < 0) continue;
                        let item = this.blockArr[i][j];
                        if (item) {
                            list.push(item.getComponent(gridCmpt));
                        }
                    }
                }
                App.audio.play("explosive_blast_fx")
                break;
            case Bomb.allSame:
                let curType: number = -1;
                // 先尝试从用户选中的元素中获取目标类型（用户主动触发的情况）
                // 只有当用户选中的两个元素中有一个是当前五消元素时，才使用用户选择的目标类型
                let isUserDirectlyTriggered = false;
                if (this.curTwo && this.curTwo.length > 0) {
                    for (let i = 0; i < this.curTwo.length; i++) {
                        if (this.curTwo[i] && this.curTwo[i].h == bc.h && this.curTwo[i].v == bc.v) {
                            isUserDirectlyTriggered = true;
                            break;
                        }
                    }
                }
                if (isUserDirectlyTriggered && this.curTwo && this.curTwo.length > 0) {
                    for (let i = 0; i < this.curTwo.length; i++) {
                        if (this.curTwo[i].type != bc.type) {
                            curType = this.curTwo[i].type;
                        }
                    }
                } else {
                }
                // 如果没有找到目标类型，说明是被其他炸弹波及，随机选择一个类型
                if (curType < 0) {
                    // 先尝试从周围找一个非炸弹类型
                    for (let i = bc.h - 1; i <= bc.h + 1 && i < this.H; i++) {
                        for (let j = bc.v - 1; j <= bc.v + 1 && j < this.V; j++) {
                            if (i < 0 || j < 0) continue;
                            let item = this.blockArr[i][j];
                            if (item) {
                                let gridComp = item.getComponent(gridCmpt);
                                if (gridComp && !this.isBomb(gridComp) && curType < 0) {
                                    curType = gridComp.type;
                                        break;
                                }
                            }
                        }
                        if (curType >= 0) break;
                    }
                }
                if (bc.node) {
                    let iconNode = getChild(bc.node, 'tileIcon');
                    if (iconNode) {
                        let node = iconNode.getChildByName(buildTypeSpriteName(11));
                        if (node) {
                            node.getComponent(Sprite).enabled = false;
                            const aNode = getChild(node, 'subLayerA');
                            if (aNode) aNode.active = true;
                            // 停止五消元素的旋转动画
                            let rotateComponent = node.getComponent(SelfRotatingComponent);
                            if (rotateComponent) {
                                node.removeComponent(SelfRotatingComponent);
                            }
                            // 重置角度为0，确保不再旋转
                            node.angle = 0;
                        }
                    }
                }
                if (curType < 0) {
                    curType = Math.floor(Math.random() * App.gameLogic.blockCount);
                }
                App.audio.play("rocket_launch_sound")
                let eliminatedCount = 0;
                for (let i = 0; i < this.H; i++) {
                    for (let j = 0; j < this.V; j++) {
                        let item = this.blockArr[i][j];
                        if (item && item.getComponent(gridCmpt).type == curType) {
                            list.push(item.getComponent(gridCmpt));
                            eliminatedCount++;
                            let particle = instantiate(this.particlePre);
                            this.effNode.addChild(particle);
                            if (bc.node) {
                                particle.setPosition(bc.node.position);
                            } else {
                                particle.setPosition(this.blockPosArr[bc.h][bc.v]);
                            }
                            particle.children.forEach(item => {
                                item.active = item.name == "move";
                            });
                            tween(particle).to(0.3, { position: item.position }).call(async (particle) => {
                                await ToolsHelper.delayTime(0.1);
                                particle.destroy();
                            }).start();
                        }
                    }
                }
                console.log("Five-match element eliminated", eliminatedCount, "same-type elements, total with self:", eliminatedCount + 1);
                list.push(bc);
                // 缩短延迟时间，让四消导弹特效更明显
                await ToolsHelper.delayTime(0.3);
                break;
        }
        return list;
    }

    /** Get affected element list but only play effect without destroying power-up itself */
    async getBombListWithoutDestroy(bc: gridCmpt): Promise<gridCmpt[]> {
        let list: gridCmpt[] = [];
        switch (bc.type) {
            case Bomb.hor:
                for (let i = 0; i < this.H; i++) {
                    let item = this.blockArr[i][bc.v];
                    if (item) {
                        list.push(item.getComponent(gridCmpt));
                    }
                }
                App.audio.play("line_clear_audio")
                let rocket1 = instantiate(this.rocketPre);
                this.effNode.addChild(rocket1);
                rocket1.setPosition(bc.node.position);
                rocket1.getComponent(rocketCmpt).initData(bc.type);
                break;
            case Bomb.ver:
                for (let i = 0; i < this.V; i++) {
                    let item = this.blockArr[bc.h][i];
                    if (item) {
                        list.push(item.getComponent(gridCmpt));
                    }
                }
                App.audio.play("line_clear_audio")
                let rocket = instantiate(this.rocketPre);
                this.effNode.addChild(rocket);
                rocket.setPosition(bc.node.position);
                rocket.getComponent(rocketCmpt).initData(bc.type);
                break;
            case Bomb.bomb:
                for (let i = bc.h - 2; i < bc.h + 2 && i < this.V; i++) {
                    for (let j = bc.v - 2; j < bc.v + 2 && j < this.V; j++) {
                        if (i < 0 || j < 0) continue;
                        let item = this.blockArr[i][j];
                        if (item) {
                            list.push(item.getComponent(gridCmpt));
                        }
                    }
                }
                App.audio.play("explosive_blast_fx")
                break;
        }
        return list;
    }

    /** Only play bomb effect, don't return affected list */
    async playBombEffect(bc: gridCmpt): Promise<void> {
        if (!bc || !bc.node) return;
        
        switch (bc.type) {
            case Bomb.hor:
            case Bomb.ver:
                App.audio.play("line_clear_audio");
                let rocket = instantiate(this.rocketPre);
                this.effNode.addChild(rocket);
                rocket.setPosition(bc.node.position);
                rocket.getComponent(rocketCmpt).initData(bc.type);
                break;
            case Bomb.bomb:
                App.audio.play("explosive_blast_fx");
                break;
        }
    }

    /** Calculate bomb affected elements, independent of node state */
    calculateBombAffectedElements(bc: gridCmpt): gridCmpt[] {
        let list: gridCmpt[] = [];
        
        switch (bc.type) {
            case Bomb.hor:
                // Eliminate entire row horizontally
                for (let i = 0; i < this.H; i++) {
                    let item = this.blockArr[i][bc.v];
                    if (item) {
                        list.push(item.getComponent(gridCmpt));
                    }
                }
                break;
            case Bomb.ver:
                // Eliminate entire column vertically
                for (let i = 0; i < this.V; i++) {
                    let item = this.blockArr[bc.h][i];
                    if (item) {
                        list.push(item.getComponent(gridCmpt));
                    }
                }
                break;
            case Bomb.bomb:
                // Surrounding area elimination
                for (let i = bc.h - 2; i < bc.h + 2 && i < this.V; i++) {
                    for (let j = bc.v - 2; j < bc.v + 2 && j < this.V; j++) {
                        if (i < 0 || j < 0) continue;
                        let item = this.blockArr[i][j];
                        if (item) {
                            list.push(item.getComponent(gridCmpt));
                        }
                    }
                }
                break;
        }
        
        return list;
    }

    /** Reset selection state */
    resetSelected() {
        if (!this.isValid) {
            return;
        }
        this.curTwo.forEach(item => {
            if (item) {
                item.setSelected(false);
            }
        })
    }

    /** Start swapping two selected blocks */
    async startChangeCurTwoPos(isBack: boolean = false) {
        let time = Constant.changeTime;
        let one = this.curTwo[0], two = this.curTwo[1];
        if (!isBack) {
            App.audio.play("banner_appear_fx")
        }
        else {
            App.audio.play("banner_dismiss_audio")
        }
        if (!one || !two) return;
        tween(one.node).to(time, { position: this.blockPosArr[two.h][two.v] }).start();
        tween(two.node).to(time, { position: this.blockPosArr[one.h][one.v] }).call(async () => {
            if (!isBack) {
                this.swapPositionsAndSync(one, two);
                console.log("交换位置触发炸弹，one:", one ? one.type : 'null', "two:", two ? two.type : 'null', "curTwo:", this.curTwo.map(item => item ? item.type : 'null'));
                
                // 检查是否有特效元素参与交换
                const hasBombInExchange = this.isBomb(one) || this.isBomb(two);
                let specialExchangeHandled = false;
                let isbomb1 = false, isbomb2 = false;
                let matchResult = false;
                
                if (hasBombInExchange) {
                    console.log("有特效元素参与交换，检查是否是五消+基础元素的情况");
                    
                    // 特殊处理：五消和基础元素交换，需要先处理五消再生成四消
                    const isFiveBasicExchange = (this.isFiveMatchBomb(one) && !this.isBomb(two)) || 
                                               (this.isFiveMatchBomb(two) && !this.isBomb(one));
                    
                    if (isFiveBasicExchange) {
                        console.log("检测到五消+基础元素交换，先处理五消特效再生成四消");
                        
                        // 确定哪个是五消，哪个是基础元素
                        const fiveMatch = this.isFiveMatchBomb(one) ? one : two;
                        const basicElement = this.isFiveMatchBomb(one) ? two : one;
                        
                        console.log(`五消位置:(${fiveMatch.h},${fiveMatch.v}), 基础元素位置:(${basicElement.h},${basicElement.v}), 类型:${basicElement.type}`);
                        
                        // 先处理五消特效（消除全屏该基础元素类型）
                        isbomb1 = await this.handleBomb(fiveMatch);
                        
                        // 然后在基础元素位置生成四消（如果该位置还存在的话）
                        if (this.blockArr[basicElement.h] && this.blockArr[basicElement.h][basicElement.v]) {
                            console.log("在基础元素位置生成四消特效");
                            // 直接设置为四消类型（这里可以选择横向、竖向或炸弹）
                            let fourMatchType = Math.random() < 0.33 ? Bomb.hor : (Math.random() < 0.5 ? Bomb.ver : Bomb.bomb);
                            basicElement.setType(fourMatchType);
                            
                            // 触发四消特效
                            await ToolsHelper.delayTime(0.2); // 短暂延迟让玩家看到四消生成
                            isbomb2 = await this.handleBomb(basicElement);
                        }
                        
                        specialExchangeHandled = true; // 标记为已特殊处理
                    } else {
                        // 其他情况：按原逻辑处理
                        // 有特效元素参与交换，先检查能否生成新的特效元素
                        matchResult = await this.scanAndEliminateCombos();
                        
                        // 生成特效元素后，再处理原来的特效元素交换逻辑
                        if (matchResult) {
                            console.log("生成了新的特效元素，现在处理原特效元素");
                            // 检查特效元素之间的特殊交换
                            specialExchangeHandled = await this.handleSpecialExchange(one, two);
                            
                            if (!specialExchangeHandled) {
                                // 如果不是特殊交换，按原来的逻辑处理特效元素
                                isbomb1 = await this.handleBomb(one);
                                isbomb2 = await this.handleBomb(two);
                            }
                        } else {
                            // 没有生成新特效元素，按原逻辑处理
                            specialExchangeHandled = await this.handleSpecialExchange(one, two);
                            if (!specialExchangeHandled) {
                                isbomb1 = await this.handleBomb(one);
                                isbomb2 = await this.handleBomb(two);
                            }
                        }
                    }
                } else {
                    // 没有特效元素参与，按原逻辑处理
                    matchResult = await this.scanAndEliminateCombos();
                }
                // 只有成功的操作才扣减步数
                if ((matchResult || (isbomb1 || isbomb2) || specialExchangeHandled)) {
                    // 统一扣减步数逻辑
                    this.stepCount--;
                    this.updateStep();
                    this.checkAgain()
                }
                else {
                    console.log(this.curTwo);
                    this.startChangeCurTwoPos(true);
                    // 无效操作后检查是否游戏失败和是否需要洗牌
                    this.scheduleOnce(async () => {
                        this.checkResult();
                        // 检查是否需要洗牌
                        await this.checkAndShuffle();
                    }, 0.1);
                }
            }
            else {
                this.swapPositionsAndSync(one, two);
                this.shouldStartChange = false;
                this.hasStartedTouch = false;
                this.resetSelected();
            }
        }).start();
    }

    /**
     * 是否已经加入到列表中了
     */
    private checkExist(item: gridCmpt, samelist: any[]) {
        for (let i = 0; i < samelist.length; i++) {
            for (let j = 0; j < samelist[i].length; j++) {
                let ele: gridCmpt = samelist[i][j];
                if (ele.data.h == item.data.h && ele.data.v == item.data.v) {
                    return true;
                }
            }
        }
        return false;
    }
    /** Recursively check for matches */
    async checkAgain(isResult: boolean = false) {
        let bool = await this.scanAndEliminateCombos();
        if (bool) {
            this.checkAgain(isResult);
        }
        else {
            this.resetSelected();
            this.shouldStartChange = false;
            this.hasStartedTouch = false;
            if (isResult) {
                console.log(isResult);
                this.checkAllBomb();
            }
            // 没有更多消除时，检查游戏状态和是否需要洗牌
            this.scheduleOnce(async () => {
                if (this.flyingAnimationCount <= 0) {
                    this.checkResult();
                    // 检查是否需要洗牌
                    await this.checkAndShuffle();
                    // 重新启动提示计时器
                    this.resetHintTimer();
                }
            }, 0.1);
        }
    }
    /**
     * 开始检测是否有满足消除条件的存在
     * @returns bool
     */
    async scanAndEliminateCombos(cb: Function = null): Promise<boolean> {
        return new Promise(async resolve => {
            let samelist = [];
            for (let i = 0; i < this.H; i++) {
                for (let j = 0; j < this.V; j++) {
                    if (!this.isValid) {
                        resolve(false);
                        return;
                    }
                    let item = this.blockArr[i][j];
                    if (!item || item.getComponent(gridCmpt).getMoveState()) continue;
                    if (this.checkExist(item.getComponent(gridCmpt), samelist)) continue;
                    const hor: gridCmpt[] = this._checkHorizontal(item.getComponent(gridCmpt));
                    const ver: gridCmpt[] = this._checkVertical(item.getComponent(gridCmpt));
                    if (hor.length >= 3 && ver.length >= 3) {
                        // 合并横竖两段，基于坐标去重，避免误删中心或首元素
                        const merged: gridCmpt[] = [];
                        const seen = new Set<string>();
                        const pushUnique = (arr: gridCmpt[]) => {
                            for (const e of arr) {
                                const key = `${e.h},${e.v}`;
                                if (!seen.has(key)) { seen.add(key); merged.push(e); }
                            }
                        };
                        pushUnique(hor);
                        pushUnique(ver);
                        samelist.push(merged);
                    }
                }
            }
            for (let i = 0; i < this.H; i++) {
                for (let j = 0; j < this.V; j++) {
                    let item = this.blockArr[i][j];
                    if (!item || item.getComponent(gridCmpt).getMoveState()) continue;
                    if (this.checkExist(item.getComponent(gridCmpt), samelist)) continue;
                    const hor: gridCmpt[] = this._checkHorizontal(item.getComponent(gridCmpt));
                    const ver: gridCmpt[] = this._checkVertical(item.getComponent(gridCmpt));
                    if (hor.length >= 3 && ver.length >= 3) {
                        const merged: gridCmpt[] = [];
                        const seen = new Set<string>();
                        const pushUnique = (arr: gridCmpt[]) => {
                            for (const e of arr) {
                                const key = `${e.h},${e.v}`;
                                if (!seen.has(key)) { seen.add(key); merged.push(e); }
                            }
                        };
                        pushUnique(hor);
                        pushUnique(ver);
                        samelist.push(merged);
                    } else if (hor.length >= 3) {
                        samelist.push(hor);
                    } else if (ver.length >= 3) {
                        samelist.push(ver);
                    }
                }
            }
            cb && cb(!!samelist.length);
            await this.handleSamelist(samelist);
            let bool = !!samelist.length;
            resolve(bool);
        })
    }

    /**
     * 结果列表，进一步判断每一组元素是否合法
     * @param samelist [Element[]]
     * @returns 
     */
    private async handleSamelist(samelist: any[]) {
        return new Promise(async resolve => {
            if (samelist.length < 1) {
                resolve("");
                return;
            }
            this._deleteDuplicates(samelist);
            //0:去掉不合法的
            samelist = this.jugetLegitimate(samelist);
            // let soundList = ['combo_cool', 'combo_excellent', 'combo_good', 'combo_great', 'combo_perfect'];
            // let rand = Math.floor(Math.random() * soundList.length); // 注释掉不存在的combo音效
            //1:移除
            for (let i = 0; i < samelist.length; i++) {
                let item = samelist[i];
                if (item.length < 3) continue;
                if (item.length > 3) {
                    this.synthesisBomb(item);
                    continue;
                }
                if (item.length > 3) {
                    // App.audio.play(soundList[rand]) // 注释掉不存在的combo音效
                } else {
                    App.audio.play('match_elimination');
                }
                for (let j = 0; j < item.length; j++) {
                    let ele: gridCmpt = item[j];
                    let particle = instantiate(this.particlePre);
                    this.effNode.addChild(particle);
                    particle.children.forEach(item => {
                        item.active = +item.name == ele.type;
                    })
                    // 应用胡萝卜（或其它指定类型）碎片橙色着色
                    this.applyShardTintForElement(particle, ele);
                    let tp = ele.type;
                    let worldPosition = ele.node.worldPosition
                    this.flyItem(tp, worldPosition);
                    this.addScoreByType(tp);
                    particle.setPosition(this.blockPosArr[ele.h][ele.v]);
                    this.blockArr[ele.h][ele.v] = null;
                    ele.node.destroy();
                }
            }
            await ToolsHelper.delayTime(0.2);
            await this.checkMoveDown();
            resolve("");
        });
    }

    /** Bomb elimination */
    private async handleSamelistBomb(samelist: any[]) {
        return new Promise(async resolve => {
            if (samelist.length < 1) {
                resolve("");
                return;
            }
            // let soundList = ['combo_cool', 'combo_excellent', 'combo_good', 'combo_great', 'combo_perfect'];
            // let rand = Math.floor(Math.random() * soundList.length);
            // this.scheduleOnce(() => {
            //     if (isValid(this)) {
            //         App.audio.play(soundList[rand])
            //     }
            // }, 0.2); // 注释掉不存在的combo音效
            // 移除
            for (let i = 0; i < samelist.length; i++) {
                let ele: gridCmpt = samelist[i];
                if (!ele) continue;
                let particle = instantiate(this.particlePre);
                this.effNode.addChild(particle);
                particle.children.forEach(item => {
                    item.active = +item.name == ele.type;
                })
                // 应用胡萝卜（或其它指定类型）碎片橙色着色
                this.applyShardTintForElement(particle, ele);
                let tp = ele.type;
                if (!ele || !ele.node) continue;
                let worldPosition = ele.node.worldPosition
                this.flyItem(tp, worldPosition);
                this.addScoreByType(tp);
                particle.setPosition(this.blockPosArr[ele.h][ele.v]);
                this.blockArr[ele.h][ele.v] = null;
                if (ele.node)
                    ele.node.destroy();
            }

            await ToolsHelper.delayTime(0.2);
            await this.checkMoveDown();
            resolve("");
        });
    }
    /** Synthesize bomb */
    synthesisBomb(item: gridCmpt[]) {
        /** First check if item contains curTwo, if yes synthesize centered on curTwo */
        let center: gridCmpt = null;
        for (let j = 0; j < item.length; j++) {
            for (let m = 0; m < this.curTwo.length; m++) {
                if (item[j].h == this.curTwo[m].h && item[j].v == this.curTwo[m].v) {
                    center = item[j];
                    break;
                }
            }
        }
        if (!center) {
            // 选择拐点（L/T 形的“肘部”）：在组内同时具有同列和同行邻接的元素优先
            const hasAdjacency = (g: gridCmpt) => {
                let hasRow = false, hasCol = false;
                for (const other of item) {
                    if (other === g) continue;
                    if (other.h === g.h && Math.abs(other.v - g.v) === 1) hasRow = true;
                    if (other.v === g.v && Math.abs(other.h - g.h) === 1) hasCol = true;
                    if (hasRow && hasCol) return true;
                }
                return false;
            };
            let elbow: gridCmpt | null = null;
            for (const g of item) { if (hasAdjacency(g)) { elbow = g; break; } }
            center = elbow || item[Math.floor(item.length / 2)];
        }

        // 检测匹配形状
        const shapeInfo = this.detectMatchShapeInfo(item);
        let bombType = App.gameLogic.getBombType(item, shapeInfo);

        // 调试信息：显示道具生成逻辑
        const shapeDesc = shapeInfo.isHorizontal ? "横向" :
                         shapeInfo.isVertical ? "竖向" :
                         shapeInfo.isLT ? "T/L形状" : "未知";
        const bombDesc = describeSpecial(bombType);
        console.log(`🎯 ${item.length}消${shapeDesc} → ${bombDesc}(类型${bombType})`);

        App.audio.play("banner_dismiss_audio");

        // 先统计和飞行所有元素
        for (let j = 0; j < item.length; j++) {
            let ele: gridCmpt = item[j];
            let tp = ele.type;
            let worldPosition = ele.node.worldPosition
            this.flyItem(tp, worldPosition);
            this.addScoreByType(tp);
        }

        // 清空所有位置，只保留中心位置
        for (let j = 0; j < item.length; j++) {
            let ele: gridCmpt = item[j];
            if (ele.h != center.h || ele.v != center.v) {
                // 非中心元素：清空blockArr并销毁
                this.blockArr[ele.h][ele.v] = null;
                tween(ele.node).to(0.1, { position: this.blockPosArr[center.h][center.v] }).call(() => {
                    ele.node.destroy();
                }).start();
            }
        }

        // 中心元素转换为特效
        center.setType(bombType);
    }

    /** Detect match shape information */
    private detectMatchShapeInfo(item: gridCmpt[]): { isHorizontal?: boolean, isVertical?: boolean, isLT?: boolean } {
        if (item.length < 3) return {};

        const positions = item.map(grid => ({ h: grid.h, v: grid.v }));
        const hPositions = positions.map(p => p.h);
        const vPositions = positions.map(p => p.v);

        const hRange = Math.max(...hPositions) - Math.min(...hPositions);
        const vRange = Math.max(...vPositions) - Math.min(...vPositions);

        // 纯水平线
        if (hRange > 0 && vRange === 0) {
            return { isHorizontal: true };
        }

        // 纯垂直线
        if (vRange > 0 && hRange === 0) {
            return { isVertical: true };
        }

        // 复杂形状（L/T）
        if (hRange > 0 && vRange > 0) {
            return { isLT: true };
        }

        return {};
    }
    /**
     * 去掉不合法的
     * @param samelist  [Element[]]
     */
    private jugetLegitimate(samelist: any[]) {
        let arr: any[] = [];
        for (let i = 0; i < samelist.length; i++) {
            let itemlist = samelist[i];
            let bool: boolean = this.startJuge(itemlist);
            if (bool) {
                arr.push(itemlist);
            }
        }
        return arr;
    }

    private startJuge(list: gridCmpt[]): boolean {
        let bool = false;
        let len = list.length;
        switch (len) {
            case 3:
                bool = this._atTheSameHorOrVer(list);
                break;

            case 4:
                bool = this._atTheSameHorOrVer(list);
                break;

            case 5:
                bool = this._atTheSameHorOrVer(list);
                if (!bool) {
                    bool = this._atLeastThreeSameHorAndVer(list);
                }
                break;

            case 6:
                bool = this._atLeastThreeSameHorAndVer(list);
                break;

            case 7:
                bool = this._atLeastThreeSameHorAndVer(list);
                break;

            default://全在行或者列
                bool = this._atLeastThreeSameHorAndVer(list);
                break;

        }
        return bool;
    }

    /**
     * 至少有三个同行且三个同列
     * @param list 
     * @returns 
     */
    private _atLeastThreeSameHorAndVer(list: gridCmpt[]): boolean {
        let bool = false;
        let count = 0;
        //同一列
        for (let i = 0; i < list.length; i++) {
            let item1 = list[i];
            for (let j = 0; j < list.length; j++) {
                let item2 = list[j];
                if (item1.data.h == item2.data.h) {
                    count++;
                    break;
                }
            }
        }
        if (count < 3) return bool;
        count = 0;
        //同一行
        for (let i = 0; i < list.length; i++) {
            let item1 = list[i];
            for (let j = 0; j < list.length; j++) {
                let item2 = list[j];
                if (item1.data.v == item2.data.v) {
                    count++;
                    break;
                }
            }
        }
        if (count < 3) return bool;
        return true;
    }

    /**
     * 处在同一行/或者同一列
     * @param list 
     * @returns 
     */
    private _atTheSameHorOrVer(list: gridCmpt[]): boolean {
        let item = list[0];
        let bool = true;
        //同一列
        for (let i = 0; i < list.length; i++) {
            if (item.data.h != list[i].data.h) {
                bool = false;
                break;
            }
        }
        if (bool) return bool;
        bool = true;
        //同一行
        for (let i = 0; i < list.length; i++) {
            if (item.data.v != list[i].data.v) {
                bool = false;
                break;
            }
        }
        return bool;
    }
    /**
     * 去重复
     */
    private _deleteDuplicates(samelist: any[]) {
        for (let i = 0; i < samelist.length; i++) {
            const itemlist = samelist[i];
            const seen = new Set<string>();
            const uniq: any[] = [];
            for (let k = 0; k < itemlist.length; k++) {
                const ele = itemlist[k];
                const key = `${ele.data.h},${ele.data.v}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    uniq.push(ele);
                }
            }
            samelist[i] = uniq;
        }
    }

    /**
     * 根据棋子类型对碎片粒子上色（不改动贴图资源）。
     * - 从 SHARD_TINT_BY_TYPE 读取映射；若无映射，保持默认白色（不改变颜色）。
     * - 仅修改本次实例化的粒子系统，不影响预制或其它元素。
     */
    private applyShardTintForElement(particleNode: Node, ele: gridCmpt) {
        if (!ele) return;
        const t = ele.type;
        // 首次遇到某个类型时打一条日志，方便你确认胡萝卜的 type
        if (!this._loggedTypes.has(t)) {
            this._loggedTypes.add(t);
            console.log(`[ShardTint] encounter type=${t}. Set SHARD_TINT_BY_TYPE[${t}] = DEFAULT_ORANGE_COLOR to tint orange if this is carrot.`);
        }

        const tint = SHARD_TINT_BY_TYPE[t];
        if (!tint) return; // 未配置映射则不处理

        // 只对当前被激活的子节点的粒子系统生效（该子名等于 type）
        const activeChild = particleNode.getChildByName(String(t));
        if (activeChild) {
            const ps = activeChild.getComponent(ParticleSystem2D);
            if (ps) {
                // 设置起止颜色为橙色，从而给碎片上色
                ps.startColor = tint ?? DEFAULT_ORANGE_COLOR;
                ps.endColor = tint ?? DEFAULT_ORANGE_COLOR;
            }
        }
    }
    /**
     * Check horizontal matches centered on current tile
     * @param {gridCmpt} item
     */
    private _checkHorizontal(item: gridCmpt): gridCmpt[] {
        // 正确的水平检测：固定行(h)，在列方向(v)做 RLE，取包含中心的段
        const h = item.data.h;
        const targetType = item.type;
        const seq: (gridCmpt | null)[] = new Array(this.V).fill(null);
        for (let v = 0; v < this.V; v++) {
            const node = this.blockArr[h][v];
            if (!node) { seq[v] = null; continue; }
            const cmpt = node.getComponent(gridCmpt);
            seq[v] = (!cmpt || cmpt.getMoveState()) ? null : cmpt;
        }
        const center = item.data.v;
        let start = center;
        while (start - 1 >= 0 && seq[start - 1] && seq[start - 1]!.type === targetType) start--;
        let end = center;
        while (end + 1 < this.V && seq[end + 1] && seq[end + 1]!.type === targetType) end++;
        const length = end - start + 1;
        if (length < 3) return [];
        const res: gridCmpt[] = [];
        for (let v = start; v <= end; v++) res.push(seq[v]!);
        return res;
    }

    /**
     * Check vertical matches centered on current tile
     * @param {gridCmpt} item
     */
    private _checkVertical(item: gridCmpt): gridCmpt[] {
        // 正确的垂直检测：固定列(v)，在行方向(h)做 RLE，取包含中心的段
        const v = item.data.v;
        const targetType = item.type;
        const seq: (gridCmpt | null)[] = new Array(this.H).fill(null);
        for (let h = 0; h < this.H; h++) {
            const node = this.blockArr[h][v];
            if (!node) { seq[h] = null; continue; }
            const cmpt = node.getComponent(gridCmpt);
            seq[h] = (!cmpt || cmpt.getMoveState()) ? null : cmpt;
        }
        const center = item.data.h;
        let start = center;
        while (start - 1 >= 0 && seq[start - 1] && seq[start - 1]!.type === targetType) start--;
        let end = center;
        while (end + 1 < this.H && seq[end + 1] && seq[end + 1]!.type === targetType) end++;
        const length = end - start + 1;
        if (length < 3) return [];
        const res: gridCmpt[] = [];
        for (let h = start; h <= end; h++) res.push(seq[h]!);
        return res;
    }

    /** Data swap and grid position swap */
    swapPositionsAndSync(item1: gridCmpt, item2: gridCmpt) {
        /** Data swap */
        let temp = item1.data;
        item1.data = item2.data;
        item2.data = temp;

        /** Position swap */
        let x1 = item1.data.h;
        let y1 = item1.data.v;
        let x2 = item2.data.h;
        let y2 = item2.data.v;
        let pTemp = this.blockArr[x1][y1];
        this.blockArr[x1][y1] = this.blockArr[x2][y2]
        this.blockArr[x2][y2] = pTemp;
        this.blockArr[x1][y1].getComponent(gridCmpt).initData(this.blockArr[x1][y1].getComponent(gridCmpt).data.h, this.blockArr[x1][y1].getComponent(gridCmpt).data.v);
        this.blockArr[x2][y2].getComponent(gridCmpt).initData(this.blockArr[x2][y2].getComponent(gridCmpt).data.h, this.blockArr[x2][y2].getComponent(gridCmpt).data.v);
    }

    /** Check if clicked on a block */
    checkClickOnBlock(pos: Vec3): gridCmpt {
        if (!isValid(this)) return;
        if (this.blockArr.length < 1) return;
        for (let i = 0; i < this.H; i++) {
            for (let j = 0; j < this.V; j++) {
                let block = this.blockArr[i][j];
                if (block) {
                    if (block.getComponent(gridCmpt).isInside(pos)) {
                        return block.getComponent(gridCmpt);
                    }
                }
            }
        }
        return null;
    }

    /** Slide down after elimination */
    async checkMoveDown() {
        return new Promise(async resolve => {
            for (let i = 0; i < this.H; i++) {
                let count = 0;
                for (let j = 0; j < this.V; j++) {
                    if (!isValid(this)) return;
                    let block = this.blockArr[i][j];
                    let isHide = App.gameLogic.checkInHideList(i, j);
                    if (!block) {
                        if (!isHide) {
                            count++;
                        } else {
                            //当前格子以下是不是全是边界空的，是边界空的就忽略，否则就+1
                            let bool = App.gameLogic.checkAllInHideList(i, j);
                            if (!bool && count > 0) {
                                count++;
                            }
                        }
                    }
                    else if (block && count > 0) {
                        let count1 = await this.getDownLastCount(i, j, count);
                        this.blockArr[i][j] = null;
                        this.blockArr[i][j - count1] = block;
                        block.getComponent(gridCmpt).initData(i, j - count1);
                        tween(block).to(0.5, { position: this.blockPosArr[i][j - count1] }, { easing: 'backOut' }).call(resolve).start();
                    }
                }
            }
            // await ToolsHelper.delayTime(0.2);
            await this.checkReplenishBlock();

            // 补充完成后检测并处理新的匹配
            await this.autoEliminateLoop();

            resolve("");
        });
    }

    /** Get final fall grid count */
    async getDownLastCount(i, j, count): Promise<number> {
        // 计算该列可下落的最终步数，确保不越界且不会返回负数
        return new Promise(resolve => {
            let c = Math.max(0, count);
            while (c > 0) {
                const dest = j - c;
                if (dest < 0) { // 落到底部
                    c = j; // 直接落到第0行
                    break;
                }
                const isHide = App.gameLogic.checkInHideList(i, dest);
                const occupied = !!this.blockArr[i][dest];
                if (!isHide && !occupied) break; // 找到可落入位置
                c--;
            }
            resolve(Math.max(0, c));
        })
    }

    /**
     * 在 bottom 下创建一个固定停靠区 newToolsDock，放置“刷新/锤子”两个按钮，避免影响 proppenal 的 Layout。
     */
    private ensureToolDock() {
        // 如果已经有抽屉（新方案），不再注入测试停靠按钮
        const existingDrawer = this.node.getChildByPath('bottom/toolDrawer');
        if (existingDrawer) return;
        const bottom = this.node.getChildByName('bottom');
        if (!bottom) { console.warn('[ensureToolDock] bottom not found'); return; }
        let dock = bottom.getChildByName('newToolsDock');
        if (!dock) {
            dock = new Node('newToolsDock');
            bottom.addChild(dock);
            dock.addComponent(UITransform).setContentSize(320, 140);
            const wg = dock.addComponent(Widget);
            wg.isAlignBottom = true; wg.bottom = 8;
            wg.isAlignRight = true; wg.right = 12;
            wg.updateAlignment();
        }
        const makeBtn = (name: string, labelText: string, offsetX: number) => {
            let n = dock.getChildByName(name);
            if (!n) {
                n = new Node(name);
                dock.addChild(n);
                n.addComponent(UITransform).setContentSize(120, 120);
                const sp = n.addComponent(Sprite); sp.color = new Color(230,240,255,255); sp.sizeMode = Sprite.SizeMode.CUSTOM;
                const btn = n.addComponent(Button); btn.transition = Button.Transition.SCALE; btn.zoomScale = 0.95;
                const labNode = new Node('Label'); n.addChild(labNode);
                labNode.addComponent(UITransform).setContentSize(120,30);
                labNode.setPosition(0,-70);
                const lab = labNode.addComponent(Label); lab.string = labelText; lab.fontSize = 24; lab.color = new Color(60,60,60,255);
                if (name === 'refreshBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_refreshBtn(), this);
                if (name === 'hammerBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_hammerBtn(), this);
                // 尝试加载资源图
                (async () => {
                    const tryLoad = async (paths: string[], uuid?: string) => {
                        if (uuid) {
                            const sfUuid = await ResLoadHelper.loadUuidAssetSync(uuid, SpriteFrame);
                            if (sfUuid) return sfUuid;
                        }
                        for (const p of paths) {
                            try { const sf1 = await ResLoadHelper.loadAssetSync(p + '/spriteFrame', SpriteFrame); if (sf1) return sf1; } catch {}
                            try { const sf2 = await ResLoadHelper.loadAssetSync(p, SpriteFrame); if (sf2) return sf2; } catch {}
                            try {
                                const tex: Texture2D = await ResLoadHelper.loadAssetSync(p, Texture2D);
                                if (tex) { const sf = new SpriteFrame(); sf.texture = tex; return sf; }
                            } catch {}
                        }
                        return null;
                    };
                    const cands = name === 'refreshBtn'
                        ? ['powerups/shuaxin','shuaxin','ui2/tools/shuaxin','powerups/refresh','ui2/tools/refresh','ui2/refresh','tools/refresh','refresh']
                        : ['powerups/chuizi','chuizi','ui2/tools/chuizi','powerups/hammer','ui2/tools/hammer','ui2/hammer','tools/hammer','hammer'];
                    const uuid = name === 'refreshBtn'
                        ? 'b65b55f9-85a2-4b72-b899-3b105b5a6a62@f9941'
                        : '00e2ebb8-6330-4257-9c77-fe9c45885418@f9941';
                    const sf = await tryLoad(cands, uuid);
                    if (sf) { const sp2 = n.getComponent(Sprite)!; sp2.spriteFrame = sf; sp2.color = new Color(255,255,255,255); labNode.active = false; }
                })();
            }
            n.setPosition(offsetX, 0, 0);
            return n;
        };
        makeBtn('refreshBtn', '刷新', -70);
        makeBtn('hammerBtn', '锤子', 70);
    }

    /**
     * 初始化“更多”抽屉与按钮（不影响原4个底栏按钮布局）
     * 结构：bottom/proppenal（原4个） + bottom/toolDrawer（抽屉容器，默认隐藏）
     * 交互：底栏最右侧 setBtn 改为“更多”按钮，点击展开/收起抽屉
     */
    private async setupMoreDrawerUI() {
        const root = this.node;
        const bottom = root.getChildByName('bottom');
        const proPanel = this.viewList.get(PathMap.gameView.proPanel) || bottom?.getChildByName('proppenal');
        if (!bottom || !proPanel) { console.warn('[setupMoreDrawerUI] missing bottom/proPanel'); return; }

        // 工具：深度查找某名字的子节点
        const findChildDeep = (root: Node, name: string): Node | null => {
            if (!root) return null;
            if (root.name === name) return root;
            for (const ch of root.children) {
                const r = findChildDeep(ch, name);
                if (r) return r;
            }
            return null;
        };

        // 1) 复用原底栏最右侧的 setBtn 作为“更多”按钮（深度查找）
        let moreBtn = findChildDeep(proPanel, 'setBtn');
        if (moreBtn) {
            // 清理既有点击绑定，重新绑定为 onClick_moreBtn
            try {
                const btn = moreBtn.getComponent(Button);
                if (btn) {
                    // 清空 clickEvents（避免触发打开设置）
                    (btn as any).clickEvents = [];
                    moreBtn.off(Node.EventType.TOUCH_END);
                }
            } catch {}
            moreBtn.on(Node.EventType.TOUCH_END, (evt: any) => { try{evt?.stopPropagation?.();}catch{} this.onClick_moreBtn(); }, this);
            
            // 不改你的现有背景图，不再替换 spriteFrame
        } else {
            console.warn('[setupMoreDrawerUI] setBtn not found under proPanel');
            // 找不到就创建一个独立 moreBtn（不放在 proppenal 内，避免Layout）
            moreBtn = new Node('moreBtn');
            bottom.addChild(moreBtn);
            const ui = moreBtn.addComponent(UITransform); ui.setContentSize(90, 90);
            const sp = moreBtn.addComponent(Sprite); sp.sizeMode = Sprite.SizeMode.CUSTOM;
            const bt = moreBtn.addComponent(Button); bt.transition = Button.Transition.SCALE; bt.zoomScale = 0.95;
            // 直接用坐标放置到底栏右侧，避免依赖 Widget 和父节点高度为0的问题
            try {
                const pp = proPanel.getComponent(UITransform);
                // 放到底栏坐标系中，靠右，y对齐proPanel
                const rightX = 320; // 约等于屏幕右侧内缩
                const py = proPanel.position.y || 70;
                moreBtn.setPosition(rightX, py, 0);
            } catch {
                moreBtn.setPosition(320, 70, 0);
            }
            moreBtn.on(Node.EventType.TOUCH_END, () => this.onClick_moreBtn(), this);
            // 文案兜底
            const lblNode = new Node('lblMore');
            moreBtn.addChild(lblNode);
            const lui = lblNode.addComponent(UITransform); lui.setContentSize(80, 30);
            lblNode.setPosition(0, -40);
            const lab = lblNode.addComponent(Label); lab.string = '更多'; lab.fontSize = 24; lab.color = new Color(255,255,255,255);
        }

        // 2) 创建抽屉容器 bottom/toolDrawer（默认隐藏，不参加 Layout）
        // 背景获取方法：优先使用 proppenal 下的 propbg 节点的 spriteFrame，其次回退 setBtn 的背景
        const getBottomBgSpriteFrame = (): SpriteFrame | null => {
            try {
                let bgNode = proPanel.getChildByName('propbg #34932');
                if (!bgNode) {
                    for (const ch of proPanel.children) {
                        if (/^propbg/i.test(ch.name)) { bgNode = ch; break; }
                    }
                }
                const sp1 = bgNode?.getComponent(Sprite);
                if (sp1?.spriteFrame) return sp1.spriteFrame;
            } catch {}
            try {
                const sb = proPanel.getChildByName('setBtn');
                const sp2 = sb?.getComponent(Sprite);
                if (sp2?.spriteFrame) return sp2.spriteFrame;
            } catch {}
            return null;
        };
        const commonBgSF = getBottomBgSpriteFrame();

        // 若 prefab 已存在 drawer，则尊重 prefab，不做任何位置/尺寸/Widget 改动
        let drawer = root.getChildByName('toolDrawer');
        if (drawer) {
            // 仅保证按钮已绑定事件与角标刷新，不改位置
            try {
                this.bindDrawerAddButtons(drawer);
                this.updateDrawerToolCounts();
                // 解绑其它按钮上错误绑定的 onClick_moreBtn
                this.sanitizeMoreClickBindings(proPanel);
            } catch {}
            return;
        }
        // 改为添加到根节点，避免 bottom 尺寸/布局影响可见性
        // 若不存在才按代码创建
        if (!drawer) {
            drawer = new Node('toolDrawer');
            root.addChild(drawer);
            const ui = drawer.addComponent(UITransform);
            ui.setContentSize(160, 300); // 竖排容器
            // 使用 Widget 贴合屏幕右下角（根节点有完整尺寸）
            const wg = drawer.addComponent(Widget);
            wg.isAlignBottom = true; wg.bottom = 145; // 紧贴底栏之上
            wg.isAlignRight = true; wg.right = 12;
            wg.updateAlignment();
            drawer.setSiblingIndex(9999); // 显示在最上层
            // 图层统一为 UI_2D，避免不可见
            drawer.layer = root.layer;
            drawer.active = false;
        }

        // 3) 构建两个按钮（刷新/锤子）- 竖排（包含与底栏一致的背景）
        const ensureToolButton = async (name: 'refreshBtn'|'hammerBtn', labelText: string, offsetY: number, uuid: string, pathFallbacks: string[]) => {
            let n = drawer.getChildByName(name);
            if (!n) {
                n = new Node(name);
                drawer.addChild(n);
                const ui = n.addComponent(UITransform); ui.setContentSize(120, 120);
                // 背景放在父节点上
                const spBg = n.addComponent(Sprite); spBg.sizeMode = Sprite.SizeMode.CUSTOM; spBg.color = new Color(255,255,255,255);
                if (commonBgSF) { spBg.spriteFrame = commonBgSF; ui.setContentSize(118,121); }
                const btn = n.addComponent(Button); btn.transition = Button.Transition.SCALE; btn.zoomScale = 0.95;
                // 图标用子节点
                const iconNode = new Node('icon'); n.addChild(iconNode);
                const iconUI = iconNode.addComponent(UITransform); iconUI.setContentSize(78, 78);
                const sp = iconNode.addComponent(Sprite); sp.sizeMode = Sprite.SizeMode.CUSTOM; sp.color = new Color(255,255,255,255);
                const labNode = new Node('Label'); n.addChild(labNode);
                labNode.addComponent(UITransform).setContentSize(120, 28);
                labNode.setPosition(0, -70);
                const lab = labNode.addComponent(Label); lab.string = labelText; lab.fontSize = 22;
                if (name === 'refreshBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_refreshBtn(), this);
                if (name === 'hammerBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_hammerBtn(), this);
                // 确保子节点也在 UI_2D 图层
                n.layer = this.node.layer;
                labNode.layer = this.node.layer; iconNode.layer = this.node.layer;

                // 绑定图标（优先路径，再兜底 UUID，再兜底 Texture）
                let sf: SpriteFrame = null;
                for (const p of pathFallbacks) {
                    try { sf = await ResLoadHelper.loadAssetSync(`${p}/spriteFrame`, SpriteFrame) as SpriteFrame; } catch {}
                    if (sf) break;
                    try { sf = await ResLoadHelper.loadCommonAssetSync(p, SpriteFrame) as SpriteFrame; } catch {}
                    if (sf) break;
                }
                if (!sf) {
                    // UUID 方式兜底（可能受分包限制）
                    try { sf = await ResLoadHelper.loadUuidAssetSync(uuid, SpriteFrame) as SpriteFrame; } catch {}
                }
                if (sf) {
                    sp.spriteFrame = sf;
                    // 有图标就隐藏文字
                    labNode.active = false;
                }
            }
            n.setPosition(0, offsetY);
        };

        await ensureToolButton(
            'refreshBtn', '刷新', 60,
            'b65b55f9-85a2-4b72-b899-3b105b5a6a62@f9941',
            ['powerups/shuaxin', 'ui2/tools/shuaxin', 'ui2/refresh', 'tools/refresh', 'refresh']
        );
        await ensureToolButton(
            'hammerBtn', '锤子', -60,
            '00e2ebb8-6330-4257-9c77-fe9c45885418@f9941',
            ['powerups/chuizi', 'ui2/tools/chuizi', 'ui2/hammer', 'tools/hammer', 'hammer']
        );
        this.bindDrawerAddButtons(drawer);
        this.sanitizeMoreClickBindings(proPanel);
    }

    // 移除除了 setBtn/moreBtn 之外任何节点上错误绑定的 onClick_moreBtn（避免点击 tool1 打开抽屉）
    private sanitizeMoreClickBindings(proPanel: Node) {
        const isMoreNode = (n: Node) => n?.name === 'setBtn' || n?.name === 'moreBtn';
        const stack: Node[] = [proPanel];
        while (stack.length) {
            const n = stack.pop(); if (!n) continue;
            const btn = n.getComponent(Button);
            if (btn && !isMoreNode(n) && Array.isArray((btn as any).clickEvents)) {
                (btn as any).clickEvents = (btn as any).clickEvents.filter((ev: any) => ev?.handler !== 'onClick_moreBtn');
            }
            n.children.forEach(c => stack.push(c));
        }
    }

    // 绑定抽屉内加号按钮（支持 addBtn 或 addBtn1；也支持位于 prompt 下的 addBtn）
    private bindDrawerAddButtons(drawer: Node) {
        const bindOne = (btnName: 'refreshBtn'|'hammerBtn') => {
            const btn = drawer.getChildByName(btnName);
            if (!btn) return;
            const prompt = btn.getChildByName('prompt');
            const addNode = btn.getChildByName('addBtn') || btn.getChildByName('addBtn1') || btn.getChildByName('addBtn5') || btn.getChildByName('addBtn6')
                || prompt?.getChildByName('addBtn') || prompt?.getChildByName('addBtn1') || prompt?.getChildByName('addBtn5') || prompt?.getChildByName('addBtn6');
            if (!addNode) return;
            addNode.off(Node.EventType.TOUCH_END);
            if (btnName === 'refreshBtn') addNode.on(Node.EventType.TOUCH_END, () => this.onClick_addRefreshBtn(), this);
            if (btnName === 'hammerBtn') addNode.on(Node.EventType.TOUCH_END, () => this.onClick_addHammerBtn(), this);
        };
        bindOne('refreshBtn');
        bindOne('hammerBtn');
    }

    /**
     * 展开/收起“更多”抽屉
     */
    private onClick_moreBtn() {
        if (this._drawerToggling) return;
        this._drawerToggling = true;
        // 兼容多位置：根节点、bottom 下、或 proppenal/proppenal-005 下
        let drawer = this.node.getChildByName('toolDrawer')
            || this.node.getChildByPath('bottom/toolDrawer')
            || this.node.getChildByPath('bottom/proppenal/toolDrawer')
            || this.node.getChildByPath('bottom/proppenal-005/toolDrawer')
            || this.node.getChildByPath('bottom/proppenal/proppenal-005/toolDrawer');
        if (!drawer) { console.warn('[onClick_moreBtn] toolDrawer missing'); return; }
        if (!drawer.active) {
            drawer.active = true;
            // 简化动画：只做缩放，避免引擎版本差异（无 UIOpacity）
            drawer.setScale(1, 0.6, 1);
            tween(drawer)
                .to(0.18, { scale: v3(1, 1, 1) }, { easing: 'backOut' })
                .call(()=>{ this._drawerToggling = false; })
                .start();
            // 打开时仅更新一次数量（不做缩放动效）
            try {
                this.updateDrawerToolCounts();
            } catch {}
        } else {
            // 收起并隐藏
            tween(drawer)
                .to(0.12, { scale: v3(1, 0.6, 1) })
                .call(() => { if (drawer && drawer.isValid) drawer.active = false; this._drawerToggling = false; })
                .start();
        }
    }

    /**
     * 在右上角放置设置悬浮按钮，点击打开设置
     */
    private setupFloatingSettingBtn() {
        const root = this.node;
        // 放在根节点，避免被 top 子节点遮挡；使用 Widget 对齐到右上角
        let btn = root.getChildByName('settingFloatBtn');
        if (!btn) {
            btn = new Node('settingFloatBtn');
            root.addChild(btn);
            btn.layer = root.layer;
            const ui = btn.addComponent(UITransform); ui.setContentSize(72, 72);
            const sp = btn.addComponent(Sprite); sp.sizeMode = Sprite.SizeMode.CUSTOM;
            const bt = btn.addComponent(Button); bt.transition = Button.Transition.SCALE; bt.zoomScale = 0.95;
            const wg = btn.addComponent(Widget);
            wg.isAlignTop = true; wg.top = 16;
            wg.isAlignRight = true; wg.right = 16;
            wg.updateAlignment();
            btn.setSiblingIndex(99999);
            btn.on(Node.EventType.TOUCH_END, () => this.onClick_setBtn(), this);

            // 沿用底部 setBtn 的齿轮图标
            const proPanel = this.viewList.get(PathMap.gameView.proPanel) || this.node.getChildByPath('bottom/proppenal');
            try {
                const bottomSet = proPanel?.getChildByName('setBtn');
                const bottomSp = bottomSet?.getComponent(Sprite);
                if (bottomSp?.spriteFrame) sp.spriteFrame = bottomSp.spriteFrame;
            } catch {}
            console.log('[floating-setting] created');
        }
    }

    /**
     * 终极兜底：强制创建抽屉与按钮，并为任意层级的 setBtn 绑定点击事件。
     */
    private forceSetupMoreUIHard() {
        const root = this.node;
        const findByNameDeep = (n: Node, name: string): Node[] => {
            const out: Node[] = [];
            const dfs = (x: Node) => { if (!x) return; if (x.name === name) out.push(x); x.children.forEach(dfs); };
            dfs(n); return out;
        };
        // 1) 绑定 setBtn 点击（只绑定到自身，避免二次触发）
        const allSetBtns = findByNameDeep(root, 'setBtn');
        for (const sb of allSetBtns) {
            const b = sb.getComponent(Button);
            if (b) { try { (b as any).clickEvents = []; } catch {} }
            sb.off(Node.EventType.TOUCH_END, this.onClick_moreBtn, this);
            sb.on(Node.EventType.TOUCH_END, (evt: any)=>{ try{evt?.stopPropagation?.();}catch{} this.onClick_moreBtn(); }, this);
        }
        // 2) 若没有抽屉，则创建在根节点
        let drawer = root.getChildByName('toolDrawer');
        if (!drawer) {
            drawer = new Node('toolDrawer');
            root.addChild(drawer);
            const ui = drawer.addComponent(UITransform); ui.setContentSize(160, 300);
            const wg = drawer.addComponent(Widget); wg.isAlignBottom = true; wg.bottom = 145; wg.isAlignRight = true; wg.right = 12; wg.updateAlignment();
            drawer.setSiblingIndex(9999);
            const proPanel = this.viewList.get(PathMap.gameView.proPanel) || this.node.getChildByPath('bottom/proppenal');
            const getBottomBgSpriteFrame = (): SpriteFrame | null => {
                try {
                    let bgNode = proPanel?.getChildByName('propbg #34932');
                    if (!bgNode) {
                        for (const ch of proPanel?.children || []) { if (/^propbg/i.test(ch.name)) { bgNode = ch; break; } }
                    }
                    const sp1 = bgNode?.getComponent(Sprite);
                    if (sp1?.spriteFrame) return sp1.spriteFrame;
                } catch {}
                try {
                    const sb = proPanel?.getChildByName('setBtn');
                    const sp2 = sb?.getComponent(Sprite);
                    if (sp2?.spriteFrame) return sp2.spriteFrame;
                } catch {}
                return null;
            };
            const commonBgSF = getBottomBgSpriteFrame();

            const makeBtn = async (name: string, labelText: string, y: number, uuid: string, paths: string[]) => {
                const n = new Node(name); drawer.addChild(n);
                const ui2 = n.addComponent(UITransform); ui2.setContentSize(120,120);
                const spBg = n.addComponent(Sprite); spBg.sizeMode = Sprite.SizeMode.CUSTOM; if (commonBgSF) { spBg.spriteFrame = commonBgSF; ui2.setContentSize(118,121); }
                const bt = n.addComponent(Button); bt.transition = Button.Transition.SCALE; bt.zoomScale = 0.95;
                const icon = new Node('icon'); n.addChild(icon);
                const iconUI = icon.addComponent(UITransform); iconUI.setContentSize(78,78);
                const sp = icon.addComponent(Sprite); sp.sizeMode = Sprite.SizeMode.CUSTOM;
                const labNode = new Node('Label'); n.addChild(labNode);
                labNode.addComponent(UITransform).setContentSize(120,28); labNode.setPosition(0,-70);
                const lab = labNode.addComponent(Label); lab.string = labelText; lab.fontSize = 22;
                n.setPosition(0, y);
                if (name === 'refreshBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_refreshBtn(), this);
                if (name === 'hammerBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_hammerBtn(), this);
                let sf: SpriteFrame = null;
                for (const p of paths) {
                    try { sf = await ResLoadHelper.loadAssetSync(`${p}/spriteFrame`, SpriteFrame) as SpriteFrame; } catch {}
                    if (sf) break;
                    try { sf = await ResLoadHelper.loadCommonAssetSync(p, SpriteFrame) as SpriteFrame; } catch {}
                    if (sf) break;
                }
                if (!sf) { try { sf = await ResLoadHelper.loadUuidAssetSync(uuid, SpriteFrame) as SpriteFrame; } catch {} }
                if (sf) { sp.spriteFrame = sf; labNode.active = false; }
            };
            // 刷新/锤子
            // 竖排：刷新在上、锤子在下
            makeBtn('refreshBtn','刷新', 60,'b65b55f9-85a2-4b72-b899-3b105b5a6a62@f9941',['powerups/shuaxin','ui2/tools/shuaxin','ui2/refresh','tools/refresh','refresh']);
            makeBtn('hammerBtn','锤子',-60,'00e2ebb8-6330-4257-9c77-fe9c45885418@f9941',['powerups/chuizi','ui2/tools/chuizi','ui2/hammer','tools/hammer','hammer']);
            drawer.active = true; // 首次创建直接显示，方便你立刻看见
        }
    }
    /**
     * 在底栏动态创建刷新/锤子按钮，便于测试新功能，不修改 prefab
     */
    private ensureExtraToolButtons() {
        console.log('[ensureExtraToolButtons] enter');
        // 1) 找到底栏容器：优先 PathMap，找不到时回退 proppenal-005
        let panel = this.viewList.get(PathMap.gameView.proPanel);
        if (!panel || !panel.active) {
            try {
                const alt = this.node.getChildByPath('bottom/proppenal-005');
                if (alt && alt.active) panel = alt;
            } catch {}
        }
        // 再次兜底：在 bottom 下找名字含 proppenal 的且包含 tool1 的容器
        if (!panel) {
            const bottom = this.node.getChildByName('bottom');
            if (bottom) {
                for (const ch of bottom.children) {
                    if (/proppenal/i.test(ch.name) && ch.getChildByName('tool1')) { panel = ch; break; }
                }
            }
        }
        if (!panel) { console.warn('[ensureExtraToolButtons] 未找到底栏容器'); return; }
        console.log('[ensureExtraToolButtons] using panel:', panel?.name);
        const makeBtn = (name: string, labelText: string, x: number) => {
            let n = panel.getChildByName(name);
            if (n) return n;
            n = new Node(name);
            panel.addChild(n);
            const ui = n.addComponent(UITransform); ui.setContentSize(120, 120);
            const sp = n.addComponent(Sprite); sp.color = new Color(230, 240, 255, 255);
            const btn = n.addComponent(Button); btn.transition = Button.Transition.SCALE; btn.zoomScale = 0.95;
            const labNode = new Node('Label'); n.addChild(labNode);
            const labUI = labNode.addComponent(UITransform); labUI.setContentSize(120, 30);
            labNode.setPosition(0, -70);
            const lab = labNode.addComponent(Label); lab.string = labelText; lab.fontSize = 24; lab.color = new Color(60, 60, 60, 255);
            n.setPosition(x, panel.position.y, 0);
            if (name === 'refreshBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_refreshBtn(), this);
            if (name === 'hammerBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_hammerBtn(), this);
            (async () => {
                const tryLoad = async (paths: string[]) => {
                    for (const p of paths) {
                        try { const sf = await ResLoadHelper.loadAssetSync(p + '/spriteFrame', SpriteFrame); if (sf) return sf; } catch {}
                    }
                    return null;
                };
                const cands = name === 'refreshBtn'
                    ? ['ui2/tools/refresh', 'powerups/refresh', 'ui2/refresh', 'tools/refresh', 'refresh']
                    : ['ui2/tools/hammer', 'powerups/hammer', 'ui2/hammer', 'tools/hammer', 'hammer'];
                const sf = await tryLoad(cands);
                if (sf) { const sp2 = n.getComponent(Sprite)!; sp2.spriteFrame = sf; sp2.color = new Color(255,255,255,255); labNode.active = false; }
            })();
            return n;
        };
        const tool1 = panel.getChildByName('tool1') || panel.getChildByName('toolBtn1') || panel.getChildByName('tool-001');
        const tool4 = panel.getChildByName('tool4') || panel.getChildByName('toolBtn4') || panel.getChildByName('tool-004');
        const baseX1 = tool1 ? tool1.position.x : -288;
        const baseX4 = tool4 ? tool4.position.x : 288;
        const step = (baseX4 - baseX1) / 3; // 四个的步进
        makeBtn('refreshBtn', '刷新', baseX4 + step);
        makeBtn('hammerBtn', '锤子', baseX4 + step * 2);
        console.log('[ensureExtraToolButtons] done.');
    }

    /** Replenish new blocks to fill gaps */
    async checkReplenishBlock() {
        return new Promise(async resolve => {
            let replenishCount = 0;
            let completedCount = 0;

            // 从底部开始检查，确保从下往上填补
            for (let j = 0; j < this.V; j++) {
                for (let i = 0; i < this.H; i++) {
                    let block = this.blockArr[i][j];
                    let isHide = App.gameLogic.checkInHideList(i, j);
                    if (!block && !isHide) {
                        replenishCount++;
                        let pos = this.blockPosArr[i][this.V - 1]
                        let newBlock = this.addBlock(i, j, v3(pos.x, pos.y + Constant.Width + 20, 1));
                        if (newBlock) {
                            this.blockArr[i][j] = newBlock;
                            tween(newBlock)
                                .to(0.5, { position: this.blockPosArr[i][j] }, { easing: 'backOut' })
                                .call(() => {
                                    completedCount++;
                                    if (completedCount >= replenishCount) {
                                        resolve("");
                                    }
                                })
                                .start();
                        } else {
                            replenishCount--; // 如果创建失败，减少计数
                        }
                    }
                }
            }

            // 如果没有需要补充的方块，直接resolve
            if (replenishCount === 0) {
                resolve("");
            }
        });
    }

    async initLayout() {
        this.clearData();
        await this.gridMgr.initGrid();
        this.hideList = App.gameLogic.hideList;
        let gap = 0;
        let width = Constant.Width;
        let count = 0;
        for (let i = 0; i < this.H; i++) {
            this.blockArr.push([]);
            this.blockPosArr.push([]);
            for (let j = 0; j < this.V; j++) {
                if (App.gameLogic.hideFullList.length < this.H * this.V) {
                    App.gameLogic.hideFullList.push([i, j]);
                }
                let xx = (width + gap) * (i + 0) - (width + gap) * (this.H - 1) / 2;
                let yy = (width + gap) * (j + 0) - (width + gap) * (this.V - 1) / 2;
                let pos = v3(xx, yy, 1);
                this.blockPosArr[i][j] = pos;
                if (App.gameLogic.checkInHideList(i, j)) {
                    this.blockArr[i][j] = null;
                    continue;
                }
                count++;
                let block = this.addBlock(i, j, pos);
                if (block) {
                    block.setScale(v3(0, 0, 0));
                    tween(block).to(count / 100, { scale: v3(1, 1, 1) }).start();
                    this.blockArr[i][j] = block;
                } else {
                    console.error(`❌ 创建游戏方块失败 [${i},${j}]，跳过该位置`);
                    this.blockArr[i][j] = null;
                }
            }
        }
        await ToolsHelper.delayTime(0.8);
        // Auto detect and eliminate matched elements
        this.autoEliminateLoop();
        /** Tool bombs selected when entering game */
        let list = App.gameLogic.toolsArr;
        for (let i = 0; i < list.length; i++) {
            this.throwTools(list[i]);
        }
        App.gameLogic.toolsArr = [];
    }

    addBlock(i: number, j: number, pos: Vec3 = null) {
        if (!this.gridPre) {
            console.error(`❌ gridPre 为 null，无法创建方块 [${i},${j}]`);
            return null;
        }

        let block = instantiate(this.gridPre);
        if (!block) {
            console.error(`❌ 创建方块失败 [${i},${j}]`);
            return null;
        }

        this.gridNode.addChild(block);
        const gridComponent = block.getComponent(gridCmpt);
        if (gridComponent) {
            gridComponent.initData(i, j);
        } else {
            console.error(`❌ 找不到 gridCmpt 组件 [${i},${j}]`);
        }

        if (pos) {
            block.setPosition(pos);
        }
        return block;
    }

    clearData() {
        App.gameLogic.resetHdeList(this.level);
        if (this.blockArr.length < 1) return;
        for (let i = 0; i < this.H; i++) {
            for (let j = 0; j < this.V; j++) {
                let block = this.blockArr[i][j];
                if (block) {
                    block.destroy();
                }
            }
        }
        this.blockArr = [];
        this.blockPosArr = [];
        this.shouldStartChange = false;
        this.hasStartedTouch = false;
        this.curScore = 0;
        this.hasWon = false;
    }
    /** Add score */
    addScoreByType(type: number) {
        if (type > this.data.blockRatio.length - 1) {
            type = this.data.blockRatio.length - 1;
        }
        let score = this.data.blockRatio[type];
        this.curScore += score;
        this.updateScorePercent();
    }
    /** Flying animation */
    async flyItem(type: number, pos: Vec3) {
        let idx = this.data.mapData[0].m_id.indexOf(type);
        console.log(`flyItem: 元素类型${type}, 在目标中的索引=${idx}, 目标列表=`, this.data.mapData[0].m_id);
        if (idx < 0) {
            console.log(`元素类型${type}不是目标，跳过统计`);
            return;
        }

        // 验证目标数组状态
        console.log(`flyItem前目标状态:`, this.coutArr.map((item, index) => `目标${index}[类型${item[0]}]:${item[1]}`));

        let item = instantiate(this.gridPre);
        let tempPos = new Vec3();
        let targetPos = new Vec3();
        /** Convert world space to node space */
        this.node.getComponent(UITransform).convertToNodeSpaceAR(pos, tempPos)

        // 根据目标数量选择正确的目标容器
        let targetContainer = this.coutArr.length <= 2 ? this.target1 : this.target2;
        this.node.getComponent(UITransform).convertToNodeSpaceAR(targetContainer.worldPosition, targetPos)

        item.setPosition(tempPos);
        this.node.addChild(item);
        item.getComponent(gridCmpt).setType(type);

        // 减少时间随机性，确保更一致的动画完成时间
        let time = 0.8 + Math.random() * 0.4; // 0.8-1.2秒，范围更小
        item.setScale(0.5, 0.5, 0.5);
        // 开始飞行动画，计数器+1
        this.flyingAnimationCount++;
        
        tween(item).to(time, { position: targetPos }, { easing: 'backIn' }).call(() => {
            this.handleLevelTarget(type);
            item.destroy();
            // 动画完成，计数器-1
            this.flyingAnimationCount--;
            // 检查是否所有动画都完成了
            if (this.flyingAnimationCount <= 0) {
                console.log(`✅ 所有飞行动画完成 - 胜利:${this.hasWon}, 剩余步数:${this.stepCount}, 需要延迟检查:${this.needCheckAfterAnimation}`);
                
                if (this.hasWon) {
                    // 胜利状态优先处理：继续处理剩余步数或弹窗
                    if (this.stepCount > 0) {
                        console.log(`📦 动画完成后，还有剩余步数，执行handleLastSteps`);
                        this.handleLastSteps();
                    } else if (!this.resultShown) {
                        console.log(`🏆 动画完成后弹出胜利弹窗 - 关卡${this.level}`);
                        this.resultShown = true;
                        this.checkAndShowWinDialog();
                    }
                } else if (this.needCheckAfterAnimation) {
                    this.needCheckAfterAnimation = false;
                    this.checkResult();
                }
            }
            // App.audio.play('Full');
        }).start();
    }

    handleLevelTarget(type: number) {
        // 如果游戏已经胜利，不再处理目标计数
        if (this.hasWon) return;
        
        for (let i = 0; i < this.coutArr.length; i++) {
            if (type == this.coutArr[i][0] && this.coutArr[i][1] > 0) {
                this.coutArr[i][1]--;
                break; // 找到匹配的目标后立即跳出循环
            }
        }
        
        this.updateTargetCount();
    }

    /*********************************************  btn *********************************************/
    /*********************************************  btn *********************************************/
    /*********************************************  btn *********************************************/
    evtReplay() {
        this.loadExtraData(this.level);
    }
    executeDebugAction() {
        this.loadExtraData(this.level);
        // this.handleLastSteps();
    }

    /** Settings */
    openGameSettings() {
        App.view.openView(ViewName.Single.esettingGameView);
    }

    /** Buy coins (shop disabled → show ad) */
    enterShopMode() {
        App.audio.play('ui_touch_feedback');
        (async () => {
            try {
                const { Advertise } = await import('../../wx/advertise');
                Advertise.showVideoAds();
            } catch (e) {
                console.warn('lazy load advertise failed:', e);
                App.view.showMsgTips('商店已停用');
            }
        })();
    }

    /** Pause */
    async pauseGameplay() {
        App.audio.play('ui_touch_feedback');
        App.view.openView(ViewName.Single.esettingGameView);
    }

    /** Add tool, ad slot */
    onClickAddButton(btnNode: Node) {
        App.audio.play('ui_touch_feedback');
        // 临时调试：把 toolBtn3/4 映射为“锤子/刷新”，便于你直接测试
        if (this.debugNewTools) {
            if (btnNode.name === 'toolBtn3') { this.prepareHammerTool(); return; }
            if (btnNode.name === 'toolBtn4') { this.useRefreshTool(); return; }
        }
        let type: number = -1;
        switch (btnNode.name) {
            case "addBtn1":
                type = Bomb.bomb;
                break;
            case "addBtn2":
                type = Bomb.hor;
                break;
            case "addBtn3":
                type = Bomb.ver;
                break;
            case "addBtn4":
                type = Bomb.allSame;
                break;
        }
        // 显示广告获取道具
        (async () => {
            try {
                const { Advertise } = await import('../../wx/advertise');
                Advertise.showVideoAdsForTool(
            type,
            () => {
                // 广告播放成功，获得道具
                console.log(`广告播放完成，获得道具！`);
                App.view.showMsgTips(`获得道具！`);
                
                // 更新道具数量显示
                this.updateToolsInfo();
            },
            () => {
                // 广告播放失败或用户取消
                console.log("广告播放失败或用户取消");
                App.view.showMsgTips("未获得道具");
            }
                );
            } catch (e) {
                console.warn('lazy load advertise failed:', e);
            }
        })();
    }
    private isUsingBomb: boolean = false;
    /** Tool/Power-up */
    onClickToolButton(btnNode: Node) {
        App.audio.play('ui_touch_feedback');
        if (this.isUsingBomb) return;

        // User action, reset hint timer
        this.resetHintTimer();
        
        this.isUsingBomb = true;
        this.scheduleOnce(() => {
            this.isUsingBomb = false;
            this.shouldStartChange = false;
            this.hasStartedTouch = false;
        }, 1);
        let type: number = -1;
        switch (btnNode.name) {
            case "toolBtn1":
                type = Bomb.bomb;
                break;
            case "toolBtn2":
                type = Bomb.hor;
                break;
            case "toolBtn3":
                type = Bomb.ver;
                break;
            case "toolBtn4":
                type = Bomb.allSame;
                break;
        }
        let bombCount = GlobalFuncHelper.getBomb(type);
        if (bombCount <= 0) {
            // 道具不足时显示广告获取道具
            this.showGameToolInsufficientDialog(type, btnNode);
            return;
        }
        GlobalFuncHelper.setBomb(type, -1);
        let pos = btnNode.worldPosition;
        this.throwTools(type, pos);
        this.updateToolsInfo();
        // 任务：使用道具计数
        (async () => { try { (await import('../../core/taskManager')).Tasks.onToolUsed(); } catch {} })();
    }

    /** Watch ad when tool is insufficient during gameplay */
    showGameToolInsufficientDialog(toolType: any, btnNode: Node) {
        const toolNames = {
            [Bomb.hor]: "横向导弹",
            [Bomb.ver]: "竖向导弹", 
            [Bomb.bomb]: "炸弹",
            [Bomb.allSame]: "五消道具"
        };
        
        console.log(`游戏中道具${toolType}不足，直接跳转观看广告`);
        
        // 直接观看广告
        (async () => {
            try {
                const { Advertise } = await import('../../wx/advertise');
                Advertise.showVideoAdsForTool(
            toolType,
            () => {
                // 广告播放成功，获得道具
                console.log(`广告播放完成，获得${toolNames[toolType]}`);
                App.view.showMsgTips(`获得${toolNames[toolType]}！`);
                
                // 更新道具显示
                this.updateToolsInfo();
                
                // 自动使用该道具
                setTimeout(() => {
                    GlobalFuncHelper.setBomb(toolType, -1);
                    let pos = btnNode.worldPosition;
                    this.throwTools(toolType, pos);
                    this.updateToolsInfo();
                }, 500);
            },
            () => {
                // 广告播放失败或用户取消
                console.log("广告播放失败或用户取消");
                App.view.showMsgTips("未获得道具");
            }
                );
            } catch (e) {
                console.warn('lazy load advertise failed:', e);
            }
        })();
    }

    /**
     * 检测棋盘是否有可移动的元素
     * @returns Promise<boolean> 是否有可移动的元素
     */
    async detectPossibleMoves(): Promise<boolean> {
        return new Promise(resolve => {
            console.log("开始检测可能的移动...");
            const move = this._findFirstPossibleSwap && this._findFirstPossibleSwap();
            if (move) {
                console.log(`找到可移动组合：位置(${move.pos1.h},${move.pos1.v})与(${move.pos2.h},${move.pos2.v})`);
                resolve(true);
            } else {
                console.log('检查完成，未发现可移动元素');
                resolve(false);
            }
        });
    }

    /**
     * 在底栏动态创建刷新/锤子按钮，便于测试新功能，不修改 prefab
     */
    private ensureExtraToolButtons() {
        const panel = this.viewList.get(PathMap.gameView.proPanel);
        if (!panel) return;
        const makeBtn = (name: string, labelText: string, x: number) => {
            let n = panel.getChildByName(name);
            if (n) return n;
            n = new Node(name);
            panel.addChild(n);
            const ui = n.addComponent(UITransform); ui.setContentSize(120, 120);
            const sp = n.addComponent(Sprite); sp.color = new Color(230, 240, 255, 255);
            const btn = n.addComponent(Button); btn.transition = Button.Transition.SCALE; btn.zoomScale = 0.95;
            const labNode = new Node('Label'); n.addChild(labNode);
            const labUI = labNode.addComponent(UITransform); labUI.setContentSize(120, 30);
            labNode.setPosition(0, -70);
            const lab = labNode.addComponent(Label); lab.string = labelText; lab.fontSize = 24; lab.color = new Color(60, 60, 60, 255);
            n.setPosition(x, 0, 0);
            if (name === 'refreshBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_refreshBtn(), this);
            if (name === 'hammerBtn') n.on(Node.EventType.TOUCH_END, () => this.onClick_hammerBtn(), this);
            return n;
        };
        const tool1 = panel.getChildByName('tool1');
        const tool4 = panel.getChildByName('tool4');
        const baseX1 = tool1 ? tool1.position.x : -288;
        const baseX4 = tool4 ? tool4.position.x : 288;
        const step = (baseX4 - baseX1) / 3;
        makeBtn('refreshBtn', '刷新', baseX4 + step);
        makeBtn('hammerBtn', '锤子', baseX4 + step * 2);
    }

    /**
     * 检测两个元素交换后是否能形成消除
     */
    canMakeMatch(grid1: gridCmpt, grid2: gridCmpt): boolean {
        // 任一特效则可移动
        if (this.isBomb(grid1) || this.isBomb(grid2)) return true;
        // 差异化实现：模拟交换后，使用行/列 RLE 判断三个及以上连段
        const swap = (a: gridCmpt, b: gridCmpt) => { const t = a.type; a.type = b.type; b.type = t; };
        swap(grid1, grid2);
        const ok = this._checkHorizontal(grid1).length >= 3 || this._checkVertical(grid1).length >= 3
                || this._checkHorizontal(grid2).length >= 3 || this._checkVertical(grid2).length >= 3;
        swap(grid1, grid2);
        return ok;
    }

    /**
     * 检测指定位置是否能形成3连消除
     */
    checkPotentialMatch(grid: gridCmpt): boolean {
        // 使用 RLE 风格的水平/垂直检测
        return this._checkHorizontal(grid).length >= 3 || this._checkVertical(grid).length >= 3;
    }

    /**
     * 重新洗牌 - 打乱棋盘元素
     */
    async shuffleBoard() {
        console.log("开始洗牌...");

        // 1. 收集所有非特效元素的类型和位置
        let elementData = [];
        for (let h = 0; h < this.H; h++) {
            for (let v = 0; v < this.V; v++) {
                if (this.blockArr[h][v]) {
                    let grid = this.blockArr[h][v].getComponent(gridCmpt);
                    if (grid && !this.isBomb(grid)) {
                        elementData.push({ h, v, type: grid.type });
                    }
                }
            }
        }

        console.log(`收集到${elementData.length}个普通元素进行洗牌`);

        // 2. 提取类型并洗牌
        let types = elementData.map(item => item.type);
        for (let i = types.length - 1; i > 0; i--) {
            let j = Math.floor(Math.random() * (i + 1));
            [types[i], types[j]] = [types[j], types[i]];
        }

        // 3. 构建洗牌映射表（每个位置的新类型）
        const shuffleMap = new Map<string, number>();
        elementData.forEach((item, index) => {
            const key = `${item.h}_${item.v}`;
            shuffleMap.set(key, types[index]);
        });

        // 4. 播放 Sky-Shuffle 动画（在悬停时改变类型）
        await this.playSkyShuffleAnimation(shuffleMap);

        console.log("洗牌完成，重新分配了", elementData.length, "个元素");
    }

    /**
     * 播放洗牌特效动画 - 优化版本
     */
    async playShuffleAnimation(): Promise<void> {
        return new Promise(resolve => {
            // 所有元素随机旋转和缩放动画，增加波浪效果
            let animationCount = 0;
            let totalAnimations = 0;
            
            for (let h = 0; h < this.H; h++) {
                for (let v = 0; v < this.V; v++) {
                    if (this.blockArr[h][v]) {
                        let grid = this.blockArr[h][v].getComponent(gridCmpt);
                        if (grid && !this.isBomb(grid)) {
                            totalAnimations++;
                            
                            // 基于位置计算波浪延迟，从左上角向右下角传播
                            let waveDelay = (h + v) * 0.05;
                            // 添加随机因子，让动画更自然
                            let randomDelay = Math.random() * 0.3;
                            let finalDelay = waveDelay + randomDelay;
                            
                            this.scheduleOnce(() => {
                                // 更生动的旋转 + 缩放 + 弹性动画
                                let rotationAngle = (Math.random() - 0.5) * 720; // 更大的旋转角度
                                
                                tween(this.blockArr[h][v])
                                    // 第一阶段：旋转并缩小，添加轻微的位置偏移
                                    .to(0.15, { 
                                        scale: v3(0.05, 0.05, 1),
                                        angle: rotationAngle,
                                        position: v3(
                                            this.blockArr[h][v].position.x + (Math.random() - 0.5) * 20,
                                            this.blockArr[h][v].position.y + (Math.random() - 0.5) * 20,
                                            this.blockArr[h][v].position.z
                                        )
                                    })
                                    // 第二阶段：弹性恢复，回到原位
                                    .to(0.25, { 
                                        scale: v3(1.1, 1.1, 1),
                                        angle: 0,
                                        position: this.blockPosArr[h][v]
                                    })
                                    // 第三阶段：轻微回弹
                                    .to(0.1, { 
                                        scale: v3(1, 1, 1)
                                    })
                                    .call(() => {
                                        animationCount++;
                                        if (animationCount >= totalAnimations) {
                                            resolve();
                                        }
                                    })
                                    .start();
                            }, finalDelay);
                        }
                    }
                }
            }
            
            // 如果没有需要动画的元素，直接完成
            if (totalAnimations === 0) {
                resolve();
            }
            
            // 播放洗牌音效
            App.audio.play('banner_dismiss_audio');
        });
    }

    /**
     * Sky-Shuffle 全盘飞散重排动画
     * 5阶段动画: Lift → Scatter → Hover → Drop → Land
     * @param shuffleMap 洗牌映射表，key: "h_v", value: 新类型
     */
    async playSkyShuffleAnimation(shuffleMap: Map<string, number>): Promise<void> {
        console.log("🎬 开始 Sky-Shuffle 动画");

        return new Promise(resolve => {
            // 禁用交互
            this.isAnimating = true;

            // 生成随机序列（连珠落地节奏）
            const sequence = this.generateShuffleSequence();

            let animationCount = 0;
            const totalAnimations = sequence.length;

            // 并发启动所有棋子动画
            sequence.forEach((index, i) => {
                const h = Math.floor(index / this.V);
                const v = index % this.V;

                if (this.blockArr[h][v]) {
                    const grid = this.blockArr[h][v].getComponent(gridCmpt);
                    if (grid && !this.isBomb(grid)) {
                        // 获取这个位置的新类型
                        const key = `${h}_${v}`;
                        const newType = shuffleMap.get(key);

                        // 每个棋子延迟 18ms 启动
                        this.scheduleOnce(() => {
                            this.animateOnePiece(h, v, newType).then(() => {
                                animationCount++;
                                if (animationCount >= totalAnimations) {
                                    this.isAnimating = false;
                                    console.log("🎬 Sky-Shuffle 动画完成");
                                    resolve();
                                }
                            });
                        }, i * 0.018);
                    } else {
                        animationCount++;
                    }
                } else {
                    animationCount++;
                }
            });

            // 如果没有需要动画的元素，直接完成
            if (totalAnimations === 0) {
                this.isAnimating = false;
                resolve();
            }

            // 播放音效
            App.audio.play('banner_dismiss_audio');
        });
    }

    /**
     * 生成洗牌序列（Fisher-Yates 随机打乱）
     */
    private generateShuffleSequence(): number[] {
        const indices: number[] = [];

        // 收集所有有效索引
        for (let h = 0; h < this.H; h++) {
            for (let v = 0; v < this.V; v++) {
                if (this.blockArr[h][v]) {
                    const grid = this.blockArr[h][v].getComponent(gridCmpt);
                    if (grid && !this.isBomb(grid)) {
                        indices.push(h * this.V + v);
                    }
                }
            }
        }

        // Fisher-Yates 洗牌
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }

        return indices;
    }

    /**
     * 单个棋子的 5 阶段动画
     * @param h 行索引
     * @param v 列索引
     * @param newType 新的棋子类型（在悬停阶段会切换到这个类型）
     */
    private async animateOnePiece(h: number, v: number, newType: number): Promise<void> {
        return new Promise(resolve => {
            const node = this.blockArr[h][v];
            const grid = node.getComponent(gridCmpt);
            const originalPos = this.blockPosArr[h][v].clone();
            const random = () => Math.random();

            // 随机参数
            const liftHeight = 12 + random() * 4;
            const scatterDuration = 0.18 + random() * 0.04;
            const hoverDuration = 0.06 + random() * 0.02;
            const dropDuration = 0.14 + random() * 0.04;

            // 计算贝塞尔曲线路径中间点（飞散路径）
            const midX = originalPos.x + (random() - 0.5) * 16;
            const midY = originalPos.y + 22 + random() * 12;
            const hoverHeight = 4;

            // 用两段动画模拟贝塞尔曲线：先上升弧线，再下降弧线
            const scatterDuration1 = scatterDuration * 0.5;
            const scatterDuration2 = scatterDuration * 0.5;

            tween(node)
                // 阶段1: Lift (抬起) 80ms
                .to(0.08, {
                    position: v3(originalPos.x, originalPos.y + liftHeight, 0),
                    scale: v3(1.06, 1.06, 1),
                    angle: (random() - 0.5) * 12
                }, { easing: 'quadOut' })

                // 阶段2a: Scatter 上升段（飞散到最高点）
                .to(scatterDuration1, {
                    position: v3(midX, midY, 0),
                    scale: v3(0.98, 0.98, 1),
                    angle: (random() - 0.5) * 18
                }, { easing: 'quadOut' })

                // 阶段2b: Scatter 下降段（从最高点落向悬停点）
                .to(scatterDuration2, {
                    position: v3(originalPos.x, originalPos.y + hoverHeight, 0),
                    scale: v3(0.96, 0.96, 1),
                    angle: (random() - 0.5) * 24
                }, { easing: 'quadIn' })

                // 🔄 关键：在悬停前改变类型，这样视觉上"换脸"了
                .call(() => {
                    if (grid && newType !== undefined) {
                        grid.setType(newType);
                        console.log(`🔄 棋子 [${h},${v}] 在空中变身为类型 ${newType}`);
                    }
                })

                // 阶段3: Hover (悬停) 60-80ms
                .to(hoverDuration, {
                    position: v3(originalPos.x, originalPos.y + hoverHeight, 0),
                    scale: v3(1.0, 1.0, 1)
                }, { easing: 'sineInOut' })

                // 阶段4: Drop (下落) 140-180ms
                .to(dropDuration, {
                    position: originalPos,
                    angle: 0
                }, { easing: 'quartIn' })

                // 阶段5: Land (落地挤压) 90ms
                .to(0.045, {
                    scale: v3(1.06, 0.92, 1)
                })
                .to(0.045, {
                    scale: v3(1.0, 1.0, 1)
                }, { easing: 'backOut' })

                // 完成回调
                .call(() => {
                    // 生成尘粒效果（简化版，后续可优化）
                    this.spawnDustParticles(originalPos);
                    resolve();
                })
                .start();
        });
    }

    /**
     * 生成落地尘粒效果（简化版）
     */
    private spawnDustParticles(position: Vec3) {
        const particleCount = 8 + Math.floor(Math.random() * 5); // 8-12个

        for (let i = 0; i < particleCount; i++) {
            // 创建简单的粒子节点
            const particle = new Node('dust_particle');
            const sprite = particle.addComponent(Sprite);

            // 使用简单的白色方块作为粒子（可后续替换为专门的粒子图片）
            sprite.color = new Color(255, 255, 255, 180);
            particle.setScale(0.3, 0.3, 1);
            particle.setPosition(position);

            this.node.addChild(particle);

            // 随机方向飞散
            const angle = Math.random() * Math.PI * 2;
            const speed = 30 + Math.random() * 20;
            const targetX = position.x + Math.cos(angle) * speed;
            const targetY = position.y + Math.sin(angle) * speed;

            tween(particle)
                .to(0.18, {
                    position: v3(targetX, targetY, 0),
                    scale: v3(0, 0, 1)
                }, { easing: 'quadOut' })
                .call(() => {
                    particle.removeFromParent();
                    particle.destroy();
                })
                .start();
        }
    }

    /**
     * 检查是否需要洗牌并执行
     */
    async checkAndShuffle() {
        let hasPossibleMoves = await this.detectPossibleMoves();
        console.log("检查可移动元素结果:", hasPossibleMoves);
        
        if (!hasPossibleMoves) {
            console.log("没有可移动的元素，开始洗牌");
            await this.shuffleBoard();
            
            // 洗牌后检查是否有可以直接消除的元素
            let hasMatchesAfterShuffle = await this.detectMatches();
            console.log("洗牌后可消除元素检查结果:", hasMatchesAfterShuffle);
            
            if (hasMatchesAfterShuffle) {
                console.log("洗牌后发现可消除元素，开始自动消除");
                // 自动消除洗牌后产生的匹配
                let matchResult = await this.scanAndEliminateCombos();
                if (matchResult) {
                    // 如果有消除，继续检查是否有连锁消除
                    this.checkAgain();
                }
            } else {
                // 洗牌后没有可消除元素，再次检查可移动性，避免无限循环
                let hasMovesAfterShuffle = await this.detectPossibleMoves();
                console.log("洗牌后可移动元素检查结果:", hasMovesAfterShuffle);
                if (!hasMovesAfterShuffle) {
                    console.log("洗牌后仍无可移动元素，再次洗牌");
                    await this.shuffleBoard();
                    
                    // 再次洗牌后也要检查是否有可消除元素
                    let hasMatchesAfterSecondShuffle = await this.detectMatches();
                    if (hasMatchesAfterSecondShuffle) {
                        console.log("二次洗牌后发现可消除元素，开始自动消除");
                        let matchResult = await this.scanAndEliminateCombos();
                        if (matchResult) {
                            this.checkAgain();
                        }
                    }
                }
            }
        } else {
            console.log("发现可移动元素，无需洗牌");
        }
    }

    /**
     * 自动消除循环 - 进入游戏后自动检测并消除可消除的元素
     */
    async autoEliminateLoop() {
        console.log("开始自动消除检测...");
        
        // 检测是否有可消除的元素
        let hasMatches = await this.detectMatches();
        
        if (hasMatches) {
            console.log("发现可消除元素，开始自动消除...");
            // 使用现有的checkAgain方法进行消除，它会递归处理所有连锁反应
            this.checkAgain();
        } else {
            console.log("进入游戏时未发现可消除元素");
        }
        
        // 确保用户可以开始游戏
        this.hasStartedTouch = false;
        this.shouldStartChange = false;
    }

    /**
     * 检测当前棋盘是否存在可消除的组合
     * @returns Promise<boolean> 是否存在可消除的组合
     */
    async detectMatches(): Promise<boolean> {
        return new Promise(resolve => {
            for (let i = 0; i < this.H; i++) {
                for (let j = 0; j < this.V; j++) {
                    let item = this.blockArr[i][j];
                    if (!item || item.getComponent(gridCmpt).getMoveState()) continue;
                    
                    let gridComponent = item.getComponent(gridCmpt);
                    
                    // 检查水平方向
                    let hor: gridCmpt[] = this._checkHorizontal(gridComponent);
                    if (hor.length >= 3) {
                        console.log(`发现水平可消除组合，位置: (${i}, ${j}), 长度: ${hor.length}`);
                        resolve(true);
                        return;
                    }
                    
                    // 检查垂直方向
                    let ver: gridCmpt[] = this._checkVertical(gridComponent);
                    if (ver.length >= 3) {
                        console.log(`发现垂直可消除组合，位置: (${i}, ${j}), 长度: ${ver.length}`);
                        resolve(true);
                        return;
                    }
                }
            }
            resolve(false);
        });
    }

    /** Initialize hint system */
    initHintSystem() {
        this.clearAllHintTimers();
        this.startIdleTimer();
    }

    /** Reset hint timer */
    resetHintTimer() {
        // Clear all hint-related timers
        this.clearAllHintTimers();
        this.stopHintAnimation();
        // Restart idle timer
        this.startIdleTimer();
    }

    /** Start idle timer (30 seconds) */
    startIdleTimer() {
        this.idleTimer = setTimeout(() => {
            this.showHintForPossibleMove();
        }, this.IDLE_TIME);
    }

    /** Clear all hint timers */
    clearAllHintTimers() {
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        }
        if (this.hintTimer) {
            clearInterval(this.hintTimer);
            this.hintTimer = null;
        }
    }

    /** Stop hint animation */
    stopHintAnimation() {
        if (this.shouldShowHint && this.hintElements) {
            this.shouldShowHint = false;
            // Restore normal state of hinted elements
            this.resetHintElementsScale();
            this.hintElements = null;
        }
    }

    /** Show hint for possible move */
    async showHintForPossibleMove() {
        console.log("30秒无操作，开始寻找可提示的移动");
        
        const moveInfo = await this.findFirstPossibleMove();
        if (moveInfo) {
            this.hintElements = moveInfo;
            this.shouldShowHint = true;
            console.log(`显示提示：位置(${moveInfo.pos1.h},${moveInfo.pos1.v})与位置(${moveInfo.pos2.h},${moveInfo.pos2.v})`);
            this.startHintAnimation();
        } else {
            console.log("未找到可移动的元素，无法显示提示");
            try { await this.checkAndShuffle(); } catch {}
            this.resetHintTimer();
        }
    }

    /** Find first possible move combination */
    async findFirstPossibleMove(): Promise<{pos1: {h: number, v: number}, pos2: {h: number, v: number}} | null> {
        return Promise.resolve(this._findFirstPossibleSwap ? this._findFirstPossibleSwap() : null);
    }

    /** Start hint animation */
    startHintAnimation() {
        if (!this.hintElements) return;
        
        this.hintTimer = setInterval(() => {
            if (!this.shouldShowHint || !this.hintElements) {
                this.clearAllHintTimers();
                return;
            }
            this.playHintBounce();
        }, this.HINT_INTERVAL);
        
        // 立即播放一次动画
        this.playHintBounce();
    }

    /** Play hint bounce animation */
    playHintBounce() {
        if (!this.hintElements) return;

        const element1 = this.blockArr[this.hintElements.pos1.h]?.[this.hintElements.pos1.v];
        const element2 = this.blockArr[this.hintElements.pos2.h]?.[this.hintElements.pos2.v];
        
        if (element1) {
            tween(element1)
                .to(0.2, { scale: v3(1.2, 1.2, 1) })
                .to(0.2, { scale: v3(1, 1, 1) })
                .start();
        }
        
        if (element2) {
            tween(element2)
                .to(0.2, { scale: v3(1.2, 1.2, 1) })
                .to(0.2, { scale: v3(1, 1, 1) })
                .start();
        }
    }

    /** Reset hint elements scale */
    resetHintElementsScale() {
        if (!this.hintElements) return;

        const element1 = this.blockArr[this.hintElements.pos1.h]?.[this.hintElements.pos1.v];
        const element2 = this.blockArr[this.hintElements.pos2.h]?.[this.hintElements.pos2.v];
        
        if (element1) {
            element1.setScale(1, 1, 1);
        }
        if (element2) {
            element2.setScale(1, 1, 1);
        }
    }

    /** Handle special logic for power-up element exchange */
    async handleSpecialExchange(one: gridCmpt, two: gridCmpt): Promise<boolean> {
        const isBomb1 = this.isBomb(one);
        const isBomb2 = this.isBomb(two);
        
        // 如果两个都不是炸弹，返回false
        if (!isBomb1 && !isBomb2) {
            return false;
        }
        
        // 如果只有一个是炸弹，不是特殊交换
        if (isBomb1 && !isBomb2 || !isBomb1 && isBomb2) {
            return false;
        }
        
        // 两个都是炸弹的特殊交换逻辑
        console.log(`特效元素交换: ${one.type} 与 ${two.type}`);
        
        // 四消和四消交换 → 特效叠加（已经实现，使用现有逻辑）
        if (this.isFourMatchBomb(one) && this.isFourMatchBomb(two)) {
            console.log("四消与四消交换，使用现有叠加逻辑");
            return false; // 让原有逻辑处理
        }
        
        // 四消和五消交换 → 五消随机选择目标，把所有该目标元素变成四消特效
        if ((this.isFourMatchBomb(one) && this.isFiveMatchBomb(two)) ||
            (this.isFiveMatchBomb(one) && this.isFourMatchBomb(two))) {
            console.log("四消与五消交换，五消随机选择目标并转换为四消特效");
            await this.handleFourFiveExchange(one, two);
            return true;
        }
        
        // 五消和五消交换 → 全屏消除
        if (this.isFiveMatchBomb(one) && this.isFiveMatchBomb(two)) {
            console.log("五消与五消交换，全屏消除");
            await this.handleFiveFiveExchange(one, two);
            return true;
        }
        
        return false;
    }

    /** Check if it's a four-match bomb (horizontal, vertical, area) */
    isFourMatchBomb(grid: gridCmpt): boolean {
        return grid.type === Bomb.hor || grid.type === Bomb.ver || grid.type === Bomb.bomb;
    }

    /** Check if it's a five-match bomb */
    isFiveMatchBomb(grid: gridCmpt): boolean {
        return grid.type === Bomb.allSame;
    }

    /** Handle four-match and five-match exchange */
    async handleFourFiveExchange(one: gridCmpt, two: gridCmpt) {
        // Determine which is four-match and which is five-match
        const fourMatch = this.isFourMatchBomb(one) ? one : two;
        const fiveMatch = this.isFiveMatchBomb(one) ? one : two;
        
        console.log(`四消类型: ${fourMatch.type}, 五消类型: ${fiveMatch.type}`);
        
        // 五消随机选择一种目标元素类型
        let targetType = await this.selectRandomTargetType(fiveMatch);
        console.log(`五消选择的目标类型: ${targetType}`);
        
        if (targetType >= 0) {
            // 找到所有该类型的元素，并将它们转换为四消特效
            let convertedElements: gridCmpt[] = [];
            for (let i = 0; i < this.H; i++) {
                for (let j = 0; j < this.V; j++) {
                    let item = this.blockArr[i][j];
                    if (item) {
                        let gridComp = item.getComponent(gridCmpt);
                        if (gridComp && gridComp.type === targetType) {
                            // 将该元素转换为四消特效
                            gridComp.setType(fourMatch.type);
                            convertedElements.push(gridComp);
                            console.log(`位置(${i},${j})的元素从类型${targetType}转换为四消类型${fourMatch.type}`);
                        }
                    }
                }
            }
            console.log(`转换了 ${convertedElements.length} 个元素为四消特效类型 ${fourMatch.type}`);
        }
        
        // 播放五消的视觉效果
        await this.playFiveMatchEffect(fiveMatch);
        
        // 延迟等待转换完成
        await ToolsHelper.delayTime(0.3);
        
        // 收集所有需要触发的炸弹（包括原四消和转换后的四消）
        let bombsToTrigger: gridCmpt[] = [];
        
        // 先添加原四消炸弹
        bombsToTrigger.push(fourMatch);
        
        // 再添加所有转换后的四消炸弹（排除原来的四消位置）
        for (let i = 0; i < this.H; i++) {
            for (let j = 0; j < this.V; j++) {
                let item = this.blockArr[i][j];
                if (item) {
                    let gridComp = item.getComponent(gridCmpt);
                    if (gridComp && gridComp.type === fourMatch.type && 
                        !(gridComp.h === fourMatch.h && gridComp.v === fourMatch.v)) {
                        bombsToTrigger.push(gridComp);
                    }
                }
            }
        }
        
        console.log(`准备触发 ${bombsToTrigger.length} 个四消炸弹（包括原位置和转换后的）`);
        
        // 先收集所有炸弹的影响列表和播放所有特效
        let allAffectedElements: gridCmpt[] = [];
        let bombEffectPromises = [];
        
        for (let bomb of bombsToTrigger) {
            console.log(`触发位置(${bomb.h},${bomb.v})的四消炸弹，类型:${bomb.type}`);
            
            // 播放特效但不获取影响列表（避免节点被销毁问题）
            bombEffectPromises.push(this.playBombEffect(bomb));
            
            // 手动计算影响的元素，避免依赖可能被销毁的节点
            let affectedList = this.calculateBombAffectedElements(bomb);
            
            // 添加到总影响列表（不包括炸弹本身）
            for (let element of affectedList) {
                if (!(element.h === bomb.h && element.v === bomb.v)) {
                    // 避免重复添加
                    if (!allAffectedElements.find(existing => existing.h === element.h && existing.v === element.v)) {
                        allAffectedElements.push(element);
                    }
                }
            }
        }
        
        // 等待所有特效播放完成
        await Promise.all(bombEffectPromises);
        
        // 统一处理所有受影响的元素
        if (allAffectedElements.length > 0) {
            await this.handleSamelistBomb(allAffectedElements);
        }
        
        // 最后移除所有触发过的炸弹
        await ToolsHelper.delayTime(0.2);
        await this.handleSamelistBomb(bombsToTrigger);
    }

    /** 处理五消与五消交换 → 全屏消除 */
    async handleFiveFiveExchange(one: gridCmpt, two: gridCmpt) {
        console.log("五消与五消交换，执行全屏消除");
        
        // 播放两个五消的特效
        await Promise.all([
            this.playFiveMatchEffect(one),
            this.playFiveMatchEffect(two)
        ]);
        
        // 全屏消除所有非炸弹元素
        let allElements: gridCmpt[] = [];
        for (let i = 0; i < this.H; i++) {
            for (let j = 0; j < this.V; j++) {
                let item = this.blockArr[i][j];
                if (item) {
                    let gridComp = item.getComponent(gridCmpt);
                    if (gridComp && !this.isBomb(gridComp)) {
                        allElements.push(gridComp);
                    }
                }
            }
        }
        
        // 统计各个类型的元素数量
        let typeCount = {};
        let targetTypes = this.data.mapData[0].m_id; // 获取目标类型列表
        let targetElementsCount = {};
        
        allElements.forEach(element => {
            if (typeCount[element.type]) {
                typeCount[element.type]++;
            } else {
                typeCount[element.type] = 1;
            }
            
            // 单独统计目标类型的元素数量
            if (targetTypes.includes(element.type)) {
                if (targetElementsCount[element.type]) {
                    targetElementsCount[element.type]++;
                } else {
                    targetElementsCount[element.type] = 1;
                }
            }
        });
        
        console.log(`=== 全屏消除统计 ===`);
        console.log(`总共消除 ${allElements.length} 个元素`);
        console.log(`所有类型分布:`, typeCount);
        console.log(`当前目标类型:`, targetTypes);
        console.log(`目标类型元素数量:`, targetElementsCount);
        console.log(`当前目标完成状态:`, this.coutArr.map((item, index) => `目标${index}[类型${item[0]}]:${item[1]}`));
        
        // 播放全屏消除动画
        App.audio.play("rocket_launch_sound");
        for (let element of allElements) {
            let particle = instantiate(this.particlePre);
            this.effNode.addChild(particle);
            particle.setPosition(one.node.position); // 从第一个五消位置发出粒子
            particle.children.forEach(item => {
                item.active = item.name == "move";
            });
            tween(particle).to(0.5, { position: element.node.position }).call(async (particle) => {
                await ToolsHelper.delayTime(0.2);
                particle.destroy();
            }).start();
        }
        
        await ToolsHelper.delayTime(0.7);
        
        // 处理所有被消除的元素
        await this.handleSamelistBomb(allElements.concat([one, two]));
    }

    /** 为五消选择随机目标类型 */
    async selectRandomTargetType(fiveMatch: gridCmpt): Promise<number> {
        let targetType = -1;
        
        // 先尝试从周围找一个非炸弹类型
        for (let i = fiveMatch.h - 1; i <= fiveMatch.h + 1 && i < this.H; i++) {
            for (let j = fiveMatch.v - 1; j <= fiveMatch.v + 1 && j < this.V; j++) {
                if (i < 0 || j < 0) continue;
                let item = this.blockArr[i][j];
                if (item) {
                    let gridComp = item.getComponent(gridCmpt);
                    if (gridComp && !this.isBomb(gridComp) && targetType < 0) {
                        targetType = gridComp.type;
                        break;
                    }
                }
            }
            if (targetType >= 0) break;
        }
        
        // 如果周围没有找到，随机选择一个类型
        if (targetType < 0) {
            targetType = Math.floor(Math.random() * App.gameLogic.blockCount);
        }
        
        return targetType;
    }

    /** 播放五消特效动画 */
    async playFiveMatchEffect(fiveMatch: gridCmpt) {
        let iconNode = getChild(fiveMatch.node, 'tileIcon');
        if (iconNode) {
            let node = iconNode.getChildByName(buildTypeSpriteName(11));
            if (node) {
                // 使用自身做快速旋转 0.6s
                const spComp = node.getComponent(Sprite);
                if (spComp) spComp.enabled = true;
                const aNode = getChild(node, 'subLayerA');
                if (aNode) { aNode.active = true; }
                // 停止五消元素的旋转动画
                let rotateComponent = node.getComponent(SelfRotatingComponent);
                if (rotateComponent) {
                    node.removeComponent(SelfRotatingComponent);
                }
                if (!(node as any).__fiveSpin) {
                    (node as any).__fiveSpin = true;
                    node.angle = 0;
                    await new Promise<void>((resolve) => {
                        tween(node)
                            .by(0.6, { angle: 720 })
                            .call(() => { node.angle = 0; (node as any).__fiveSpin = false; resolve(); })
                            .start();
                    });
                }
                // 如需外圈光效，可改为调用 spawnSwirlEffect
                // console.log('[FiveEffect] trigger swirl at', fiveMatch.h, fiveMatch.v);
                // try { await this.spawnSwirlEffect(fiveMatch.node.worldPosition); } catch (e) { console.warn('[FiveEffect] spawn failed', e); }
            }
        }
    }

    /**
     * 统一“可交换组合”搜索：跳过不可玩的格子，检查右邻(0,1)与下邻(1,0)
     */
    private _findFirstPossibleSwap(): {pos1: {h: number, v: number}, pos2: {h: number, v: number}} | null {
        const dirs = [ [0,1], [1,0] ];
        for (let h = 0; h < this.H; h++) {
            for (let v = 0; v < this.V; v++) {
                if (!this._isCellPlayable(h, v)) continue;
                const cur = this.blockArr[h][v].getComponent(gridCmpt);
                for (const [dh, dv] of dirs) {
                    const nh = h + dh, nv = v + dv;
                    if (nh >= this.H || nv >= this.V) continue;
                    if (!this._isCellPlayable(nh, nv)) continue;
                    const nb = this.blockArr[nh][nv].getComponent(gridCmpt);
                    if (this.canMakeMatch(cur, nb)) {
                        return { pos1: { h, v }, pos2: { h: nh, v: nv } };
                    }
                }
            }
        }
        return null;
    }

    /** 当前格子是否可参与交换与判断 */
    private _isCellPlayable(h: number, v: number): boolean {
        const node = this.blockArr[h]?.[v];
        if (!node || !node.activeInHierarchy) return false;
        const cmpt = node.getComponent(gridCmpt);
        if (!cmpt || (cmpt.getMoveState && cmpt.getMoveState())) return false;
        return true;
    }

    /** 载入并缓存五消旋转效果帧 */
    private async loadSwirlFrames(): Promise<SpriteFrame[]> {
        if (this.swirlFrames && this.swirlFrames.length) return this.swirlFrames;
        const tryLoad = (bundleName: string, basePath: string) => new Promise<SpriteFrame[]>((resolve) => {
            assetManager.loadBundle(bundleName, (err, bundle) => {
                if (err || !bundle) { resolve([]); return; }
                const names = [1,2,3,4,5,6,7,8].map(n => `${basePath}/effect_exchange_scroll${n}`);
                const out: SpriteFrame[] = [];
                let left = names.length;
                names.forEach((p, idx) => {
                    const try1 = (done: (sf: SpriteFrame|null) => void) => bundle.load(p + '/spriteFrame', SpriteFrame, (e, sf) => done(e ? null : sf));
                    const try2 = (done: (sf: SpriteFrame|null) => void) => bundle.load(p, SpriteFrame, (e, sf) => done(e ? null : sf));
                    try1((sf1) => {
                        if (sf1) { out[idx] = sf1; if (--left===0){ resolve(out.filter(Boolean)); } }
                        else { try2((sf2)=>{ out[idx]=sf2; if (--left===0){ resolve(out.filter(Boolean)); } }); }
                    });
                });
            });
        });

        // 尝试新的res2+ui_v2路径 -> 旧的res+ui路径
        const a = await tryLoad('res2', 'ui_v2/Sprite/effect');
        if (a && a.length) { this.swirlFrames = a; return a; }
        const b = await tryLoad('res', 'ui/Sprite/effect');
        this.swirlFrames = b || [];
        return this.swirlFrames;
    }

    /** 在特效层生成一段旋转序列，自动销毁 */
    private async spawnSwirlEffect(worldPos: Vec3) {
        const frames = await this.loadSwirlFrames();
        if (!frames || frames.length === 0) return;
        const n = new Node('five-swirl');
        const sp = n.addComponent(Sprite);
        sp.color = new Color(255,255,255,255);
        if (!this.effNode) { console.warn('[FiveEffect] effNode missing'); return; }
        n.layer = this.effNode.layer;
        this.effNode.addChild(n);
        // 放到对应位置
        const local = new Vec3();
        const effTrans = this.effNode.getComponent(UITransform);
        if (!effTrans) { console.warn('[FiveEffect] effNode UITransform missing'); }
        effTrans?.convertToNodeSpaceAR(worldPos, local);
        n.setPosition(local);
        n.setScale(1.2, 1.2, 1);
        // 以 schedule 驱动帧播放（更稳）
        let i = 0;
        const updateFrame = () => { if (n.isValid) sp.spriteFrame = frames[(i++) % frames.length]; };
        updateFrame();
        // 0.6s 共12帧（20fps）
        this.schedule(updateFrame, 0.05, 11, 0);
        this.scheduleOnce(() => {
            if (!n.isValid) return;
            tween(n).to(0.2, { scale: v3(0.8, 0.8, 1) }).call(() => n.destroy()).start();
        }, 0.6);
    }

    /** 检查并显示胜利弹窗 */
    private checkAndShowWinDialog() {
        console.log(`准备检查胜利弹窗 - 当前飞行动画:${this.flyingAnimationCount}, 已胜利:${this.hasWon}`);
        
        // 如果飞行动画已经结束，立即弹窗
        if (this.flyingAnimationCount <= 0) {
            console.log(`飞行动画已结束，立即弹出胜利弹窗`);
            // 在显示结果弹窗前最终更新星级计算
            this.updateScorePercent();
            console.log(`🌟 最终星级计算详情:`);
            console.log(`  当前分数: ${this.curScore}`);
            console.log(`  分数阈值: [${this.data?.scores?.join(', ')}]`);
            console.log(`  计算出的星数: ${this.starCount}`);
            console.log(`🎯 传递给胜利弹窗的数据: 关卡${this.level}, 星数${this.starCount}`);
            App.view.openView(ViewName.Single.eResultView, this.level, true, this.coutArr, this.starCount);
            return;
        }
        
        // 如果还有飞行动画，等待0.5秒再检查
        this.scheduleOnce(() => {
            console.log(`延迟检查 - 飞行动画:${this.flyingAnimationCount}`);
            if (this.flyingAnimationCount <= 0) {
                console.log(`延迟检查后弹出胜利弹窗`);
                // 在显示结果弹窗前最终更新星级计算
                this.updateScorePercent();
                console.log(`🌟 延迟检查后星级计算详情:`);
                console.log(`  当前分数: ${this.curScore}`);
                console.log(`  分数阈值: [${this.data?.scores?.join(', ')}]`);
                console.log(`  计算出的星数: ${this.starCount}`);
                console.log(`🎯 延迟检查传递给胜利弹窗的数据: 关卡${this.level}, 星数${this.starCount}`);
                App.view.openView(ViewName.Single.eResultView, this.level, true, this.coutArr, this.starCount);
            } else {
                // 递归继续检查
                this.checkAndShowWinDialog();
            }
        }, 0.5);
    }

    /** 销毁时清理计时器 */
    onDestroy() {
        super.onDestroy();
        this.clearAllHintTimers();
        this.stopHintAnimation();
        App.event.off(EventName.Game.ToolCountRefresh, this.updateToolsInfo, this);
    }
    
    // 兼容旧的按钮绑定系统
    onClick_testBtn() { this.executeDebugAction(); }
    onClick_setBtn() { this.openGameSettings(); }
    onClick_buyBtn() { this.enterShopMode(); }
    async onClick_pauseBtn() { await this.pauseGameplay(); }
    onClick_closeBtn() { 
        // 通过视图管理器正确关闭，确保从allView Map中删除
        App.view.closeView(ViewName.Single.eGameView); 
    }
}
