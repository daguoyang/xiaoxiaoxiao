/**
 * 星光消除游戏 - 全局工具类和类型定义
 * 提供星光消除专用的数据类型、工具函数和常量定义
 */

import { ServerResponse, MessageHeader, TilePosition, PlayerGameData, SessionData } from "./NetworkTypes";

/** 星光消除游戏常量 */
export const StarlightGameConstants = {
    /** 游戏版本 */
    GAME_VERSION: "2.1.0",

    /** 最大关卡数 */
    MAX_LEVEL: 999,

    /** 默认网格大小 */
    DEFAULT_GRID_SIZE: 9,

    /** 星光消除魔数 */
    STARLIGHT_MAGIC: 0x5354,

    /** 最大连击数 */
    MAX_COMBO: 999,

    /** 星光特效阈值 */
    STARLIGHT_EFFECT_THRESHOLD: 100
};

/** 星光消除游戏状态枚举 */
export enum StarlightGameState {
    IDLE = 0,
    PLAYING = 1,
    PAUSED = 2,
    GAME_OVER = 3,
    LEVEL_COMPLETE = 4,
    LOADING = 5
}

/** 星光消除难度等级 */
export enum StarlightDifficulty {
    EASY = 1,
    NORMAL = 2,
    HARD = 3,
    EXPERT = 4,
    MASTER = 5
}

/** 星光消除服务器响应扩展 */
export interface StarlightServerResponse extends ServerResponse {
    /** 星光消除专用错误码 */
    starlightCode?: number;

    /** 游戏状态信息 */
    gameState?: StarlightGameState;

    /** 时间戳 */
    timestamp?: number;

    /** 服务器版本 */
    serverVersion?: string;
}

/** 星光消除消息头扩展 */
export interface StarlightMessageHeader extends MessageHeader {
    /** 游戏会话ID */
    sessionId?: string;

    /** 玩家ID */
    playerId?: number;

    /** 消息序列号 */
    sequenceNumber?: number;

    /** 消息优先级 */
    priority?: number;
}

/** 星光消除棋盘位置信息 */
export interface StarlightTilePosition extends TilePosition {
    /** 网格类型 */
    tileType?: number;

    /** 特殊状态 */
    specialState?: number;

    /** 动画状态 */
    animationState?: number;

    /** 是否可交互 */
    interactive?: boolean;
}

/** 星光消除玩家数据扩展 */
export interface StarlightPlayerData extends PlayerGameData {
    /** 星光值 */
    starlightPoints: number;

    /** 连胜次数 */
    winStreak: number;

    /** 最高分数 */
    highScore: number;

    /** 总游戏时长(分钟) */
    totalPlayTime: number;

    /** 解锁的成就列表 */
    achievements: string[];

    /** VIP等级 */
    vipLevel: number;

    /** 每日挑战进度 */
    dailyChallengeProgress: number;

    /** 特殊道具 */
    specialItems: {
        rainbowBomb: number;      // 彩虹炸弹
        starlightBooster: number; // 星光助推器
        timeFreeze: number;       // 时间冻结
        shuffleBoard: number;     // 洗牌
    };
}

/** 星光消除会话数据扩展 */
export interface StarlightSessionData extends SessionData {
    /** 设备唯一标识 */
    deviceId?: string;

    /** 登录方式 */
    loginMethod?: string;

    /** 地区信息 */
    region?: string;

    /** 语言偏好 */
    language?: string;

    /** 游戏设置 */
    gameSettings?: {
        soundEnabled: boolean;
        musicEnabled: boolean;
        vibrationEnabled: boolean;
        difficulty: StarlightDifficulty;
    };

    /** 最后活跃时间 */
    lastActiveTime?: number;
}

/** 星光消除排行榜数据 */
export interface StarlightLeaderboardEntry {
    playerId: number;
    nickname: string;
    avatar: string;
    score: number;
    level: number;
    starlightPoints: number;
    rank: number;
    timestamp: number;
}

/**
 * 星光消除全局工具类
 * 提供各种实用的工具函数和数据处理方法
 */
export class StarlightGlobalUtils {
    /**
     * 验证星光消除数据包完整性
     * @param data 数据包
     * @returns 验证结果
     */
    static validateStarlightPacket(data: any): boolean {
        if (!data || typeof data !== 'object') {
            return false;
        }

        // 检查基本字段
        if (data.magic && data.magic !== StarlightGameConstants.STARLIGHT_MAGIC) {
            return false;
        }

        return true;
    }

    /**
     * 格式化星光消除分数显示
     * @param score 分数
     * @returns 格式化后的分数字符串
     */
    static formatStarlightScore(score: number): string {
        if (score < 1000) {
            return score.toString();
        } else if (score < 1000000) {
            return Math.floor(score / 1000) + 'K';
        } else {
            return (Math.floor(score / 100000) / 10) + 'M';
        }
    }

    /**
     * 计算星光消除关卡难度
     * @param level 关卡号
     * @returns 难度等级
     */
    static calculateStarlightDifficulty(level: number): StarlightDifficulty {
        if (level <= 50) return StarlightDifficulty.EASY;
        if (level <= 150) return StarlightDifficulty.NORMAL;
        if (level <= 300) return StarlightDifficulty.HARD;
        if (level <= 500) return StarlightDifficulty.EXPERT;
        return StarlightDifficulty.MASTER;
    }

    /**
     * 生成星光消除唯一ID
     * @param prefix 前缀
     * @returns 唯一ID
     */
    static generateStarlightId(prefix: string = 'starlight'): string {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000);
        return `${prefix}_${timestamp}_${random}`;
    }

    /**
     * 计算两个棋盘位置的距离
     * @param pos1 位置1
     * @param pos2 位置2
     * @returns 曼哈顿距离
     */
    static calculateTileDistance(pos1: TilePosition, pos2: TilePosition): number {
        return Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
    }

    /**
     * 检查位置是否在有效范围内
     * @param position 位置
     * @param gridSize 网格大小
     * @returns 是否有效
     */
    static isValidTilePosition(position: TilePosition, gridSize: number = StarlightGameConstants.DEFAULT_GRID_SIZE): boolean {
        return position.row >= 0 &&
               position.row < gridSize &&
               position.col >= 0 &&
               position.col < gridSize;
    }

    /**
     * 深度克隆对象
     * @param obj 要克隆的对象
     * @returns 克隆后的对象
     */
    static deepClone<T>(obj: T): T {
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }

        if (obj instanceof Date) {
            return new Date(obj.getTime()) as unknown as T;
        }

        if (obj instanceof Array) {
            return obj.map(item => this.deepClone(item)) as unknown as T;
        }

        if (typeof obj === 'object') {
            const cloned = {} as T;
            Object.keys(obj).forEach(key => {
                (cloned as any)[key] = this.deepClone((obj as any)[key]);
            });
            return cloned;
        }

        return obj;
    }

    /**
     * 防抖函数
     * @param func 要执行的函数
     * @param wait 等待时间
     * @returns 防抖后的函数
     */
    static debounce<T extends (...args: any[]) => any>(
        func: T,
        wait: number
    ): (...args: Parameters<T>) => void {
        let timeout: NodeJS.Timeout | null = null;

        return (...args: Parameters<T>) => {
            if (timeout) {
                clearTimeout(timeout);
            }
            timeout = setTimeout(() => func(...args), wait);
        };
    }

    /**
     * 节流函数
     * @param func 要执行的函数
     * @param wait 等待时间
     * @returns 节流后的函数
     */
    static throttle<T extends (...args: any[]) => any>(
        func: T,
        wait: number
    ): (...args: Parameters<T>) => void {
        let inThrottle: boolean = false;

        return (...args: Parameters<T>) => {
            if (!inThrottle) {
                func(...args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, wait);
            }
        };
    }
}

// 向后兼容的类型导出（保持旧API兼容）
export type ModelAny = StarlightServerResponse;
export type Head = StarlightMessageHeader;
export type elementData = StarlightTilePosition;
export type userData = StarlightPlayerData;
export type LoginData = StarlightSessionData;

// 向后兼容的类型重导出
export type {
    ServerResponse,
    MessageHeader,
    TilePosition,
    PlayerGameData,
    SessionData
} from "./NetworkTypes";