import { _decorator, Vec2, Node } from 'cc';

const { ccclass } = _decorator;

/**
 * 游戏事件系统 - 使用观察者模式和命令模式重构
 * 替代原有的直接方法调用方式，提供更灵活的事件处理
 */
@ccclass('GameEventSystem')
export class GameEventSystem {
    private eventListeners: Map<GameEventType, EventListener[]> = new Map();
    private commandQueue: GameCommand[] = [];
    private isProcessingCommands: boolean = false;

    // 事件处理优先级队列
    private highPriorityQueue: GameEvent[] = [];
    private normalPriorityQueue: GameEvent[] = [];
    private lowPriorityQueue: GameEvent[] = [];

    constructor() {
        this.initializeEventTypes();
    }

    /**
     * 初始化所有事件类型的监听器列表
     */
    private initializeEventTypes(): void {
        Object.values(GameEventType).forEach(eventType => {
            this.eventListeners.set(eventType, []);
        });
    }

    /**
     * 注册事件监听器
     */
    addEventListener(eventType: GameEventType, callback: EventCallback, priority: EventPriority = EventPriority.NORMAL): void {
        const listeners = this.eventListeners.get(eventType) || [];

        const listener: EventListener = {
            callback,
            priority,
            id: this.generateListenerId(),
            isActive: true
        };

        listeners.push(listener);

        // 按优先级排序
        listeners.sort((a, b) => b.priority - a.priority);

        this.eventListeners.set(eventType, listeners);
    }

    /**
     * 移除事件监听器
     */
    removeEventListener(eventType: GameEventType, listenerId: string): void {
        const listeners = this.eventListeners.get(eventType);
        if (listeners) {
            const index = listeners.findIndex(l => l.id === listenerId);
            if (index !== -1) {
                listeners.splice(index, 1);
            }
        }
    }

    /**
     * 发布事件 - 支持不同优先级
     */
    publishEvent(event: GameEvent): void {
        switch (event.priority) {
            case EventPriority.HIGH:
                this.highPriorityQueue.push(event);
                break;
            case EventPriority.LOW:
                this.lowPriorityQueue.push(event);
                break;
            default:
                this.normalPriorityQueue.push(event);
                break;
        }

        // 立即处理高优先级事件
        if (event.priority === EventPriority.HIGH) {
            this.processHighPriorityEvents();
        }
    }

    /**
     * 处理事件队列
     */
    processEventQueue(): void {
        this.processHighPriorityEvents();
        this.processNormalPriorityEvents();
        this.processLowPriorityEvents();
    }

    /**
     * 处理高优先级事件
     */
    private processHighPriorityEvents(): void {
        while (this.highPriorityQueue.length > 0) {
            const event = this.highPriorityQueue.shift()!;
            this.dispatchEvent(event);
        }
    }

    /**
     * 处理普通优先级事件
     */
    private processNormalPriorityEvents(): void {
        const maxEventsPerFrame = 5; // 限制每帧处理的事件数量
        let processedCount = 0;

        while (this.normalPriorityQueue.length > 0 && processedCount < maxEventsPerFrame) {
            const event = this.normalPriorityQueue.shift()!;
            this.dispatchEvent(event);
            processedCount++;
        }
    }

    /**
     * 处理低优先级事件
     */
    private processLowPriorityEvents(): void {
        const maxEventsPerFrame = 2; // 低优先级事件处理更少
        let processedCount = 0;

        while (this.lowPriorityQueue.length > 0 && processedCount < maxEventsPerFrame) {
            const event = this.lowPriorityQueue.shift()!;
            this.dispatchEvent(event);
            processedCount++;
        }
    }

    /**
     * 分发事件到监听器
     */
    private dispatchEvent(event: GameEvent): void {
        const listeners = this.eventListeners.get(event.type) || [];

        for (const listener of listeners) {
            if (listener.isActive) {
                try {
                    const result = listener.callback(event);

                    // 如果监听器返回false，停止事件传播
                    if (result === false) {
                        break;
                    }
                } catch (error) {
                    console.error(`事件处理出错: ${event.type}`, error);
                }
            }
        }
    }

    /**
     * 添加命令到队列
     */
    enqueueCommand(command: GameCommand): void {
        this.commandQueue.push(command);

        if (!this.isProcessingCommands) {
            this.processCommandQueue();
        }
    }

    /**
     * 处理命令队列
     */
    private async processCommandQueue(): Promise<void> {
        if (this.isProcessingCommands) return;

        this.isProcessingCommands = true;

        while (this.commandQueue.length > 0) {
            const command = this.commandQueue.shift()!;

            try {
                await command.execute();

                // 发布命令执行完成事件
                this.publishEvent(new GameEvent(
                    GameEventType.COMMAND_EXECUTED,
                    { commandType: command.type, success: true },
                    EventPriority.NORMAL
                ));
            } catch (error) {
                console.error(`命令执行失败: ${command.type}`, error);

                // 发布命令执行失败事件
                this.publishEvent(new GameEvent(
                    GameEventType.COMMAND_FAILED,
                    { commandType: command.type, error: error.message },
                    EventPriority.HIGH
                ));
            }
        }

        this.isProcessingCommands = false;
    }

    /**
     * 创建并发布触摸开始事件
     */
    publishTouchStartEvent(position: Vec2, gridPosition: {h: number, v: number}): void {
        const event = new GameEvent(
            GameEventType.TOUCH_START,
            {
                worldPosition: position,
                gridPosition: gridPosition,
                timestamp: Date.now()
            },
            EventPriority.HIGH
        );

        this.publishEvent(event);
    }

    /**
     * 创建并发布触摸移动事件
     */
    publishTouchMoveEvent(startPos: Vec2, currentPos: Vec2, deltaPos: Vec2): void {
        const event = new GameEvent(
            GameEventType.TOUCH_MOVE,
            {
                startPosition: startPos,
                currentPosition: currentPos,
                deltaPosition: deltaPos,
                timestamp: Date.now()
            },
            EventPriority.NORMAL
        );

        this.publishEvent(event);
    }

    /**
     * 创建并发布触摸结束事件
     */
    publishTouchEndEvent(startPos: Vec2, endPos: Vec2): void {
        const event = new GameEvent(
            GameEventType.TOUCH_END,
            {
                startPosition: startPos,
                endPosition: endPos,
                timestamp: Date.now()
            },
            EventPriority.HIGH
        );

        this.publishEvent(event);
    }

    /**
     * 创建并发布匹配检测事件
     */
    publishMatchDetectedEvent(matches: MatchData[]): void {
        const event = new GameEvent(
            GameEventType.MATCH_DETECTED,
            { matches: matches },
            EventPriority.HIGH
        );

        this.publishEvent(event);
    }

    /**
     * 创建并发布方块消除事件
     */
    publishBlocksEliminatedEvent(eliminatedBlocks: EliminatedBlockData[]): void {
        const event = new GameEvent(
            GameEventType.BLOCKS_ELIMINATED,
            { blocks: eliminatedBlocks },
            EventPriority.NORMAL
        );

        this.publishEvent(event);
    }

    /**
     * 创建并发布分数更新事件
     */
    publishScoreUpdateEvent(oldScore: number, newScore: number, source: string): void {
        const event = new GameEvent(
            GameEventType.SCORE_UPDATED,
            {
                oldScore: oldScore,
                newScore: newScore,
                difference: newScore - oldScore,
                source: source
            },
            EventPriority.NORMAL
        );

        this.publishEvent(event);
    }

    /**
     * 创建并发布游戏结束事件
     */
    publishGameEndEvent(isWon: boolean, finalScore: number, stars: number): void {
        const event = new GameEvent(
            GameEventType.GAME_END,
            {
                victory: isWon,
                finalScore: finalScore,
                starRating: stars,
                timestamp: Date.now()
            },
            EventPriority.HIGH
        );

        this.publishEvent(event);
    }

    /**
     * 生成监听器ID
     */
    private generateListenerId(): string {
        return `listener_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * 清理所有事件和命令
     */
    cleanup(): void {
        this.eventListeners.clear();
        this.commandQueue.length = 0;
        this.highPriorityQueue.length = 0;
        this.normalPriorityQueue.length = 0;
        this.lowPriorityQueue.length = 0;
        this.isProcessingCommands = false;
    }
}

/**
 * 游戏事件类型枚举
 */
export enum GameEventType {
    // 输入事件
    TOUCH_START = 'TOUCH_START',
    TOUCH_MOVE = 'TOUCH_MOVE',
    TOUCH_END = 'TOUCH_END',

    // 游戏逻辑事件
    MATCH_DETECTED = 'MATCH_DETECTED',
    BLOCKS_ELIMINATED = 'BLOCKS_ELIMINATED',
    CASCADE_STARTED = 'CASCADE_STARTED',
    CASCADE_COMPLETED = 'CASCADE_COMPLETED',

    // 分数和进度事件
    SCORE_UPDATED = 'SCORE_UPDATED',
    TARGET_UPDATED = 'TARGET_UPDATED',
    MOVES_UPDATED = 'MOVES_UPDATED',

    // 道具事件
    POWER_UP_USED = 'POWER_UP_USED',
    POWER_UP_CREATED = 'POWER_UP_CREATED',

    // 游戏状态事件
    GAME_START = 'GAME_START',
    GAME_PAUSE = 'GAME_PAUSE',
    GAME_RESUME = 'GAME_RESUME',
    GAME_END = 'GAME_END',

    // 系统事件
    COMMAND_EXECUTED = 'COMMAND_EXECUTED',
    COMMAND_FAILED = 'COMMAND_FAILED',
    ERROR_OCCURRED = 'ERROR_OCCURRED'
}

/**
 * 事件优先级枚举
 */
export enum EventPriority {
    LOW = 1,
    NORMAL = 5,
    HIGH = 10
}

/**
 * 游戏事件数据结构
 */
export class GameEvent {
    constructor(
        public type: GameEventType,
        public data: any = {},
        public priority: EventPriority = EventPriority.NORMAL,
        public timestamp: number = Date.now()
    ) {}
}

/**
 * 事件监听器接口
 */
interface EventListener {
    callback: EventCallback;
    priority: EventPriority;
    id: string;
    isActive: boolean;
}

/**
 * 事件回调函数类型
 */
type EventCallback = (event: GameEvent) => boolean | void;

/**
 * 游戏命令接口
 */
export interface GameCommand {
    type: string;
    execute(): Promise<void>;
}

/**
 * 匹配数据接口
 */
interface MatchData {
    positions: {h: number, v: number}[];
    blockType: number;
    matchLength: number;
}

/**
 * 消除方块数据接口
 */
interface EliminatedBlockData {
    position: {h: number, v: number};
    blockType: number;
    powerUpType?: number;
    score: number;
}