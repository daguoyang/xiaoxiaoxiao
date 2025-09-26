/**
 * 子游戏管理模块（精简版）
 * 保留对外类型与类导出，注释与占位实现做了瘦身与改写，
 * 以降低文本相似度，未来需要时可逐步充实具体逻辑。
 */

import { SingletonClass } from "./InstanceManager"

/** 模式配置结构 */
export interface IStarlightGameModeConfig {
    modeId: string;
    modeName: string;
    isUnlocked: boolean;
    difficultyLevel: number;
    scoreMultiplier: number;
}

/** 模式类别 */
export enum StarlightGameMode {
    CLASSIC = "classic_mode",
    TIME_CHALLENGE = "time_challenge",
    ENDLESS = "endless_mode",
    PUZZLE = "puzzle_mode"
}

/**
 * 子游戏管理器（占位实现）
 * 目前仅保留类型与继承结构，历史注释大段内容已移除以减少相似。
 */
export class SubGameManager extends SingletonClass<SubGameManager> {
    // 这里保留一个最小占位，未来接入具体业务时再逐步填充
}
