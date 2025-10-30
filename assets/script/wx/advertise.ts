import { sys } from "cc";
import { EventName } from "../definitions/eventName";
import { App } from "../core/app";
import { GlobalFuncHelper } from "../helpers/globalFuncHelper";
import { WxMgr } from "./wxManager";
import { WXAdConfig } from './adConfig';

export class Ads {
    public bannerAdv = null;//banner广告
    public videoAdv = null;//激励式视频广告
    public interstitialAd = null;//插屏广告

    private bannerId: string = WXAdConfig.bannerId;// banner广告id
    private videoId: string = WXAdConfig.rewardedVideoId;// 激励式视频广告id
    private interstitialId: string = WXAdConfig.interstitialId;// 插屏广告id
    private _rewarding: boolean = false; // 防止并发显示/重复回调
    constructor() {
        this.init();
    }

    private get isWX() { return sys.platform === sys.Platform.WECHAT_GAME; }
    private wxCall<T>(fn: () => T | void): T | void { if (!this.isWX) return; return fn(); }

    init() {
        if (!this.isWX) return;
        console.log('--------------init ads-----------------', {
            banner: !!this.bannerId,
            video: this.videoId ? this.videoId : '(empty)',
            interstitial: !!this.interstitialId,
        });
        // @ts-ignore
        let winSize = wx.getSystemInfoSync();//获取像素size
        // 创建 Banner 广告实例，提前初始化
        let bannerWidth = 300
        let bannerHeight = 80
        // @ts-ignore
        let bannerAdv = wx.createBannerAd({
            adUnitId: this.bannerId,//传入自己的id，此处为banner广告位ID
            adIntervals: 30,//定时刷新，最低30S
            style: {
                left: (winSize.windowWidth - bannerWidth) / 2,
                top: winSize.windowHeight - bannerHeight,
                width: bannerWidth,
            },
        })
        this.bannerAdv = bannerAdv;
        //重新定banner位置
        bannerAdv.onResize((res) => {
            bannerAdv.style.top = winSize.windowHeight - bannerAdv.style.realHeight - 1;
        })
        // // 在适合的场景显示 Banner 广告
        // bannerAdv.show();//不建议直接显示
        //拉取失败处理
        bannerAdv.onError((err) => {
            console.log(err);
        })

        // @ts-ignore 创建激励视频广告实例，提前初始化
        if (this.videoId) {
            this.videoAdv = this._createRewarded(this.videoId);
            console.log("激励视频广告初始化成功，ID:", this.videoId);
        } else {
            console.warn("视频广告ID为空，跳过视频广告初始化");
        }
        // 创建插屏广告实例，提前初始化
        // @ts-ignore
        if (wx.createInterstitialAd) {
            // @ts-ignore
            let interstitialAd = wx.createInterstitialAd({
                adUnitId: this.interstitialId//传入自己的id，此处为插屏广告位ID
            })
            this.interstitialAd = interstitialAd;
        }
    }
    //显示banner广告
    showBannerAds() {
        if (!this.isWX) return;
        // 在适合的场景显示 Banner 广告
        // @ts-ignore
        this.bannerAdv.show();
    }

    // 隐藏banner广告
    hideBannerAds() {
        if (!this.isWX) return;
        // @ts-ignore
        this.bannerAdv.hide();
    }

    //显示视频广告（可选自定义成功回调）
    showVideoAds(onSuccess?: () => void, onFail?: () => void) {
        if (!this.isWX) {
            console.log("非微信小游戏环境，模拟广告播放完成");
            // 非微信环境下模拟广告播放成功
            setTimeout(() => {
                console.log("模拟广告播放完成，给予奖励");
                if (onSuccess) onSuccess(); else WxMgr.addReward();
            }, 1000);
            return;
        }

        console.log("开始显示激励视频广告，ID:", this.videoId);

        if (!this.videoAdv) {
            console.error("视频广告实例未初始化");
            onFail && onFail();
            return;
        }

        // @ts-ignore
        let videoAdv = this.videoAdv;

        // 检查是否有广告正在播放
        if (this._rewarding) {
            console.warn('激励视频广告正在显示，忽略重复请求');
            onFail && onFail();
            return;
        }

        // 设置标志位，防止重复播放
        this._rewarding = true;
        console.log('[showVideoAds] 设置 _rewarding = true');

        const success = onSuccess ? onSuccess : () => WxMgr.addReward();
        this._attachVideoHandlers(videoAdv, success, onFail);

        // 用户触发广告后，显示激励视频广告
        // @ts-ignore
        this._showWithRetry(videoAdv, onFail);
    }

    /** 显示视频广告获取体力 */
    showVideoAdsForHeart(onSuccess?: () => void, onFail?: () => void) {
        if (!this.isWX) {
            console.log("非微信小游戏环境，模拟广告播放完成 - 体力奖励");
            setTimeout(() => {
                console.log("模拟广告播放完成，给予体力奖励");
                WxMgr.addHeartReward();
                onSuccess && onSuccess();
            }, 1000);
            return;
        }

        this.showVideoAdsWithCallback(
            () => {
                WxMgr.addHeartReward();
                onSuccess && onSuccess();
            },
            onFail
        );
    }

    /** 显示视频广告获取道具 */
    showVideoAdsForTool(toolType: any, onSuccess?: () => void, onFail?: () => void) {
        if (!this.isWX) {
            console.log("非微信小游戏环境，模拟广告播放完成 - 道具奖励");
            setTimeout(() => {
                console.log("模拟广告播放完成，给予道具奖励");
                WxMgr.addToolReward(toolType);
                onSuccess && onSuccess();
            }, 1000);
            return;
        }

        this.showVideoAdsWithCallback(
            () => {
                WxMgr.addToolReward(toolType);
                onSuccess && onSuccess();
            },
            onFail
        );
    }

    /** 通用的带回调的广告显示方法 */
    private showVideoAdsWithCallback(onSuccess?: () => void, onFail?: () => void) {
        console.log("开始显示激励视频广告，ID:", this.videoId);
        
        if (!this.videoAdv) {
            console.error("视频广告实例未初始化");
            onFail && onFail();
            return;
        }

        // @ts-ignore
        let videoAdv = this.videoAdv;
        if (this._rewarding) {
            console.warn('激励视频广告正在显示，忽略重复请求');
            onFail && onFail();
            return;
        }
        this._rewarding = true;
        this._attachVideoHandlers(videoAdv, onSuccess, onFail);

        // 用户触发广告后，显示激励视频广告
        // @ts-ignore
        this._showWithRetry(videoAdv, onFail);
    }

    /** 显示视频广告获取刷新道具（新） */
    showVideoAdsForRefresh(onSuccess?: () => void, onFail?: () => void) {
        if (!this.isWX) {
            console.log("非微信小游戏环境，模拟广告播放完成 - 刷新奖励");
            setTimeout(() => {
                GlobalFuncHelper.setRefreshTool(1);
                onSuccess && onSuccess();
            }, 500);
            return;
        }
        this.showVideoAdsWithCallback(
            () => { GlobalFuncHelper.setRefreshTool(1); App.event.emit(EventName.Game.ToolCountRefresh); onSuccess && onSuccess(); },
            onFail
        );
    }

    /** 显示视频广告获取锤子道具（新） */
    showVideoAdsForHammer(onSuccess?: () => void, onFail?: () => void) {
        if (!this.isWX) {
            console.log("非微信小游戏环境，模拟广告播放完成 - 锤子奖励");
            setTimeout(() => {
                GlobalFuncHelper.setHammerTool(1);
                onSuccess && onSuccess();
            }, 500);
            return;
        }
        this.showVideoAdsWithCallback(
            () => { GlobalFuncHelper.setHammerTool(1); App.event.emit(EventName.Game.ToolCountRefresh); onSuccess && onSuccess(); },
            onFail
        );
    }

    // 显示插件广告
    showInterstitialAds() {
        if (!this.isWX) return;
        let interstitialAd = this.interstitialAd;
        // 在适合的场景显示插屏广告
        if (interstitialAd) {
            // @ts-ignore
            interstitialAd.show().catch((err) => {
                console.error(err)
            })
        }

    }

    // helpers
    private _createRewarded(adUnitId: string) {
        // @ts-ignore
        const ad = wx.createRewardedVideoAd({ adUnitId });
        // @ts-ignore
        ad.onError((err: any) => {
            try { console.error("创建视频广告时发生错误:", JSON.stringify(err)); } catch (_) { console.error("创建视频广告时发生错误:", err); }
            console.error("广告ID:", adUnitId);
        });
        return ad;
    }

    private _attachVideoHandlers(videoAdv: any, onSuccess?: () => void, onFail?: () => void) {
        if (!videoAdv) return;
        // 先解绑旧的，避免多次重复回调
        try { /* @ts-ignore */ videoAdv.offClose(); } catch {}
        try { /* @ts-ignore */ videoAdv.offError(); } catch {}
        // @ts-ignore
        videoAdv.onError((err: any) => {
            try { console.error("激励视频广告错误:", JSON.stringify(err)); } catch (_) { console.error("激励视频广告错误:", err); }
            if (!this.videoId) {
                console.warn('激励视频广告位未配置，请在 assets/script/wx/adConfig.ts 中填写 rewardedVideoId');
            }
            this._rewarding = false;
            onFail && onFail();
        });
        // @ts-ignore
        videoAdv.onClose((res: any) => {
            if (!videoAdv) return;
            // @ts-ignore
            try { videoAdv.offClose(); } catch {}
            console.log("广告关闭，结果:", res);

            // 判断广告是否播放完成
            // 注意：微信小游戏的 res.isEnded 可能是 getter 属性或普通属性
            let finished = false;
            let isEndedValue = undefined;

            try {
                // 尝试获取 isEnded 的实际值
                if (res === undefined || res === null) {
                    finished = true; // 无返回值视为成功
                    console.log(`广告播放完成判断: res 为空，视为播放完成`);
                } else if ('isEnded' in res) {
                    // res 对象中存在 isEnded 属性
                    try {
                        isEndedValue = res.isEnded; // 尝试读取（可能触发 getter）
                        if (typeof isEndedValue === 'boolean') {
                            finished = isEndedValue;
                        } else if (typeof isEndedValue === 'function') {
                            finished = isEndedValue(); // 如果是函数，调用它
                        } else {
                            // isEnded 存在但值不明确，默认为 true
                            finished = true;
                        }
                    } catch (getterError) {
                        console.warn('读取 res.isEnded 时出错:', getterError);
                        finished = true; // getter 出错时默认视为成功
                    }
                    console.log(`广告播放完成判断: isEnded=${isEndedValue} (${typeof isEndedValue}), finished=${finished}`);
                } else {
                    // res 是空对象 {}，没有 isEnded 属性，视为播放完成
                    finished = true;
                    console.log(`广告播放完成判断: res 是空对象，视为播放完成`);
                }
            } catch (e) {
                console.warn('判断广告播放状态时出错:', e);
                finished = true; // 出错时默认视为播放完成
            }

            const cb = finished ? onSuccess : onFail;
            console.log(`准备执行回调: finished=${finished}, _rewarding=${this._rewarding}, cb存在=${!!cb}`);

            // 防止重复回调造成重复加奖励
            if (this._rewarding) {
                console.log(`执行广告回调: ${finished ? 'onSuccess' : 'onFail'}`);
                this._rewarding = false;
                cb && cb();
            } else {
                console.warn(`_rewarding 为 false，跳过回调执行！这是一个 BUG！`);
            }
        });
    }

    private _showWithRetry(videoAdv: any, onFail?: () => void) {
        // @ts-ignore
        videoAdv.show().catch((err: any) => {
            console.error("广告显示失败，尝试重新加载:", err);
            // @ts-ignore
            videoAdv.load()
                // @ts-ignore
                .then(() => {
                    console.log("广告重新加载成功，再次显示");
                    // @ts-ignore
                    return videoAdv.show();
                })
                .catch((retryErr: any) => {
                    console.error('激励视频广告显示失败，重试也失败:', retryErr);
                    this._rewarding = false;
                    onFail && onFail();
                })
        });
    }
}

export let Advertise = new Ads();
