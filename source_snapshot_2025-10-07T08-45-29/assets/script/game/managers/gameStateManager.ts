import { _decorator } from 'cc';
import { LevelData } from '../../definitions/enumConst';

const { ccclass } = _decorator;

/**
 * 游戏状态管理器 - 使用状态机模式重构
 * 替代原有的直接状态变量管理方式
 */
@ccclass('GameStateManager')
export class GameStateManager {
    private currentState: GameState;
    private stateHistory: GameState[] = [];
    private maxHistorySize: number = 10;

    // 游戏数据存储
    private gameData: GameSessionData;
    private transitionHandlers: Map<string, (from: GameState, to: GameState) => void>;

    constructor() {
        this.currentState = GameState.INITIALIZING;
        this.gameData = new GameSessionData();
        this.transitionHandlers = new Map();
        this.initializeTransitionHandlers();
    }

    /**
     * 初始化状态转换处理器
     */
    private initializeTransitionHandlers(): void {
        this.transitionHandlers.set('INITIALIZING->PLAYING', this.handleStartGame.bind(this));
        this.transitionHandlers.set('PLAYING->PAUSED', this.handlePauseGame.bind(this));
        this.transitionHandlers.set('PAUSED->PLAYING', this.handleResumeGame.bind(this));
        this.transitionHandlers.set('PLAYING->COMPLETED', this.handleCompleteGame.bind(this));
        this.transitionHandlers.set('PLAYING->FAILED', this.handleFailGame.bind(this));
    }

    /**
     * 状态转换方法
     */
    transitionTo(newState: GameState): boolean {
        if (!this.isValidTransition(this.currentState, newState)) {
            console.warn(`无效的状态转换: ${this.currentState} -> ${newState}`);
            return false;
        }

        const previousState = this.currentState;

        // 添加到历史记录
        this.stateHistory.push(this.currentState);
        if (this.stateHistory.length > this.maxHistorySize) {
            this.stateHistory.shift();
        }

        this.currentState = newState;

        // 执行转换处理器
        const transitionKey = `${previousState}->${newState}`;
        const handler = this.transitionHandlers.get(transitionKey);
        if (handler) {
            handler(previousState, newState);
        }

        console.log(`游戏状态转换: ${previousState} -> ${newState}`);
        return true;
    }

    /**
     * 验证状态转换是否有效
     */
    private isValidTransition(from: GameState, to: GameState): boolean {
        const validTransitions = {
            [GameState.INITIALIZING]: [GameState.PLAYING],
            [GameState.PLAYING]: [GameState.PAUSED, GameState.COMPLETED, GameState.FAILED],
            [GameState.PAUSED]: [GameState.PLAYING, GameState.FAILED],
            [GameState.COMPLETED]: [GameState.INITIALIZING],
            [GameState.FAILED]: [GameState.INITIALIZING]
        };

        return validTransitions[from]?.includes(to) || false;
    }

    /**
     * 初始化游戏会话
     */
    initializeGameSession(levelData: LevelData, levelNumber: number): void {
        this.gameData.levelData = levelData;
        this.gameData.currentLevel = levelNumber;
        this.gameData.startTime = Date.now();
        this.gameData.movesRemaining = this.calculateInitialMoves(levelData.moveCount);
        this.gameData.targets = this.initializeTargets(levelData);
        this.gameData.score = 0;
        this.gameData.starRating = 0;

        console.log(`游戏会话初始化 - 关卡: ${levelNumber}, 剩余步数: ${this.gameData.movesRemaining}`);
    }

    /**
     * 计算初始步数 - 使用新的计算公式
     */
    private calculateInitialMoves(configMoves: number): number {
        // 新的步数计算算法：基于难度曲线调整
        const baseAdjustment = Math.max(0, configMoves - 8);
        const difficultyFactor = 0.85; // 稍微降低难度
        return Math.floor(baseAdjustment * difficultyFactor);
    }

    /**
     * 初始化目标数据 - 使用改进的目标计算
     */
    private initializeTargets(levelData: LevelData): GameTarget[] {
        const targets: GameTarget[] = [];
        const mapData = levelData.mapData[0];

        for (let i = 0; i < mapData.m_id.length; i++) {
            const target = new GameTarget(
                mapData.m_id[i],
                this.calculateTargetAmount(mapData.m_ct[i]),
                0
            );
            targets.push(target);
        }

        return targets;
    }

    /**
     * 新的目标数量计算算法
     */
    private calculateTargetAmount(originalAmount: number): number {
        // 使用指数缓动函数而不是线性加法
        const exponentialFactor = Math.pow(originalAmount / 10, 0.7);
        const adjustment = originalAmount < 8 ? 25 : 12;
        return Math.floor(originalAmount + adjustment * exponentialFactor);
    }

    /**
     * 处理游戏移动
     */
    processMove(moveResult: MoveResult): GameProgressUpdate {
        if (this.currentState !== GameState.PLAYING) {
            return new GameProgressUpdate(false, 'Game is not in playing state');
        }

        this.gameData.movesRemaining--;
        this.gameData.score += moveResult.scoreGained;

        // 更新目标进度
        this.updateTargetProgress(moveResult.eliminatedBlocks);

        // 计算星级评分
        this.calculateStarRating();

        // 检查游戏结束条件
        const gameEndCheck = this.checkGameEndConditions();

        return new GameProgressUpdate(true, 'Move processed successfully', {
            movesRemaining: this.gameData.movesRemaining,
            currentScore: this.gameData.score,
            targets: this.gameData.targets.map(t => ({type: t.type, required: t.required, current: t.current})),
            starRating: this.gameData.starRating,
            gameComplete: gameEndCheck.isComplete,
            gameWon: gameEndCheck.isWon
        });
    }

    /**
     * 更新目标进度 - 使用优化的目标匹配算法
     */
    private updateTargetProgress(eliminatedBlocks: {type: number, count: number}[]): void {
        for (const block of eliminatedBlocks) {
            const matchingTarget = this.gameData.targets.find(t => t.type === block.type);
            if (matchingTarget) {
                matchingTarget.current = Math.min(
                    matchingTarget.required,
                    matchingTarget.current + block.count
                );
            }
        }
    }

    /**
     * 计算星级评分 - 使用动态评分算法
     */
    private calculateStarRating(): void {
        const scoreThresholds = this.calculateScoreThresholds();

        if (this.gameData.score >= scoreThresholds.threeStars) {
            this.gameData.starRating = 3;
        } else if (this.gameData.score >= scoreThresholds.twoStars) {
            this.gameData.starRating = 2;
        } else if (this.gameData.score >= scoreThresholds.oneStar) {
            this.gameData.starRating = 1;
        } else {
            this.gameData.starRating = 0;
        }
    }

    /**
     * 动态计算分数阈值
     */
    private calculateScoreThresholds(): {oneStar: number, twoStars: number, threeStars: number} {
        const baseDifficulty = this.gameData.levelData.moveCount;
        const targetComplexity = this.gameData.targets.length;

        const baseScore = baseDifficulty * targetComplexity * 100;

        return {
            oneStar: Math.floor(baseScore * 0.3),
            twoStars: Math.floor(baseScore * 0.6),
            threeStars: Math.floor(baseScore * 1.0)
        };
    }

    /**
     * 检查游戏结束条件
     */
    private checkGameEndConditions(): {isComplete: boolean, isWon: boolean} {
        // 检查是否完成所有目标
        const allTargetsComplete = this.gameData.targets.every(target => target.current >= target.required);

        // 检查是否没有剩余步数
        const noMovesLeft = this.gameData.movesRemaining <= 0;

        if (allTargetsComplete) {
            this.transitionTo(GameState.COMPLETED);
            return {isComplete: true, isWon: true};
        } else if (noMovesLeft) {
            this.transitionTo(GameState.FAILED);
            return {isComplete: true, isWon: false};
        }

        return {isComplete: false, isWon: false};
    }

    /**
     * 状态转换处理器
     */
    private handleStartGame(from: GameState, to: GameState): void {
        console.log('游戏开始');
    }

    private handlePauseGame(from: GameState, to: GameState): void {
        this.gameData.pauseTime = Date.now();
        console.log('游戏暂停');
    }

    private handleResumeGame(from: GameState, to: GameState): void {
        if (this.gameData.pauseTime) {
            const pauseDuration = Date.now() - this.gameData.pauseTime;
            this.gameData.totalPauseTime += pauseDuration;
            this.gameData.pauseTime = 0;
        }
        console.log('游戏恢复');
    }

    private handleCompleteGame(from: GameState, to: GameState): void {
        this.gameData.endTime = Date.now();
        this.calculateFinalStats();
        console.log('游戏完成');
    }

    private handleFailGame(from: GameState, to: GameState): void {
        this.gameData.endTime = Date.now();
        this.calculateFinalStats();
        console.log('游戏失败');
    }

    /**
     * 计算最终统计数据
     */
    private calculateFinalStats(): void {
        const totalTime = this.gameData.endTime - this.gameData.startTime - this.gameData.totalPauseTime;
        this.gameData.playTime = totalTime;
        this.gameData.efficiency = this.calculateEfficiency();
    }

    /**
     * 计算游戏效率
     */
    private calculateEfficiency(): number {
        const totalMoves = this.gameData.levelData.moveCount - this.gameData.movesRemaining;
        const completionRate = this.gameData.targets.reduce((sum, target) =>
            sum + (target.current / target.required), 0) / this.gameData.targets.length;

        return (completionRate * this.gameData.score) / Math.max(1, totalMoves);
    }

    // Getter 方法
    getCurrentState(): GameState { return this.currentState; }
    getGameData(): Readonly<GameSessionData> { return this.gameData; }
    getMovesRemaining(): number { return this.gameData.movesRemaining; }
    getCurrentScore(): number { return this.gameData.score; }
    getTargets(): readonly GameTarget[] { return this.gameData.targets; }
    getStarRating(): number { return this.gameData.starRating; }
}

/**
 * 游戏状态枚举
 */
export enum GameState {
    INITIALIZING = 'INITIALIZING',
    PLAYING = 'PLAYING',
    PAUSED = 'PAUSED',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED'
}

/**
 * 游戏会话数据
 */
class GameSessionData {
    levelData: LevelData;
    currentLevel: number;
    startTime: number;
    endTime: number;
    pauseTime: number = 0;
    totalPauseTime: number = 0;
    playTime: number = 0;
    movesRemaining: number;
    score: number = 0;
    targets: GameTarget[] = [];
    starRating: number = 0;
    efficiency: number = 0;
}

/**
 * 游戏目标数据结构
 */
class GameTarget {
    constructor(
        public type: number,
        public required: number,
        public current: number = 0
    ) {}

    get isComplete(): boolean {
        return this.current >= this.required;
    }

    get progress(): number {
        return Math.min(1.0, this.current / this.required);
    }
}

/**
 * 移动结果数据结构
 */
export interface MoveResult {
    scoreGained: number;
    eliminatedBlocks: {type: number, count: number}[];
    powerUpsCreated: {type: number, position: {h: number, v: number}}[];
    cascadeLevel: number;
}

/**
 * 游戏进度更新数据结构
 */
class GameProgressUpdate {
    constructor(
        public success: boolean,
        public message: string,
        public data?: any
    ) {}
}