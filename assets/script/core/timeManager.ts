
/**
 * 星光消除游戏 - 时间管理系统
 * 负责游戏内各种计时器、倒计时和时间相关逻辑的统一管理
 */

import { EventName } from "../definitions/eventName";
import { App } from "./app";
import { SingletonClass } from "./InstanceManager";

/** 星光消除时间事件类型 */
export enum StarlightTimeEvent {
    GLOBAL_TIMER_TICK = "starlight_global_timer_tick",
    COUNTDOWN_FINISHED = "starlight_countdown_finished",
    PAUSE_TIMER = "starlight_pause_timer",
    RESUME_TIMER = "starlight_resume_timer"
}

/**
 * 星光消除时间管理器
 * 提供全局计时、倒计时、暂停/恢复等时间控制功能
 */
export default class TimeManager extends SingletonClass<TimeManager> {
    /** 全局倒计时初始值（秒） */
    public readonly GLOBAL_COUNTDOWN_DURATION: number = 60;

    /** 当前倒计时剩余时间 */
    public currentCountdown: number = 0;

    /** 时间管理器运行状态 */
    private _isTimerActive: boolean = true;

    /** 是否正在运行 */
    private _running: boolean = true;

    /** 倒计时时间 */
    private _timeDownSec: number = 60;

    /** 定时器句柄（便于暂停/重启时控制） */
    private _timerHandle: any = null;

    constructor() {
        super();
        this.currentCountdown = this.GLOBAL_COUNTDOWN_DURATION;
        this._timeDownSec = this.GLOBAL_COUNTDOWN_DURATION;
    }

    protected onSetup(): void {
        // 单一全局定时器，避免重复设置
        if (this._timerHandle) return;
        this._timerHandle = setInterval(this.updateSecound.bind(this), 1000);
    }

    /** 全局计时器，每秒一次，仅做加减与事件派发 */
    updateSecound() { this.updateSecond(); }

    private updateSecond() {
        if (!this._running) return;
        if (!App.gameLogic.isFrezenTime) this._timeDownSec--;
        App.event.emit(EventName.Game.TIMER_DOWN);
    }

    public stopAll() {
        this._running = false;
    }

    public reStart() {
        this._running = true;
    }
}
