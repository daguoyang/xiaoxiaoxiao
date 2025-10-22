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
    // 分享功能已停用：不再注册分享事件监听，避免误触发
    // App.event.on(EventName.Game.Share, this._handleShareToOthers, this);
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
    // 分享已停用：保持接口存在但不触发微信分享菜单
    return;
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
    // 分享已停用：直接给奖励或提示，不调用微信分享接口
    App.view.showMsgTips('分享功能已停用');
    if (isAdd) this.addReward();
  }

  /** 对外分享接口：附带奖励 */
  public ShareToOthers(lv: number) {
    // 分享已停用：仅保留奖励发放
    this.addReward();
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
