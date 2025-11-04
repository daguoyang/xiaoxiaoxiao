import { _decorator, Node, UITransform, AssetManager, assetManager, Graphics } from 'cc';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { SoundType } from '../../core/audioManager';
import { CocosHelper } from '../../helpers/cocosHelper';
import { PathMap } from '../../definitions/pathMap';
import { ResLoadHelper } from '../../helpers/resLoadHelper';
import { LoadingRing } from '../../ui/LoadingRing';
const { ccclass } = _decorator;

@ccclass('loadingViewCmpt')
export class LoadingScene extends BaseViewCmpt {
  private spPro: Node = null;
  private barMaxWidth = 0;
  private lbPro: Node = null;
  private loadingRing: LoadingRing = null; // 圆环进度
  private _bundleReady = false;
  private _startTs = 0;

  onLoad() {
    super.onLoad();
    console.log('[LoadingView] onLoad');
    this.lbPro = this.viewList.get(PathMap.loading.lbPro);
    this.spPro = this.viewList.get(PathMap.loading.spPro);

    // 尝试获取 LoadingRing 组件（如果 prefab 中已添加）
    const loadingRingNode = this.viewList.get(PathMap.loading.loadingRing);
    if (loadingRingNode) {
      this.loadingRing = loadingRingNode.getComponent(LoadingRing);
      console.log('[LoadingView] LoadingRing found from prefab:', !!this.loadingRing);
      if (this.loadingRing) {
        // 手动触发初始化绘制
        this.loadingRing.setProgress(0);
        console.log('[LoadingView] LoadingRing from prefab initialized');
      }
    } else {
      // 如果 prefab 中没有，动态创建一个作为后备方案
      console.log('[LoadingView] LoadingRing not in prefab, creating dynamically...');
      this._createLoadingRingDynamically();
    }

    console.log('[LoadingView] nodes:', {
      hasLbPro: !!this.lbPro,
      hasSpPro: !!this.spPro,
      hasLoadingRing: !!this.loadingRing,
    });

    if (this.spPro) {
      this.barMaxWidth = this.spPro.getComponent(UITransform).width;
      this.spPro.getComponent(UITransform).width = 0;
      // 暂时不隐藏原进度条，调试圆环
      // this.spPro.active = false;
    }

    CocosHelper.updateLabelText(this.lbPro, 'Loading... 0.00%', false);
    this._startTs = Date.now();
    console.log('[LoadingView] start preload at', this._startTs);
    this._startPreload();
    App.audio.play('game_theme_music', SoundType.Music, true);
  }

  private _createLoadingRingDynamically() {
    try {
      console.log('[LoadingView] Starting dynamic LoadingRing creation...');

      // 创建主节点
      const ringNode = new Node('loadingRing_dynamic');
      console.log('[LoadingView] Created ringNode:', !!ringNode);
      this.node.addChild(ringNode);
      ringNode.setPosition(0, 150, 0); // 在进度条附近
      console.log('[LoadingView] ringNode position set to (0, 150, 0)');

      const ringUI = ringNode.addComponent(UITransform);
      ringUI.setContentSize(300, 300);
      ringUI.setAnchorPoint(0.5, 0.5);
      console.log('[LoadingView] ringNode UITransform configured: size=300x300, anchor=0.5,0.5');

      // 创建背景 Graphics
      const bgNode = new Node('ringBg');
      ringNode.addChild(bgNode);
      bgNode.layer = this.node.layer; // 使用相同的渲染层
      const bgUI = bgNode.addComponent(UITransform);
      bgUI.setContentSize(300, 300);
      bgUI.setAnchorPoint(0.5, 0.5);
      const bgGraphics = bgNode.addComponent(Graphics);
      console.log('[LoadingView] bgNode created with Graphics:', !!bgGraphics);

      // 创建前景 Graphics
      const fgNode = new Node('ringFg');
      ringNode.addChild(fgNode);
      fgNode.layer = this.node.layer; // 使用相同的渲染层
      const fgUI = fgNode.addComponent(UITransform);
      fgUI.setContentSize(300, 300);
      fgUI.setAnchorPoint(0.5, 0.5);
      const fgGraphics = fgNode.addComponent(Graphics);
      console.log('[LoadingView] fgNode created with Graphics:', !!fgGraphics);

      // 创建描边 Graphics
      const borderNode = new Node('ringBorder');
      ringNode.addChild(borderNode);
      borderNode.layer = this.node.layer; // 使用相同的渲染层
      const borderUI = borderNode.addComponent(UITransform);
      borderUI.setContentSize(300, 300);
      borderUI.setAnchorPoint(0.5, 0.5);
      const borderGraphics = borderNode.addComponent(Graphics);
      console.log('[LoadingView] borderNode created with Graphics:', !!borderGraphics);

      // 添加 LoadingRing 组件
      this.loadingRing = ringNode.addComponent(LoadingRing);
      console.log('[LoadingView] LoadingRing component added:', !!this.loadingRing);
      this.loadingRing.ringBg = bgGraphics;
      this.loadingRing.ringFg = fgGraphics;
      this.loadingRing.ringBorder = borderGraphics;
      this.loadingRing.radius = 100;
      this.loadingRing.thickness = 15;
      this.loadingRing.enableBorder = true;
      this.loadingRing.borderWidth = 3;
      console.log('[LoadingView] LoadingRing configured: radius=100, thickness=15, border=3');
      console.log('[LoadingView] ringBg bound:', !!this.loadingRing.ringBg);
      console.log('[LoadingView] ringFg bound:', !!this.loadingRing.ringFg);

      // 初始化绘制（Graphics 引用已设置完成）
      this.loadingRing.setProgress(0);
      console.log('[LoadingView] Initial draw triggered');

      console.log('[LoadingView] LoadingRing created dynamically - SUCCESS');
    } catch (e) {
      console.error('[LoadingView] Failed to create LoadingRing dynamically:', e);
      console.error('[LoadingView] Error stack:', e.stack);
    }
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

    // 更新进度条
    if (this.spPro) {
      this.spPro.getComponent(UITransform).width = ratio * this.barMaxWidth;
    }

    // 更新圆环进度
    if (this.loadingRing) {
      this.loadingRing.setProgress(ratio);
    }

    // 更新文字
    CocosHelper.updateLabelText(this.lbPro, 'Loading... ' + per, false);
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
