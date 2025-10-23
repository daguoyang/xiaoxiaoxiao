import { BYTEDANCE, WECHAT } from "cc/env";
import { WXAdConfig } from '../wx/adConfig';

// 平台适配器：统一化平台API访问
function retrievePlatformContext(): any | null {
    if (BYTEDANCE) return (window as any)['tt'] || null;
    if (WECHAT) return (window as any)['wx'] || null;
    return null;
}

export class SdkManager {
    public static _instance: SdkManager = null

    public static get instance() {
        if (null == this._instance) {
            this._instance = new SdkManager();
        }
        return this._instance
    }

    // 广告单元标识符配置
    rewardedAdUnitId: string = WXAdConfig.rewardedVideoId || ''
    private rewardedAdInstance = null
    interstitialAdUnitId: string = WXAdConfig.interstitialId || ''
    private interstitialAdInstance = null
    bannerAdUnitId: string = WXAdConfig.bannerId || ''
    private bannerAdInstance = null

    // 获取当前运行平台的上下文（内部调用，保留原名避免外部改动）
    getPlatform() { return retrievePlatformContext(); }

    // 初始化横幅广告
    initBannerAd() {
        const ctx = this.getPlatform();
        if (!ctx || !this.bannerAdUnitId) return;
        const sys = ctx.getSystemInfoSync();
        if (this.bannerAdInstance) return;
        this.bannerAdInstance = ctx.createBannerAd({
            adUnitId: this.bannerAdUnitId,
            adIntervals: 30,
            style: { height: sys.windowHeight - 80, left: 0, top: 500, width: sys.windowWidth }
        });
        this.bannerAdInstance.onResize(() => {
            this.bannerAdInstance.style.top = sys.windowHeight - this.bannerAdInstance.style.realHeight;
            this.bannerAdInstance.style.left = sys.windowWidth / 2 - this.bannerAdInstance.style.realWidth / 2;
        });
        this.bannerAdInstance.onError((err: any) => { console.log('[AD] banner init error', err) });
    }

    // 横幅广告显隐控制
    toggleBannerAd(shouldDisplay: boolean) {
        const platform = this.getPlatform()
        if (!platform) {
            console.log(`【流量主横幅:${shouldDisplay}】`)
            return
        }
        if (this.bannerAdInstance) {
            shouldDisplay ? this.bannerAdInstance.show() : this.bannerAdInstance.hide();
        }
    }

    // 初始化插屏广告
    initInterstitialAd() {
        const ctx = this.getPlatform();
        if (!ctx || !this.interstitialAdUnitId) return;
        if (!this.interstitialAdInstance) {
            this.interstitialAdInstance = ctx.createInterstitialAd({ adUnitId: this.interstitialAdUnitId });
            this.interstitialAdInstance.onError((err: any) => { console.log('[AD] interstitial error', err); });
        }
    }

    // 展示插屏广告
    showInterstitialAd() {
        const ctx = this.getPlatform();
        if (!ctx) return;
        if (this.interstitialAdInstance) {
            this.interstitialAdInstance.show().catch(() => {});
        }
    }

    // 初始化激励视频
    initVideoAd() {
        const ctx = this.getPlatform();
        if (!ctx || !this.rewardedAdUnitId) return;
        if (!this.rewardedAdInstance) {
            this.rewardedAdInstance = ctx.createRewardedVideoAd({ adUnitId: this.rewardedAdUnitId });
            this.rewardedAdInstance.onError((err: any) => { console.log('[AD] video error', err); });
        }
    }
// 移除冗余注释

    // 展示激励视频广告
    showVideoAd(onSuccess: any, onFail?: any) {
        const platform = this.getPlatform()
        if (!platform) {
            console.log('激励模拟成功')
            return onSuccess && onSuccess('模拟成功，激励奖励已发放')
        }
        if (!this.rewardedAdInstance) {
            return onFail && onFail('该功能尚未开放')
        }

        this.rewardedAdInstance.offClose();
        this.rewardedAdInstance.onClose((res: any) => {
            this.rewardedAdInstance.offClose();
            if ((res && res.isEnded) || res === undefined) {
                return onSuccess && onSuccess('激励奖励已发放')
            } else {
                return onFail && onFail('视频播放中断')
            }
        });
        this.rewardedAdInstance.show().catch(() => {
            this.rewardedAdInstance.load()
                .then(() => this.rewardedAdInstance.show())
                .catch(() => { console.log('[AD] video show fail') })
        });
    }
}
