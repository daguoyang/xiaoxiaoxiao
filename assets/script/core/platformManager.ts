/**
 * 星光消除游戏 - 多平台适配管理模块
 * 负责不同平台的适配、接口调用和功能支持
 */

import { SingletonClass } from "./InstanceManager";
import { IPlatform } from "../helpers/platform/basePlatform";
import { AndroidPlatform } from "../helpers/platform/androidPlatform";
import { IosPlatform } from "../helpers/platform/iosPlatform";
import { WebPlatform } from "../helpers/platform/webPlatform";
import { PrintError, PrintLog } from "../helpers/logHelper";
import { ToolsHelper } from "../helpers/toolsHelper";
import { App } from "./app";
import { PlatFormType, ShareInfo } from "../definitions/enumConst";
import { AssetManager, Material, Node, sys } from "cc";
import { StorageHelper } from "../helpers/storageHelper";

/** 星光消除支持的平台类型 */
export enum StarlightPlatformType {
    WECHAT_MINI_GAME = "starlight_wechat_mini_game",
    BYTEDANCE_MINI_GAME = "starlight_bytedance_mini_game",
    WEB_BROWSER = "starlight_web_browser",
    ANDROID_NATIVE = "starlight_android_native",
    IOS_NATIVE = "starlight_ios_native",
    UNKNOWN = "starlight_unknown"
}

/** 星光消除平台特性标识 */
export enum StarlightPlatformFeature {
    /** 社交分享 */
    SOCIAL_SHARE = "social_share",
    /** 云存档 */
    CLOUD_SAVE = "cloud_save",
    /** 内购支付 */
    IN_APP_PURCHASE = "in_app_purchase",
    /** 广告系统 */
    ADVERTISEMENT = "advertisement",
    /** 游戏手柄 */
    GAMEPAD = "gamepad",
    /** 震动反馈 */
    VIBRATION = "vibration",
    /** 推送通知 */
    PUSH_NOTIFICATION = "push_notification",
    /** 用户分析 */
    ANALYTICS = "analytics"
}

/** 星光消除平台配置接口 */
export interface StarlightPlatformConfig {
    platformType: StarlightPlatformType;
    supportedFeatures: StarlightPlatformFeature[];
    appId?: string;
    version: string;
    debugMode: boolean;
    customSettings?: any;
}

/** 星光消除分析事件 */
export interface StarlightAnalyticsEvent {
    eventName: string;
    eventCategory: string;
    eventParameters?: { [key: string]: any };
    timestamp?: number;
}

/**
 * 星光消除多平台管理器
 * 统一管理不同平台的特性和接口调用
 */
export class StarlightPlatformManager extends SingletonClass<StarlightPlatformManager> implements IPlatform {

    /** 当前活跃平台实例 */
    private _activePlatform: IPlatform | null = null;

    /** 当前平台类型 */
    private _currentPlatformType: StarlightPlatformType = StarlightPlatformType.UNKNOWN;

    /** 平台配置 */
    private _platformConfig: StarlightPlatformConfig | null = null;

    /** 平台初始化完成标识 */
    private _platformReady: boolean = false;

    /** 支持的特性缓存 */
    private _supportedFeatures: Set<StarlightPlatformFeature> = new Set();

    /** 分析事件队列 */
    private _analyticsQueue: StarlightAnalyticsEvent[] = [];

    /** 星光消除平台识别映射 */
    private readonly PLATFORM_MAPPING = {
        [sys.OS_ANDROID]: StarlightPlatformType.ANDROID_NATIVE,
        [sys.OS_IOS]: StarlightPlatformType.IOS_NATIVE,
        [sys.BROWSER_TYPE_WECHAT]: StarlightPlatformType.WECHAT_MINI_GAME,
        [sys.PLATFORM_BYTEDANCE_MINI_GAME]: StarlightPlatformType.BYTEDANCE_MINI_GAME,
    };

    protected async onSetup(): Promise<void> {
        await this._initializeStarlightPlatform();
    }

    /** 初始化星光消除平台系统 */
    private async _initializeStarlightPlatform(): Promise<void> {
        try {
            // 检测当前运行平台
            this._detectStarlightPlatform();

            // 创建平台适配器
            await this._createPlatformAdapter();

            // 初始化平台配置
            this._initializePlatformConfig();

            // 检测支持的特性
            this._detectSupportedFeatures();

            // 设置分析事件处理
            this._setupAnalytics();

            this._platformReady = true;
            PrintLog('星光消除平台管理器初始化完成:', this._currentPlatformType);

        } catch (error) {
            PrintError('星光消除平台初始化失败:', error);
            this._platformReady = false;
        }
    }

    /** 检测星光消除运行平台 */
    private _detectStarlightPlatform(): void {
        if (sys.isNative) {
            if (sys.os === sys.OS_ANDROID) {
                this._currentPlatformType = StarlightPlatformType.ANDROID_NATIVE;
            } else if (sys.os === sys.OS_IOS) {
                this._currentPlatformType = StarlightPlatformType.IOS_NATIVE;
            }
        } else {
            // 检查小程序环境
            if (typeof wx !== 'undefined') {
                this._currentPlatformType = StarlightPlatformType.WECHAT_MINI_GAME;
            } else if (typeof tt !== 'undefined') {
                this._currentPlatformType = StarlightPlatformType.BYTEDANCE_MINI_GAME;
            } else {
                this._currentPlatformType = StarlightPlatformType.WEB_BROWSER;
            }
        }

        PrintLog('检测到星光消除运行平台:', this._currentPlatformType);
    }

    /** 创建平台适配器 */
    private async _createPlatformAdapter(): Promise<void> {
        switch (this._currentPlatformType) {
            case StarlightPlatformType.ANDROID_NATIVE:
                this._activePlatform = new AndroidPlatform();
                break;
            case StarlightPlatformType.IOS_NATIVE:
                this._activePlatform = new IosPlatform();
                break;
            case StarlightPlatformType.WEB_BROWSER:
            case StarlightPlatformType.WECHAT_MINI_GAME:
            case StarlightPlatformType.BYTEDANCE_MINI_GAME:
                this._activePlatform = new WebPlatform();
                break;
            default:
                this._activePlatform = new WebPlatform();
                break;
        }

        if (this._activePlatform && typeof this._activePlatform.init === 'function') {
            await this._activePlatform.init();
        }
    }

    /** 初始化平台配置 */
    private _initializePlatformConfig(): void {
        this._platformConfig = {
            platformType: this._currentPlatformType,
            supportedFeatures: [],
            version: "2.1.0",
            debugMode: false,
            customSettings: {
                starlightTheme: true,
                enhancedGraphics: this._isHighPerformancePlatform(),
                cloudSyncEnabled: this._isCloudSyncSupported()
            }
        };

        // 从本地存储加载自定义配置
        const savedConfig = StorageHelper.getData('starlight_platform_config', '{}');
        try {
            const customConfig = JSON.parse(savedConfig);
            this._platformConfig.customSettings = {
                ...this._platformConfig.customSettings,
                ...customConfig
            };
        } catch (error) {
            PrintError('加载平台配置失败:', error);
        }
    }

    /** 检测支持的特性 */
    private _detectSupportedFeatures(): void {
        this._supportedFeatures.clear();

        // 基础特性检测
        if (this._isNativePlatform()) {
            this._supportedFeatures.add(StarlightPlatformFeature.VIBRATION);
            this._supportedFeatures.add(StarlightPlatformFeature.PUSH_NOTIFICATION);
            this._supportedFeatures.add(StarlightPlatformFeature.IN_APP_PURCHASE);
        }

        if (this._isMiniGamePlatform()) {
            this._supportedFeatures.add(StarlightPlatformFeature.SOCIAL_SHARE);
            this._supportedFeatures.add(StarlightPlatformFeature.ADVERTISEMENT);
        }

        // 通用特性
        this._supportedFeatures.add(StarlightPlatformFeature.ANALYTICS);
        this._supportedFeatures.add(StarlightPlatformFeature.CLOUD_SAVE);

        this._platformConfig!.supportedFeatures = Array.from(this._supportedFeatures);
    }

    /** 设置分析事件处理 */
    private _setupAnalytics(): void {
        // 定期发送分析事件
        setInterval(() => {
            this._flushAnalyticsEvents();
        }, 30000); // 30秒一次

        // 记录平台启动事件
        this.trackStarlightEvent({
            eventName: 'platform_initialized',
            eventCategory: 'system',
            eventParameters: {
                platform: this._currentPlatformType,
                version: this._platformConfig!.version,
                features: Array.from(this._supportedFeatures)
            }
        });
    }

    /** 获取当前平台类型 */
    public getStarlightPlatformType(): StarlightPlatformType {
        return this._currentPlatformType;
    }

    /** 检查是否支持特定特性 */
    public hasStarlightFeature(feature: StarlightPlatformFeature): boolean {
        return this._supportedFeatures.has(feature);
    }

    /** 获取平台配置 */
    public getStarlightPlatformConfig(): StarlightPlatformConfig | null {
        return this._platformConfig;
    }

    /** 记录星光消除分析事件 */
    public trackStarlightEvent(event: StarlightAnalyticsEvent): void {
        event.timestamp = Date.now();
        this._analyticsQueue.push(event);

        // 如果队列过长，立即发送
        if (this._analyticsQueue.length > 10) {
            this._flushAnalyticsEvents();
        }
    }

    /** 发送分析事件 */
    private _flushAnalyticsEvents(): void {
        if (this._analyticsQueue.length === 0) return;

        try {
            // 发送到分析服务
            PrintLog('发送星光消除分析事件:', this._analyticsQueue.length);

            // 这里应该调用实际的分析服务API
            // 暂时只是清空队列
            this._analyticsQueue = [];
        } catch (error) {
            PrintError('发送分析事件失败:', error);
        }
    }

    /** 获取当期运行环境 */
    public getPlatform(): PlatFormType {
        switch (this._currentPlatformType) {
            case StarlightPlatformType.ANDROID_NATIVE:
                return PlatFormType.android;
            case StarlightPlatformType.IOS_NATIVE:
                return PlatFormType.ios;
            case StarlightPlatformType.WEB_BROWSER:
            case StarlightPlatformType.WECHAT_MINI_GAME:
            case StarlightPlatformType.BYTEDANCE_MINI_GAME:
                return PlatFormType.web;
            default:
                return PlatFormType.web;
        }
    }

    /** 星光消除专用分享功能 */
    public shareStarlightAchievement(achievement: {
        level: number,
        score: number,
        stars: number
    }): boolean {
        const shareContent: ShareInfo = {
            type: 0,
            url: `我在星光消除中达到了第${achievement.level}关，得分${achievement.score}！快来挑战吧！`,
            imageUrl: this._generateAchievementImage(achievement)
        };

        return this.faceBookShare(shareContent);
    }

    /** 生成成就分享图片 */
    private _generateAchievementImage(achievement: any): string {
        // 这里应该生成包含成就信息的图片
        return 'starlight_achievement_share.png';
    }

    // 平台兼容性检查辅助方法
    private _isNativePlatform(): boolean {
        return this._currentPlatformType === StarlightPlatformType.ANDROID_NATIVE ||
               this._currentPlatformType === StarlightPlatformType.IOS_NATIVE;
    }

    private _isMiniGamePlatform(): boolean {
        return this._currentPlatformType === StarlightPlatformType.WECHAT_MINI_GAME ||
               this._currentPlatformType === StarlightPlatformType.BYTEDANCE_MINI_GAME;
    }

    private _isHighPerformancePlatform(): boolean {
        return this._isNativePlatform();
    }

    private _isCloudSyncSupported(): boolean {
        return this._isNativePlatform() || this._isMiniGamePlatform();
    }

    // 实现IPlatform接口方法，委托给活跃平台
    async loadGame(subGame: number): Promise<AssetManager.Bundle> {
        return this._activePlatform?.loadGame(subGame) || Promise.resolve(null as any);
    }

    getUUid(): string {
        return this._activePlatform?.getUUid() || this._generateStarlightUUID();
    }

    private _generateStarlightUUID(): string {
        return 'starlight_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    }

    changeOrientation(isPortrait: boolean): void {
        this._activePlatform?.changeOrientation(isPortrait);
    }

    savePicture(parentNode: Node): any {
        if (this.hasStarlightFeature(StarlightPlatformFeature.SOCIAL_SHARE)) {
            return this._activePlatform?.savePicture(parentNode);
        }
        PrintLog('当前平台不支持图片保存功能');
        return false;
    }

    shootBackground(parentNode: Node, material: Material, targetNode: Node): void {
        this._activePlatform?.shootBackground(parentNode, material, targetNode);
    }

    copyToClipboard(content: string): void {
        this._activePlatform?.copyToClipboard(content);
        this.trackStarlightEvent({
            eventName: 'clipboard_copy',
            eventCategory: 'user_action',
            eventParameters: { contentLength: content.length }
        });
    }

    async getClipboardContent(callback?: Function): Promise<string> {
        if (!this._activePlatform) return '';

        let result = await this._activePlatform.getClipboardContent(callback);
        result = ToolsHelper.matchClipboardContent(result);

        this.trackStarlightEvent({
            eventName: 'clipboard_read',
            eventCategory: 'user_action'
        });

        return result;
    }

    async getPackageName(): Promise<string> {
        return this._activePlatform?.getPackageName() || Promise.resolve('com.starlight.match');
    }

    getAppVersion(): string {
        return this._activePlatform?.getAppVersion() || this._platformConfig?.version || '2.1.0';
    }

    checkIsEmulator(): boolean {
        return this._activePlatform?.checkIsEmulator() || false;
    }

    sendNativeMsg(operation: string, args: string): void {
        this._activePlatform?.sendNativeMsg(operation, args);
        this.trackStarlightEvent({
            eventName: 'native_message_sent',
            eventCategory: 'platform',
            eventParameters: { operation }
        });
    }

    receiveNativeMsg(operation: string, data: string): void {
        this._activePlatform?.receiveNativeMsg(operation, data);
        this.trackStarlightEvent({
            eventName: 'native_message_received',
            eventCategory: 'platform',
            eventParameters: { operation }
        });
    }

    faceBookLogin(): any {
        if (this.hasStarlightFeature(StarlightPlatformFeature.SOCIAL_SHARE)) {
            return this._activePlatform?.faceBookLogin();
        }
        return null;
    }

    faceBookLoginOut(): void {
        this._activePlatform?.faceBookLoginOut();
    }

    loginGoogle(): any {
        if (this.hasStarlightFeature(StarlightPlatformFeature.SOCIAL_SHARE)) {
            return this._activePlatform?.loginGoogle();
        }
        return null;
    }

    loginOutGoogle(): void {
        this._activePlatform?.loginOutGoogle();
    }

    faceBookShare(content: ShareInfo): boolean {
        if (this.hasStarlightFeature(StarlightPlatformFeature.SOCIAL_SHARE)) {
            const result = this._activePlatform?.faceBookShare(content) || false;
            this.trackStarlightEvent({
                eventName: 'facebook_share',
                eventCategory: 'social',
                eventParameters: { success: result }
            });
            return result;
        }
        return false;
    }

    whatsAppShare(url: string): boolean {
        if (this.hasStarlightFeature(StarlightPlatformFeature.SOCIAL_SHARE)) {
            const result = this._activePlatform?.whatsAppShare(url) || false;
            this.trackStarlightEvent({
                eventName: 'whatsapp_share',
                eventCategory: 'social',
                eventParameters: { success: result }
            });
            return result;
        }
        return false;
    }

    /** 保存平台配置 */
    public saveStarlightPlatformConfig(): void {
        if (this._platformConfig?.customSettings) {
            StorageHelper.setData('starlight_platform_config',
                JSON.stringify(this._platformConfig.customSettings));
        }
    }

    /** 销毁时清理资源 */
    protected onDestroy(): void {
        this._flushAnalyticsEvents();
        this.saveStarlightPlatformConfig();
        this._activePlatform = null;
    }

    /** 获取当前平台实例（向后兼容） */
    public get curPlatform(): IPlatform | null {
        return this._activePlatform;
    }

    /** 检查平台是否准备就绪 */
    public get isReady(): boolean {
        return this._platformReady;
    }
}

// 导出兼容类型
export { StarlightPlatformManager as PlatformManager };