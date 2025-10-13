/**
 * 星光消除游戏 - 通知推送管理模块
 * 负责游戏内通知、消息推送和事件广播
 */

import { SingletonClass } from "./InstanceManager";
import { App } from "./app";
import { EventName } from "../definitions/eventName";
import { DataStore as StorageHelper, DataKey as StorageHelperKey } from "../helpers/dataStore";

/** 星光消除通知类型枚举 */
export enum StarlightNoticeType {
    GAME_START = "starlight_game_start_notice",
    LEVEL_COMPLETE = "starlight_level_complete_notice",
    ACHIEVEMENT_UNLOCK = "starlight_achievement_unlock_notice",
    DAILY_REWARD = "starlight_daily_reward_notice",
    SYSTEM_MESSAGE = "starlight_system_message_notice",
    COMBO_ACHIEVEMENT = "starlight_combo_achievement_notice",
    HIGH_SCORE = "starlight_high_score_notice",
    POWER_UP_UNLOCK = "starlight_power_up_unlock_notice"
}

/** 星光消除通知优先级枚举 */
export enum StarlightNoticePriority {
    LOW = 1,
    MEDIUM = 2,
    HIGH = 3,
    CRITICAL = 4
}

/** 通知数据接口 */
export interface IStarlightNoticeData {
    noticeId: string;
    noticeType: StarlightNoticeType;
    title: string;
    content: string;
    timestamp: number;
    isRead: boolean;
    priority: StarlightNoticePriority;
    expirationTime?: number;
    actionData?: any;
}

/** 星光消除通知过滤器 */
interface StarlightNoticeFilter {
    types?: StarlightNoticeType[];
    isRead?: boolean;
    priority?: StarlightNoticePriority;
    dateRange?: { start: number, end: number };
}

/**
 * 星光消除通知推送管理器
 * 处理游戏内各种通知和消息推送逻辑
 */
export class NoticeManager extends SingletonClass<NoticeManager> {

    /** 星光消除通知存储池 */
    private _starlightNoticePool: Map<string, IStarlightNoticeData> = new Map();

    /** 未读通知列表 */
    private _unreadNotices: IStarlightNoticeData[] = [];

    /** 通知管理器初始化状态 */
    private _isInitialized: boolean = false;

    /** 星光消除通知队列 */
    private _notificationQueue: IStarlightNoticeData[] = [];

    /** 通知显示状态标记 */
    private _isDisplayingNotice: boolean = false;

    /** 最大通知存储数量 */
    private readonly MAX_NOTICE_COUNT = 50;

    /** 通知自动清理时间间隔(毫秒) */
    private readonly CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // 24小时

    protected onSetup(): void {
        this._initializeStarlightNoticeSystem();
        this._loadStoredNotices();
        this._startNoticeCleanupTimer();
    }

    /** 初始化星光消除通知系统 */
    private _initializeStarlightNoticeSystem(): void {
        // 注册星光消除专用事件监听
        App.event.on(EventName.Game.LEVEL_COMPLETE, this._onLevelComplete, this);
        App.event.on(EventName.Game.ACHIEVEMENT_UNLOCKED, this._onAchievementUnlocked, this);
        App.event.on(EventName.Game.HIGH_SCORE_ACHIEVED, this._onHighScoreAchieved, this);
        App.event.on(EventName.Game.COMBO_MILESTONE, this._onComboMilestone, this);

        this._isInitialized = true;
    }

    /** 从本地存储加载通知 */
    private _loadStoredNotices(): void {
        const storedNotices = StorageHelper.getData('starlight_notices', '[]');
        try {
            const notices: IStarlightNoticeData[] = JSON.parse(storedNotices);
            notices.forEach(notice => {
                if (!this._isNoticeExpired(notice)) {
                    this._starlightNoticePool.set(notice.noticeId, notice);
                    if (!notice.isRead) {
                        this._unreadNotices.push(notice);
                    }
                }
            });
        } catch (error) {
            console.warn('星光消除通知数据加载失败:', error);
        }
    }

    /** 开始通知清理定时器 */
    private _startNoticeCleanupTimer(): void {
        setInterval(() => {
            this._cleanupExpiredNotices();
        }, this.CLEANUP_INTERVAL);
    }

    /** 星光消除关卡完成事件处理 */
    private _onLevelComplete(levelData: any): void {
        const notice: IStarlightNoticeData = {
            noticeId: `level_complete_${Date.now()}`,
            noticeType: StarlightNoticeType.LEVEL_COMPLETE,
            title: '🌟 关卡完成！',
            content: `恭喜完成第 ${levelData.level} 关！获得 ${levelData.score} 分`,
            timestamp: Date.now(),
            isRead: false,
            priority: StarlightNoticePriority.MEDIUM,
            actionData: levelData
        };
        this.addStarlightNotice(notice);
    }

    /** 星光消除成就解锁事件处理 */
    private _onAchievementUnlocked(achievementData: any): void {
        const notice: IStarlightNoticeData = {
            noticeId: `achievement_${achievementData.id}_${Date.now()}`,
            noticeType: StarlightNoticeType.ACHIEVEMENT_UNLOCK,
            title: '🏆 成就解锁！',
            content: `解锁成就: ${achievementData.name}`,
            timestamp: Date.now(),
            isRead: false,
            priority: StarlightNoticePriority.HIGH,
            actionData: achievementData
        };
        this.addStarlightNotice(notice);
    }

    /** 星光消除高分事件处理 */
    private _onHighScoreAchieved(scoreData: any): void {
        const notice: IStarlightNoticeData = {
            noticeId: `high_score_${Date.now()}`,
            noticeType: StarlightNoticeType.HIGH_SCORE,
            title: '🎯 新纪录！',
            content: `创造新的最高分: ${scoreData.newScore}`,
            timestamp: Date.now(),
            isRead: false,
            priority: StarlightNoticePriority.HIGH,
            actionData: scoreData
        };
        this.addStarlightNotice(notice);
    }

    /** 星光消除连击里程碑事件处理 */
    private _onComboMilestone(comboData: any): void {
        const notice: IStarlightNoticeData = {
            noticeId: `combo_${comboData.combo}_${Date.now()}`,
            noticeType: StarlightNoticeType.COMBO_ACHIEVEMENT,
            title: '⚡ 超级连击！',
            content: `达成 ${comboData.combo} 连击！`,
            timestamp: Date.now(),
            isRead: false,
            priority: StarlightNoticePriority.MEDIUM,
            expirationTime: Date.now() + (2 * 60 * 60 * 1000), // 2小时后过期
            actionData: comboData
        };
        this.addStarlightNotice(notice);
    }

    /** 添加星光消除通知 */
    public addStarlightNotice(notice: IStarlightNoticeData): void {
        if (this._starlightNoticePool.has(notice.noticeId)) {
            console.warn(`通知ID ${notice.noticeId} 已存在`);
            return;
        }

        this._starlightNoticePool.set(notice.noticeId, notice);

        if (!notice.isRead) {
            this._unreadNotices.push(notice);
            this._sortNoticesByPriority();
        }

        this._addToDisplayQueue(notice);
        this._saveNoticesToStorage();

        // 发送通知更新事件
        App.event.emit('starlight_notice_added', notice);
    }

    /** 按优先级排序通知 */
    private _sortNoticesByPriority(): void {
        this._unreadNotices.sort((a, b) => {
            // 先按优先级排序（高优先级在前）
            if (a.priority !== b.priority) {
                return b.priority - a.priority;
            }
            // 优先级相同时按时间排序（新的在前）
            return b.timestamp - a.timestamp;
        });
    }

    /** 添加到显示队列 */
    private _addToDisplayQueue(notice: IStarlightNoticeData): void {
        if (notice.priority >= StarlightNoticePriority.HIGH) {
            this._notificationQueue.unshift(notice);
        } else {
            this._notificationQueue.push(notice);
        }
        this._processNotificationQueue();
    }

    /** 处理通知显示队列 */
    private _processNotificationQueue(): void {
        if (this._isDisplayingNotice || this._notificationQueue.length === 0) {
            return;
        }

        const nextNotice = this._notificationQueue.shift();
        if (nextNotice) {
            this._displayNotice(nextNotice);
        }
    }

    /** 显示通知 */
    private _displayNotice(notice: IStarlightNoticeData): void {
        this._isDisplayingNotice = true;

        // 发送显示通知事件
        App.event.emit('starlight_show_notice', notice);

        // 模拟显示时间，实际项目中这应该由UI系统控制
        setTimeout(() => {
            this._isDisplayingNotice = false;
            this._processNotificationQueue();
        }, 3000);
    }

    /** 标记通知为已读 */
    public markNoticeAsRead(noticeId: string): void {
        const notice = this._starlightNoticePool.get(noticeId);
        if (notice && !notice.isRead) {
            notice.isRead = true;

            // 从未读列表中移除
            const index = this._unreadNotices.findIndex(n => n.noticeId === noticeId);
            if (index !== -1) {
                this._unreadNotices.splice(index, 1);
            }

            this._saveNoticesToStorage();
            App.event.emit('starlight_notice_read', notice);
        }
    }

    /** 获取通知列表（支持过滤） */
    public getStarlightNotices(filter?: StarlightNoticeFilter): IStarlightNoticeData[] {
        let notices = Array.from(this._starlightNoticePool.values());

        if (filter) {
            notices = notices.filter(notice => {
                if (filter.types && !filter.types.includes(notice.noticeType)) {
                    return false;
                }
                if (filter.isRead !== undefined && notice.isRead !== filter.isRead) {
                    return false;
                }
                if (filter.priority !== undefined && notice.priority !== filter.priority) {
                    return false;
                }
                if (filter.dateRange) {
                    if (notice.timestamp < filter.dateRange.start ||
                        notice.timestamp > filter.dateRange.end) {
                        return false;
                    }
                }
                return true;
            });
        }

        return notices.sort((a, b) => b.timestamp - a.timestamp);
    }

    /** 获取未读通知数量 */
    public getUnreadCount(): number {
        return this._unreadNotices.length;
    }

    /** 清除所有通知 */
    public clearAllNotices(): void {
        this._starlightNoticePool.clear();
        this._unreadNotices = [];
        this._notificationQueue = [];
        this._saveNoticesToStorage();
        App.event.emit('starlight_notices_cleared');
    }

    /** 删除指定通知 */
    public deleteNotice(noticeId: string): void {
        if (this._starlightNoticePool.has(noticeId)) {
            this._starlightNoticePool.delete(noticeId);

            // 从未读列表中移除
            const unreadIndex = this._unreadNotices.findIndex(n => n.noticeId === noticeId);
            if (unreadIndex !== -1) {
                this._unreadNotices.splice(unreadIndex, 1);
            }

            // 从显示队列中移除
            const queueIndex = this._notificationQueue.findIndex(n => n.noticeId === noticeId);
            if (queueIndex !== -1) {
                this._notificationQueue.splice(queueIndex, 1);
            }

            this._saveNoticesToStorage();
            App.event.emit('starlight_notice_deleted', noticeId);
        }
    }

    /** 清理过期通知 */
    private _cleanupExpiredNotices(): void {
        const expiredNotices: string[] = [];

        this._starlightNoticePool.forEach((notice, noticeId) => {
            if (this._isNoticeExpired(notice)) {
                expiredNotices.push(noticeId);
            }
        });

        expiredNotices.forEach(noticeId => {
            this.deleteNotice(noticeId);
        });

        // 限制通知总数
        if (this._starlightNoticePool.size > this.MAX_NOTICE_COUNT) {
            const sortedNotices = Array.from(this._starlightNoticePool.values())
                .sort((a, b) => a.timestamp - b.timestamp);

            const toDelete = sortedNotices.slice(0, this._starlightNoticePool.size - this.MAX_NOTICE_COUNT);
            toDelete.forEach(notice => {
                this.deleteNotice(notice.noticeId);
            });
        }
    }

    /** 检查通知是否过期 */
    private _isNoticeExpired(notice: IStarlightNoticeData): boolean {
        if (!notice.expirationTime) {
            return false;
        }
        return Date.now() > notice.expirationTime;
    }

    /** 保存通知到本地存储 */
    private _saveNoticesToStorage(): void {
        const notices = Array.from(this._starlightNoticePool.values());
        StorageHelper.setData('starlight_notices', JSON.stringify(notices));
    }

    /** 销毁时清理资源 */
    protected onDestroy(): void {
        App.event.offAll(this);
        this._starlightNoticePool.clear();
        this._unreadNotices = [];
        this._notificationQueue = [];
    }
}
