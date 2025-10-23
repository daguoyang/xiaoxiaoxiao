import { _decorator, Node, UITransform, AssetManager, assetManager } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { SoundType } from '../../core/audioManager';
import { CocosHelper } from '../../helpers/cocosHelper';
import { PathMap } from '../../definitions/pathMap';
import { ResLoadHelper } from '../../helpers/resLoadHelper';
const { ccclass } = _decorator;

@ccclass('loadingViewCmpt')
export class LoadingScene extends BaseViewCmpt {
  private spPro: Node = null;
  private barMaxWidth = 0;
  private lbPro: Node = null;
  private _bundleReady = false;
  private _startTs = 0;

  onLoad() {
    super.onLoad();
    console.log('[LoadingView] onLoad');
    this.lbPro = this.viewList.get(PathMap.loading.lbPro);
    this.spPro = this.viewList.get(PathMap.loading.spPro);
    console.log('[LoadingView] nodes:', {
      hasLbPro: !!this.lbPro,
      hasSpPro: !!this.spPro,
      keys: Array.from(this['viewList']?.keys?.() || [])
        .filter((k:string)=>k==='lbPro'||k==='spPro'||k==='loadingView')
    });
    this.barMaxWidth = this.spPro.getComponent(UITransform).width;
    this.spPro.getComponent(UITransform).width = 0;
    CocosHelper.updateLabelText(this.lbPro, 'Loading... 0.00%', false);
    this._startTs = Date.now();
    console.log('[LoadingView] start preload at', this._startTs);
    this._startPreload();
    App.audio.play('game_theme_music', SoundType.Music, true);
  }

  private _startPreload() {
    const urls = [
      'prefab/ui2/crossPromo',
      // homeView moved to on-demand loading to reduce main package size
      // 'prefab/ui/mainMenu',
    ];
    // Ensure start-scene bundle is loaded when packaged as subpackage
    assetManager.loadBundle('start-scene', (err, bundle) => {
      if (err) {
        console.warn('[LoadingView] loadBundle start-scene failed:', err);
      } else {
        console.log('[LoadingView] start-scene bundle loaded');
        this._bundleReady = true;
      }
    });
    ResLoadHelper.preloadPath(
      urls,
      (finish: number, total: number, _item: AssetManager.RequestItem) => this._onProgress(finish, total),
      async () => this._onComplete(),
      async (_err) => { /* 预留错误处理 */ }
    );
  }

  private _onProgress(finish: number, total: number) {
    const ratio = total > 0 ? Math.min(1, Math.max(0, finish / total)) : 0;
    console.log('[LoadingView] progress', finish, '/', total, 'ratio', ratio);
    const per = `${(ratio * 100).toFixed(2)}%`;
    if (this.spPro) {
      this.spPro.getComponent(UITransform).width = ratio * this.barMaxWidth;
      CocosHelper.updateLabelText(this.lbPro, 'Loading... ' + per, false);
    }
  }

  private _onComplete() {
    const cost = Date.now() - this._startTs;
    console.log('[LoadingView] preload complete in', cost, 'ms');
    this.scheduleOnce(() => {
      if (!this._bundleReady) {
        // In case bundle callback comes slightly later, try to wait a short while
        setTimeout(() => {
          App.view.openView(ViewName.Single.eAcrossView);
        }, 100);
        return;
      }
      // App.view.openView(ViewName.Single.eHomeView);
      App.view.openView(ViewName.Single.eAcrossView);
    }, 1);
  }
}
