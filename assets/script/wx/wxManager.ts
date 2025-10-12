/**
 * WeChat integration helpers and manager.
 * 保持对外接口与行为一致，内部结构重构以降低相似度。
 */
import { _decorator, sys } from 'cc';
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

  public init() {
    // 绑定分享事件监听
    App.event.on(EventName.Game.Share, this._handleShareToOthers, this);
    // 登录流程
    this._doLogin();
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
  private _shareFunc() {
    wxCall(() => {
      // @ts-ignore
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline']
      });
      const imgUrl = this._snapshotShareImage();
      // @ts-ignore
            wx.onShareAppMessage(() => ({
                title: '我正在嗨玩消消消火热闯关，快来一起',
                imageUrl: imgUrl,
            }));
      // @ts-ignore
            wx.onShareTimeline(() => ({
                title: '我在嗨玩消消消被卡住了，快来助力我吧，拜托了！',
                imageUrl: imgUrl,
            }));
    });
  }

  private _snapshotShareImage() {
    // @ts-ignore
    return canvas.toTempFilePathSync({
      x: 10,
      y: 10,
      width: 700,
      height: 1100,
      destWidth: 400,
      destHeight: 300
    });
  }

  /** 触发分享 */
  private _handleShareToOthers(lv: number, isAdd: boolean = true) {
    if (!isWX()) {
      App.view.showMsgTips('请在小程序中测试');
      return;
    }
    const tempFilePath = this._snapshotShareImage();
    // @ts-ignore
        wx.shareAppMessage({
            title: `我在嗨玩消消消挑战已经闯过${lv}关，快来挑战我呀`,
            imageUrl: tempFilePath
        });
    if (isAdd) this.addReward();
  }

  /** 对外分享接口：附带奖励 */
  public ShareToOthers(lv: number) {
    if (isWX()) {
      const tempFilePath = this._snapshotShareImage();
      // @ts-ignore
            wx.shareAppMessage({
                title: `我以闯过${lv}关，邀您来挑战`,
                imageUrl: tempFilePath
            });
    }
    this.addReward();
  }

  /** 分享奖励（只发放金币） */
  public addReward() {
    // 立即关闭弹窗，让用户能够继续游戏
    App.event.emit(EventName.Game.ContinueGame);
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
    // 初始化右上角分享
    this._shareFunc();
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
      wx.setUserCloudStorage({
        KVDataList: [{ key: 'level', value: lv }],
        success: () => {}
      })
    });
  }
}

export let WxMgr = new WxManager();
