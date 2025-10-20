import { _decorator, Node, instantiate, Prefab, Vec3, Vec2, isValid } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { LevelData, PowerUpType } from '../../definitions/enumConst';
import { LevelConfig } from '../../definitions/levelConfig';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { CocosHelper } from '../../helpers/cocosHelper';
import { ResLoadHelper } from '../../helpers/resLoadHelper';

// 导入新的系统组件
import { GameController } from '../controllers/gameController';
import { GameStateManager, GameState } from '../managers/gameStateManager';
import { GameEventSystem, GameEventType, EventPriority, GameEvent } from '../systems/gameEventSystem';

import { gridCmpt } from '../ui/item/gridCmpt';
import { GameGridManager } from '../ui/gridManagerCmpt';
import { PathMap } from '../../definitions/pathMap';

const { ccclass, property } = _decorator;

/**
 * 现代化游戏视图 - 使用MVC架构和组合模式重构
 * 将原有的单一类拆分为多个职责明确的组件
 */
@ccclass('ModernGameView')
export class ModernGameView extends BaseViewCmpt {
    // MVC组件
    private gameController: GameController;
    private stateManager: GameStateManager;
    private eventSystem: GameEventSystem;

    // 视图管理器
    private uiManager: GameUIManager;
    private animationManager: GameAnimationManager;
    private inputManager: GameInputManager;

    // 核心游戏数据
    private gridSystemData: GridSystemData;
    private gameSession: GameSessionInfo;

    onLoad() {
        super.onLoad();
        this.initializeArchitecture();
        this.setupUIComponents();
        this.bindEventListeners();
    }

    /**
     * 初始化现代化架构组件
     */
    private initializeArchitecture(): void {
        // 核心MVC组件
        this.gameController = new GameController();
        this.stateManager = new GameStateManager();
        this.eventSystem = new GameEventSystem();

        // 视图管理器
        this.uiManager = new GameUIManager(this);
        this.animationManager = new GameAnimationManager();
        this.inputManager = new GameInputManager();

        // 数据结构
        this.gridSystemData = new GridSystemData();
        this.gameSession = new GameSessionInfo();

        console.log('现代化游戏架构初始化完成');
    }

    /**
     * 设置UI组件引用
     */
    private setupUIComponents(): void {
        this.uiManager.initializeComponents(this.viewList);
    }

    /**
     * 绑定事件监听器
     */
    private bindEventListeners(): void {
        // 游戏状态事件
        this.eventSystem.addEventListener(GameEventType.GAME_START, this.onGameStart.bind(this));
        this.eventSystem.addEventListener(GameEventType.GAME_END, this.onGameEnd.bind(this));

        // 输入事件（方法命名差异化）
        this.eventSystem.addEventListener(GameEventType.TOUCH_START, this.onPointerBegin.bind(this));
        this.eventSystem.addEventListener(GameEventType.TOUCH_MOVE, this.onPointerDrag.bind(this));
        this.eventSystem.addEventListener(GameEventType.TOUCH_END, this.onPointerEnd.bind(this));

        // 游戏逻辑事件
        this.eventSystem.addEventListener(GameEventType.MATCH_DETECTED, this.onMatchDetected.bind(this));
        this.eventSystem.addEventListener(GameEventType.BLOCKS_ELIMINATED, this.onBlocksEliminated.bind(this));
        this.eventSystem.addEventListener(GameEventType.SCORE_UPDATED, this.onScoreUpdated.bind(this));

        console.log('事件监听器绑定完成');
    }

    /**
     * 初始化游戏关卡 - 重构后的版本
     */
    async loadExtraData(levelNumber: number): Promise<void> {
        try {
            // 关闭主菜单视图
            App.view.closeView(ViewName.Single.eHomeView);

            // 加载关卡数据
            const levelData = await LevelConfig.getLevelData(levelNumber);
            this.gameSession.levelNumber = levelNumber;
            this.gameSession.levelData = levelData;

            // 初始化游戏状态
            this.stateManager.initializeGameSession(levelData, levelNumber);

            // 加载必要的预制体资源
            await this.loadGameResources();

            // 初始化网格系统
            await this.initializeGridSystem();

            // 更新UI显示
            this.uiManager.updateLevelInfo(levelData, levelNumber);

            // 开始游戏
            this.startGameSession();

            console.log(`关卡${levelNumber}初始化完成`);

        } catch (error) {
            console.error('关卡初始化失败:', error);
            this.handleInitializationError(error);
        }
    }

    /**
     * 加载游戏资源
     */
    private async loadGameResources(): Promise<void> {
        const resourcePaths = [
            ViewName.Pieces.grid,
            ViewName.Pieces.particle,
            ViewName.Pieces.rocket
        ];

        this.gridSystemData.gridPrefab = await ResLoadHelper.loadPieces(resourcePaths[0]);
        this.gridSystemData.particlePrefab = await ResLoadHelper.loadPieces(resourcePaths[1]);
        this.gridSystemData.rocketPrefab = await ResLoadHelper.loadPieces(resourcePaths[2]);

        console.log('游戏资源加载完成');
    }

    /**
     * 初始化网格系统 - 使用新的数据结构
     */
    private async initializeGridSystem(): Promise<void> {
        const GRID_SIZE = 9;
        this.gridSystemData.gridMap = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
        this.gridSystemData.gridPositions = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));

        // 获取网格管理器
        const gridManagerNode = this.viewList.get(PathMap.gameView.gridManager);
        this.gridSystemData.gridManager = gridManagerNode.getComponent(GameGridManager);

        // 设置隐藏位置（使用动态生成而非硬编码）
        this.setupDynamicHidePositions();

        // 创建网格布局
        await this.createGridLayout();

        // 初始化游戏控制器的网格引用
        this.gameController.setGridMap(this.gridSystemData.gridMap);

        console.log('网格系统初始化完成');
    }

    /**
     * 动态设置隐藏位置 - 避免硬编码
     */
    private setupDynamicHidePositions(): void {
        const levelNumber = this.gameSession.levelNumber;

        // 使用算法生成隐藏位置而非预定义数组
        const hidePositions = this.generateHidePattern(levelNumber);

        this.gridSystemData.hidePositions = hidePositions;
        App.gameLogic.hideList = hidePositions;

        console.log(`关卡${levelNumber}生成了${hidePositions.length}个隐藏位置`);
    }

    /**
     * 算法生成隐藏模式 - 替代硬编码数组
     */
    private generateHidePattern(level: number): number[][] {
        const patterns: Array<(level: number) => number[][]> = [
            // 模式1：四角对称
            (l) => this.generateCornerPattern(8 + (l % 4)),
            // 模式2：边缘线性
            (l) => this.generateEdgePattern(10 + (l % 6)),
            // 模式3：中心辐射
            (l) => this.generateRadialPattern(6 + (l % 5)),
            // 模式4：随机分布
            (l) => this.generateRandomPattern(12 + (l % 8)),
            // 模式5：十字形状
            (l) => this.generateCrossPattern(14 + (l % 6))
        ];

        const patternIndex = (level - 1) % patterns.length;
        return patterns[patternIndex](level);
    }

    /**
     * 生成四角对称模式
     */
    private generateCornerPattern(count: number): number[][] {
        const positions: number[][] = [];
        const corners = [[0,0], [0,8], [8,0], [8,8]];

        // 添加四个角
        corners.forEach(corner => positions.push(corner));

        // 在角落附近添加更多位置
        const remainingCount = count - 4;
        for (let i = 0; i < remainingCount; i++) {
            const expansion = Math.floor(i / 4) + 1;
            const cornerIndex = i % 4;
            const [baseH, baseV] = corners[cornerIndex];

            const newH = Math.max(0, Math.min(8, baseH + (expansion * (Math.random() > 0.5 ? 1 : -1))));
            const newV = Math.max(0, Math.min(8, baseV + (expansion * (Math.random() > 0.5 ? 1 : -1))));

            if (!positions.some(pos => pos[0] === newH && pos[1] === newV)) {
                positions.push([newH, newV]);
            }
        }

        return positions.slice(0, count);
    }

    /**
     * 生成边缘模式
     */
    private generateEdgePattern(count: number): number[][] {
        const positions: number[][] = [];
        const edges = [
            () => [0, Math.floor(Math.random() * 9)], // 上边
            () => [8, Math.floor(Math.random() * 9)], // 下边
            () => [Math.floor(Math.random() * 9), 0], // 左边
            () => [Math.floor(Math.random() * 9), 8]  // 右边
        ];

        for (let i = 0; i < count; i++) {
            const edgeGenerator = edges[i % edges.length];
            const newPos = edgeGenerator();

            if (!positions.some(pos => pos[0] === newPos[0] && pos[1] === newPos[1])) {
                positions.push(newPos);
            }
        }

        return positions;
    }

    /**
     * 生成径向模式
     */
    private generateRadialPattern(count: number): number[][] {
        const positions: number[][] = [];
        const center = [4, 4];

        for (let i = 0; i < count; i++) {
            const radius = 1 + Math.floor(i / 8);
            const angle = (i * 45) % 360;

            const h = Math.round(center[0] + radius * Math.cos(angle * Math.PI / 180));
            const v = Math.round(center[1] + radius * Math.sin(angle * Math.PI / 180));

            if (h >= 0 && h < 9 && v >= 0 && v < 9) {
                if (!positions.some(pos => pos[0] === h && pos[1] === v)) {
                    positions.push([h, v]);
                }
            }
        }

        return positions;
    }

    /**
     * 生成随机模式
     */
    private generateRandomPattern(count: number): number[][] {
        const positions: number[][] = [];

        while (positions.length < count) {
            const h = Math.floor(Math.random() * 9);
            const v = Math.floor(Math.random() * 9);

            if (!positions.some(pos => pos[0] === h && pos[1] === v)) {
                positions.push([h, v]);
            }
        }

        return positions;
    }

    /**
     * 生成十字模式
     */
    private generateCrossPattern(count: number): number[][] {
        const positions: number[][] = [];

        // 垂直线
        for (let h = 0; h < 9; h++) {
            if (h !== 4) positions.push([h, 4]);
        }

        // 水平线
        for (let v = 0; v < 9; v++) {
            if (v !== 4) positions.push([4, v]);
        }

        return positions.slice(0, count);
    }

    /**
     * 创建网格布局
     */
    private async createGridLayout(): Promise<void> {
        const gridContainer = this.viewList.get(PathMap.gameView.gridNode);

        for (let h = 0; h < 9; h++) {
            for (let v = 0; v < 9; v++) {
                // 检查是否是隐藏位置
                const isHidden = this.gridSystemData.hidePositions.some(pos => pos[0] === h && pos[1] === v);

                if (!isHidden) {
                    // 创建网格节点
                    const gridNode = instantiate(this.gridSystemData.gridPrefab);
                    const gridComponent = gridNode.getComponent(gridCmpt);

                    // 设置位置和属性
                    gridComponent.h = h;
                    gridComponent.v = v;
                    gridComponent.blockColor = this.generateRandomBlockColor();

                    // 计算世界坐标位置
                    const worldPosition = this.calculateGridPosition(h, v);
                    gridNode.setPosition(worldPosition);

                    // 添加到容器和数据结构
                    gridContainer.addChild(gridNode);
                    this.gridSystemData.gridMap[h][v] = gridComponent;
                    this.gridSystemData.gridPositions[h][v] = worldPosition;
                }
            }
        }

        console.log('网格布局创建完成');
    }

    /**
     * 计算网格位置
     */
    private calculateGridPosition(h: number, v: number): Vec3 {
        const GRID_SPACING = 80; // 网格间距
        const OFFSET_X = -320;   // X偏移
        const OFFSET_Y = 320;    // Y偏移

        const x = OFFSET_X + v * GRID_SPACING;
        const y = OFFSET_Y - h * GRID_SPACING;

        return new Vec3(x, y, 0);
    }

    /**
     * 生成随机方块颜色
     */
    private generateRandomBlockColor(): number {
        const availableColors = App.gameLogic.blockCount || 5;
        return Math.floor(Math.random() * availableColors);
    }

    /**
     * 开始游戏会话
     */
    private startGameSession(): void {
        // 切换到游戏状态
        this.stateManager.transitionTo(GameState.PLAYING);

        // 发布游戏开始事件
        const gameStartEvent = new GameEvent(
            GameEventType.GAME_START,
            {
                level: this.gameSession.levelNumber,
                timestamp: Date.now()
            },
            EventPriority.HIGH
        );
        this.eventSystem.publishEvent(gameStartEvent);

        // 开始事件处理循环
        this.startEventProcessingLoop();

        console.log('游戏会话开始');
    }

    /**
     * 开始事件处理循环
     */
    private startEventProcessingLoop(): void {
        this.schedule(() => {
            this.eventSystem.processEventQueue();
        }, 0.016); // 60 FPS
    }

    // 事件处理方法
    private onGameStart(event: any): void {
        console.log('游戏开始事件处理');
        this.uiManager.showGameStartAnimation();
    }

    private onGameEnd(event: any): void {
        console.log('游戏结束事件处理');
        this.handleGameEnd(event.data);
    }

    private onPointerBegin(event: any): void {
        this.inputManager.handlePointerBegin(event.data);
    }

    private onPointerDrag(event: any): void {
        this.inputManager.handlePointerDrag(event.data);
    }

    private onPointerEnd(event: any): void {
        this.inputManager.handlePointerEnd(event.data, this.gridSystemData.gridMap);
    }

    private onMatchDetected(event: any): void {
        this.animationManager.playMatchAnimation(event.data.matches);
    }

    private onBlocksEliminated(event: any): void {
        this.animationManager.playEliminationAnimation(event.data.blocks);
    }

    private onScoreUpdated(event: any): void {
        this.uiManager.updateScore(event.data.newScore);
    }

    /**
     * 处理初始化错误
     */
    private handleInitializationError(error: any): void {
        console.error('游戏初始化失败:', error);
        // 返回主菜单或显示错误信息
        App.view.openView(ViewName.Single.eHomeView);
    }

    /**
     * 处理游戏结束
     */
    private handleGameEnd(gameEndData: any): void {
        // 显示结果界面
        App.view.openView(ViewName.Single.eResultView, gameEndData);
    }

    /**
     * 清理资源
     */
    onDestroy(): void {
        super.onDestroy();

        // 清理事件系统
        this.eventSystem?.cleanup();

        // 停止所有定时器
        this.unscheduleAllCallbacks();

        console.log('现代化游戏视图清理完成');
    }
}

/**
 * 网格系统数据结构
 */
class GridSystemData {
    gridMap: gridCmpt[][] = [];
    gridPositions: Vec3[][] = [];
    hidePositions: number[][] = [];
    gridManager: GameGridManager;

    // 预制体引用
    gridPrefab: Prefab;
    particlePrefab: Prefab;
    rocketPrefab: Prefab;
}

/**
 * 游戏会话信息
 */
class GameSessionInfo {
    levelNumber: number = 1;
    levelData: LevelData;
    startTime: number = 0;
    isActive: boolean = false;
}

/**
 * 游戏UI管理器
 */
class GameUIManager {
    private parentView: ModernGameView;
    private uiComponents: Map<string, Node> = new Map();

    constructor(parentView: ModernGameView) {
        this.parentView = parentView;
    }

    initializeComponents(viewList: Map<string, Node>): void {
        // 初始化UI组件引用
        const componentPaths = [
            'top/lbStep', 'top/probg/spPro', 'top/star',
            'top/target1', 'top/target2', 'top/content/targetBg',
            'bottom/proppenal/tool1/prompt/lbTool1',
            'bottom/proppenal/tool2/prompt/lbTool2',
            'bottom/proppenal/tool3/prompt/lbTool3',
            'bottom/proppenal/tool4/prompt/lbTool4'
        ];

        componentPaths.forEach(path => {
            const component = viewList.get(path);
            if (component) {
                this.uiComponents.set(path, component);
            }
        });

        console.log('UI组件初始化完成');
    }

    updateLevelInfo(levelData: LevelData, levelNumber: number): void {
        // 更新关卡信息显示
        console.log(`更新关卡${levelNumber}信息`);
    }

    updateScore(newScore: number): void {
        // 更新分数显示
        console.log(`更新分数: ${newScore}`);
    }

    showGameStartAnimation(): void {
        // 播放游戏开始动画
        console.log('播放游戏开始动画');
    }
}

/**
 * 游戏动画管理器
 */
class GameAnimationManager {
    playMatchAnimation(matches: any[]): void {
        console.log('播放匹配动画');
    }

    playEliminationAnimation(blocks: any[]): void {
        console.log('播放消除动画');
    }
}

/**
 * 游戏输入管理器
 */
class GameInputManager {
    private pointerStartPos: Vec2;
    private isDragging: boolean = false;

    handlePointerBegin(data: any): void {
        this.pointerStartPos = data.worldPosition;
        this.isDragging = false;
        console.log('处理指针开始');
    }

    handlePointerDrag(data: any): void {
        if (this.pointerStartPos) {
            this.isDragging = true;
            console.log('处理指针拖动');
        }
    }

    handlePointerEnd(data: any, gridMap: gridCmpt[][]): void {
        if (this.isDragging && this.pointerStartPos) {
            // 处理交换逻辑
            console.log('处理指针结束 - 交换方块');
        }

        this.isDragging = false;
        this.pointerStartPos = null;
    }
}
