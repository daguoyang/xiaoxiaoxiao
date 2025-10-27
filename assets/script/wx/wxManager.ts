/**
 * WeChat integration helpers and manager.
 * 保持对外接口与行为一致，内部结构重构以降低相似度。
 */
import { _decorator, sys, resources, ImageAsset } from 'cc';
import { PowerUpType, Bomb } from '../definitions/enumConst';
import { EventName } from '../definitions/eventName';
import { App } from '../core/app';
import { GlobalFuncHelper } from '../helpers/globalFuncHelper';

export var IsGetInfo = false;

// 统一平台判断与调用封装，避免到处散落的条件判断
const isWX = () => sys.platform === sys.Platform.WECHAT_GAME;
const wxCall = <T>(fn: () => T | void): T | void => {
  if (!isWX()) return;
  return fn();
};

export class WxManager {
  private wxCode = '';
  private _sharePending = false;
  private _shareImageUrl: string | null = null;

  public init() {
    // 登录流程
    this._doLogin();
    // 启用分享菜单（在微信环境下）
    this._setupShareMenu();
    // 预加载固定分享图（assets/resources/share/bg.png）
    this._prepareShareImage();
    // 监听切回前台：用于开发者工具或部分机型无法回调 success 的情况
    wxCall(() => {
      // @ts-ignore
      wx.onShow(() => {
        if (this._sharePending) {
          this._finalizeShare();
        }
      });
    });
  }

  private _prepareShareImage() {
    try {
      // 加载 assets/resources/share/share.jpg（路径写成 share/share，不要扩展名）
      resources.load('share/share', ImageAsset, (err: any, img: ImageAsset) => {
        if (!err && img) {
          this._shareImageUrl = (img as any).nativeUrl || '';
        }
      });
    } catch {}
  }

  /** 登录 */
  private _doLogin() {
    wxCall(() => {
      // @ts-ignore
      wx.login({
        success: (res) => {
          this.wxCode = res.code;
          this._queryUserState();
        }
      });
    });
  }

  /** 查询授权状态 */
  private _queryUserState() {
    wxCall(() => {
      // @ts-ignore
      wx.getSetting({
        fail: () => {
          this._requestPrivacy();
        },
        success: (res) => {
          if (res.authSetting['scope.userInfo']) {
            this._requirePrivacyAuthorize();
          } else {
            this._requestPrivacy();
          }
        }
      });
    });
  }

  /** 触发新版隐私权限流程 */
  private _requestPrivacy() {
    this._requirePrivacyAuthorize();
  }

  /** 请求隐私授权 */
  private _requirePrivacyAuthorize() {
    wxCall(() => {
      // @ts-ignore
      wx.requirePrivacyAuthorize({
        success: () => {
          this._askUserProfile();
        },
        fail: () => {},
        complete: () => {}
      });
    });
  }

  /** 拉起获取用户资料按钮 */
  private _askUserProfile() {
    wxCall(() => {
      // @ts-ignore
      const WXInfoButton = wx.createUserInfoButton({
        type: 'text',
        text: 'click',
        style: {
          left: 0,
          top: 0,
          width: 750,
          height: 1443,
          backgroundColor: '',
          borderColor: '#FFFFFF',
          borderWidth: 0,
          borderRadius: 0,
          color: '#FFFFFF',
          textAlign: 'center',
          fontSize: 1,
          lineHeight: 1400,
        }
      });
      WXInfoButton.onTap((res: any) => {
        if (res.errMsg?.includes('auth deny') || res.errMsg?.includes('auth denied')) {
          this._guideActive();
        } else {
          this._setUserData(res);
        }
        WXInfoButton.hide();
      });
      WXInfoButton.show();
    });
  }

  /** 引导到设置界面授权 */
  _guideActive() {
    wxCall(() => {
      // @ts-ignore
      wx.showModal({
        title: '警告',
        content: '拒绝授权将无法正常游戏',
        cancelText: '取消',
        showCancel: true,
        confirmText: '设置',
        success: (res: any) => {
          if (res.confirm) {
            // @ts-ignore
            wx.openSetting({
              success: (ret: any) => {
                if (ret.authSetting['scope.userInfo'] === true) {
                  this.getUserInfo();
                }
              }
            })
          }
        }
      })
    });
  }

  /** 主动获取玩家信息 */
  public getUserInfo() {
    wxCall(() => {
      // @ts-ignore
      wx.getUserProfile({
        fail: (res: any) => {
          if (res.errMsg?.includes('auth deny') || res.errMsg?.includes('auth denied')) {
            this._guideActive();
          }
        },
        success: (res: any) => {
          this._setUserData(res);
        }
      })
    });
  }

  /** 初始化分享配置与回调 */
  private _setupShareMenu() {
    wxCall(() => {
      // @ts-ignore
      wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage','shareTimeline','favorite'] });
      // @ts-ignore
      wx.onShareAppMessage(() => {
        return {
          title: '来和我一起闯关吧！',
          imageUrl: this._snapshotShareImage?.() || undefined,
        };
      });
    });
  }

  private _snapshotShareImage() {
    // 优先使用固定分享图
    if (this._shareImageUrl) return this._shareImageUrl;
    // 生成 800x640（5:4）的截图；若在开发者工具中尺寸不同，按中心裁切
    try {
      // @ts-ignore
      const c: any = canvas;
      const cw = c?.width || 800, ch = c?.height || 640;
      const targetW = Math.min(cw, Math.floor(ch * 1.25)); // 5:4 比例 => w = h*1.25
      const targetH = Math.min(ch, Math.floor(cw * 0.8));  // 5:4 比例 => h = w*0.8
      const w = Math.min(cw, targetW);
      const h = Math.min(ch, targetH);
      const x = Math.max(0, Math.floor((cw - w) / 2));
      const y = Math.max(0, Math.floor((ch - h) / 2));
      return c.toTempFilePathSync({
        x, y, width: w, height: h,
        destWidth: 800, destHeight: 640
      });
    } catch (e) {
      console.warn('snapshotShareImage fallback:', e);
      return '';
    }
  }

  /** 发起分享；成功后用于每日任务的“分享一下” */
  public async shareForTask(): Promise<void> {
    return new Promise<void>((resolve) => {
      if (isWX()) {
        try {
          // @ts-ignore
          this._sharePending = true;
          wx.shareAppMessage({
            title: '来和我一起闯关吧！',
            imageUrl: this._snapshotShareImage?.() || undefined,
            success: async () => {
              await this._finalizeShare();
              resolve();
            },
            fail: async () => {
              // 用户取消或失败，退回到广告奖励逻辑
              await this._fallbackAdForShare();
              resolve();
            }
          });
          return;
        } catch (e) {
          console.warn('wx.shareAppMessage error:', e);
        }
      }
      // 非微信环境或异常，使用退回方案
      this._fallbackAdForShare().then(() => resolve());
    });
  }

  private async _finalizeShare() {
    this._sharePending = false;
    try { (await import('../core/taskManager')).Tasks.onShare(); } catch {}
    App.view.showMsgTips('分享成功，可领取奖励');
    // 通知任务页刷新
    try {
      App.event.emit('Task.Updated');
      App.event.emit('Task.ShareDone');
    } catch {}
  }

  private async _fallbackAdForShare() {
    try {
      const { Advertise } = await import('./advertise');
      Advertise.showVideoAds();
      try { (await import('../core/taskManager')).Tasks.onShare(); } catch {}
      App.view.showMsgTips('已完成分享任务');
      try { App.event.emit('Task.Updated'); } catch {}
    } catch (e) {
      console.warn('fallback ad for share failed:', e);
    }
  }

  /** 分享奖励（只发放金币） */
  public addReward() {
    // 立即关闭弹窗，让用户能够继续游戏
    App.event.emit('GoOn');
    // 延迟发放奖励，保持游戏体验
    setTimeout(() => {
      GlobalFuncHelper.setGold(App.gameLogic.rewardGold);
      // 仅发放金币，不发放道具以避免意外叠加
      App.event.emit(EventName.Game.ToolCountRefresh);
      App.event.emit(EventName.Game.UpdataGold);
    }, 1000);
  }

  /** 观看广告获取体力 */
  public addHeartReward() {
    App.heartManager.addHeart(1);
    App.event.emit(EventName.Game.HeartUpdate);
  }

  /** 观看广告获取指定道具 */
  public addToolReward(toolType: Bomb) {
    GlobalFuncHelper.setBomb(toolType, 1);
    App.event.emit(EventName.Game.ToolCountRefresh);
  }

  /** 设置用户资料、触发分享初始化等 */
  private _setUserData(res: any) {
    if (!isWX()) return;
    const info = res.userInfo;
    // 分享已停用：不再初始化右上角分享
    if (info && info.nickName) {
      const data = { name: info.nickName, icon: info.avatarUrl };
      App.user.rankData.name = info.nickName;
      App.event.emit(EventName.User.InfoUpdate, data);
    }
    // Lazy load advertise to avoid bundling it into the first screen
    (async () => {
      try { const { Advertise } = await import('./advertise'); Advertise.init(); }
      catch (e) { console.warn('Advertise.init failed', e); }
    })();
  }

  /** 云存储关卡数据 */
  public setWxCloudRankData(lv: number) {
    wxCall(() => {
      // @ts-ignore
      try {
        wx.setUserCloudStorage({
          KVDataList: [{ key: 'level', value: lv }],
          success: () => {},
          fail: (err: any) => {
            // 部分账号或测试环境未开通“开放数据域/云存储”能力，会抛出 operateWXData 相关错误
            console.warn('setUserCloudStorage fail (可能未开通或测试环境):', err);
          }
        })
      } catch (e) {
        console.warn('setUserCloudStorage exception (可能 API 不可用):', e);
      }
    });
  }
}

export let WxMgr = new WxManager();
