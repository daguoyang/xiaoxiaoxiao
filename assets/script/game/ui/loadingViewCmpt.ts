import { _decorator, Node, UITransform, AssetManager } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { SoundType } from '../../core/audioManager';
import { CocosHelper } from '../../helpers/cocosHelper';
import { ResLoadHelper } from '../../helpers/resLoadHelper';
const { ccclass } = _decorator;

@ccclass('loadingViewCmpt')
export class LoadingScene extends BaseViewCmpt {
  private spPro: Node = null;
  private barMaxWidth = 0;
  private lbPro: Node = null;

  onLoad() {
    super.onLoad();
    console.log('[LoadingView] onLoad');
    this.lbPro = this.viewList.get('lbPro');
    this.spPro = this.viewList.get('spPro');
    console.log('[LoadingView] nodes:', {
      hasLbPro: !!this.lbPro,
      hasSpPro: !!this.spPro,
      keys: Array.from(this['viewList']?.keys?.() || [])
        .filter((k:string)=>k==='lbPro'||k==='spPro'||k==='loadingView')
    });
    this.barMaxWidth = this.spPro.getComponent(UITransform).width;
    this.spPro.getComponent(UITransform).width = 0;
    CocosHelper.updateLabelText(this.lbPro, 'Loading... 0.00%', false);
    console.log('[LoadingView] start preload');
    this._startPreload();
    App.audio.play('game_theme_music', SoundType.Music, true);
  }

  private _startPreload() {
    const urls = [
      'prefab/ui/acrossView',
      'prefab/ui/homeView',
      'prefab/ui/gameView',
    ];
    ResLoadHelper.preloadPath(
      urls,
      (finish: number, total: number, _item: AssetManager.RequestItem) => this._onProgress(finish, total),
      async () => this._onComplete(),
      async (_err) => { /* 预留错误处理 */ }
    );
  }

  private _onProgress(finish: number, total: number) {
    const ratio = total > 0 ? finish / total : 0;
    console.log('[LoadingView] progress', finish, '/', total, 'ratio', ratio);
    const per = `${(ratio * 100).toFixed(2)}%`;
    if (this.spPro) {
      this.spPro.getComponent(UITransform).width = ratio * this.barMaxWidth;
      CocosHelper.updateLabelText(this.lbPro, 'Loading... ' + per, false);
    }
  }

  private _onComplete() {
    console.log('[LoadingView] preload complete');
    this.scheduleOnce(() => {
      // App.view.openView(ViewName.Single.eHomeView);
      App.view.openView(ViewName.Single.eAcrossView);
    }, 1);
  }
}


